import { DurableObject } from "cloudflare:workers";
import type { City, Timings } from "../src/lib/prayer";
import type { Env } from "./index";
import { fetchMonth } from "./prayer-times";

/** Cloudflare's free plan rejects request bodies over 100 MB. */
export const MAX_PDF_BYTES = 95 * 1024 * 1024;

/** SQLite rows are limited to 2 MB, so files are stored in pieces. */
const CHUNK_BYTES = 1024 * 1024;

export type Book = {
  id: string;
  title: string;
  author: string;
  description: string;
  size: number;
  uploadedAt: number;
};

/** Saved prayer times are checked against namazvaxti.az once a day. */
const REFRESH_MS = 24 * 60 * 60 * 1000;
/** Pause between requests to namazvaxti.az for the same city. */
const RETRY_MS = 60 * 1000;

type SearchKind = "prayer" | "quran";

class UploadError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Holds the books, prayer times and search counters in SQLite. */
export class Library extends DurableObject<Env> {
  private readonly sql: SqlStorage;
  private readonly refreshes = new Map<
    string,
    { startedAt: number; done: Promise<void> }
  >();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS books (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        description TEXT NOT NULL,
        size INTEGER NOT NULL,
        uploadedAt INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS chunks (
        bookId TEXT NOT NULL,
        position INTEGER NOT NULL,
        data BLOB NOT NULL,
        PRIMARY KEY (bookId, position)
      );
      CREATE TABLE IF NOT EXISTS counters (
        name TEXT PRIMARY KEY,
        value INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS prayer_months (
        city TEXT NOT NULL,
        month TEXT NOT NULL,
        days TEXT NOT NULL,
        fetchedAt INTEGER NOT NULL,
        PRIMARY KEY (city, month)
      );
      -- Left behind if the object was stopped in the middle of an upload.
      DELETE FROM chunks WHERE bookId NOT IN (SELECT id FROM books);
    `);
  }

  listBooks(): Book[] {
    return this.sql
      .exec<Book>("SELECT * FROM books ORDER BY title COLLATE NOCASE")
      .toArray();
  }

  deleteBook(id: string) {
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM books WHERE id = ?", id);
      this.sql.exec("DELETE FROM chunks WHERE bookId = ?", id);
    });
  }

  countSearch(kind: SearchKind) {
    this.sql.exec(
      `INSERT INTO counters (name, value) VALUES (?, 1)
       ON CONFLICT (name) DO UPDATE SET value = value + 1`,
      kind,
    );
  }

  stats(): Record<SearchKind, number> {
    const result = { prayer: 0, quran: 0 };
    for (const row of this.sql.exec<{ name: SearchKind; value: number }>(
      "SELECT name, value FROM counters",
    )) {
      result[row.name] = row.value;
    }
    return result;
  }

  /** Times for a day ("2026-12-26"), or null if they were never available. */
  async prayerTimes(city: City, date: string): Promise<Timings | null> {
    const month = date.slice(0, 7);
    let saved = this.savedMonth(city, month);
    if (!saved) {
      await this.refreshMonth(city, month);
      saved = this.savedMonth(city, month);
    } else if (Date.now() - saved.fetchedAt > REFRESH_MS) {
      // The visitor gets the saved times now, corrections show up next time.
      this.ctx.waitUntil(this.refreshMonth(city, month));
    }
    if (!saved) return null;
    return (JSON.parse(saved.days) as Timings[])[Number(date.slice(8)) - 1];
  }

  private savedMonth(city: City, month: string) {
    return this.sql
      .exec<{ days: string; fetchedAt: number }>(
        "SELECT days, fetchedAt FROM prayer_months WHERE city = ? AND month = ?",
        city,
        month,
      )
      .toArray()[0];
  }

  /** Never rejects: visitors share one attempt, repeated at most every minute. */
  private refreshMonth(city: City, month: string) {
    const key = `${city} ${month}`;
    const last = this.refreshes.get(key);
    if (last && Date.now() - last.startedAt < RETRY_MS) return last.done;

    const done = fetchMonth(city, month)
      .then((days) => {
        this.sql.exec(
          "INSERT OR REPLACE INTO prayer_months VALUES (?, ?, ?, ?)",
          city,
          month,
          JSON.stringify(days),
          Date.now(),
        );
      })
      .catch((error) => console.error("Prayer times not updated", key, error));
    this.refreshes.set(key, { startedAt: Date.now(), done });
    return done;
  }

  /** File transfer: `POST /?title&author&description` and `GET /<id>`. */
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET") return this.download(url.pathname.slice(1));

    try {
      return Response.json(await this.upload(request, url.searchParams), {
        status: 201,
      });
    } catch (error) {
      if (!(error instanceof UploadError)) throw error;
      return Response.json({ error: error.message }, { status: error.status });
    }
  }

  private async upload(request: Request, params: URLSearchParams) {
    const id = crypto.randomUUID();
    const buffer = new Uint8Array(CHUNK_BYTES);
    let filled = 0;
    let position = 0;
    let size = 0;

    const flush = () => {
      if (position === 0) {
        const signature = new TextDecoder().decode(buffer.subarray(0, 5));
        if (signature !== "%PDF-") {
          throw new UploadError(415, "Fayl PDF formatında deyil");
        }
      }
      this.sql.exec(
        "INSERT INTO chunks (bookId, position, data) VALUES (?, ?, ?)",
        id,
        position++,
        buffer.slice(0, filled).buffer,
      );
      filled = 0;
    };

    try {
      for await (const part of request.body ?? []) {
        size += part.byteLength;
        if (size > MAX_PDF_BYTES) {
          throw new UploadError(413, "PDF faylı 95 MB-dan böyük ola bilməz");
        }
        let offset = 0;
        while (offset < part.byteLength) {
          const taken = part.subarray(offset, offset + CHUNK_BYTES - filled);
          buffer.set(taken, filled);
          filled += taken.byteLength;
          offset += taken.byteLength;
          if (filled === CHUNK_BYTES) flush();
        }
      }
      if (filled > 0 || position === 0) flush();
    } catch (error) {
      this.sql.exec("DELETE FROM chunks WHERE bookId = ?", id);
      throw error;
    }

    const book: Book = {
      id,
      title: params.get("title") ?? "",
      author: params.get("author") ?? "",
      description: params.get("description") ?? "",
      size,
      uploadedAt: Date.now(),
    };
    this.sql.exec(
      "INSERT INTO books VALUES (?, ?, ?, ?, ?, ?)",
      book.id,
      book.title,
      book.author,
      book.description,
      book.size,
      book.uploadedAt,
    );
    return book;
  }

  private download(id: string) {
    const [book] = this.sql
      .exec<Book>("SELECT * FROM books WHERE id = ?", id)
      .toArray();
    if (!book) {
      return Response.json({ error: "Kitab tapılmadı" }, { status: 404 });
    }

    const { sql } = this;
    let position = 0;
    const chunks = new ReadableStream<Uint8Array>({
      pull(controller) {
        const [row] = sql
          .exec<{ data: ArrayBuffer }>(
            "SELECT data FROM chunks WHERE bookId = ? AND position = ?",
            id,
            position++,
          )
          .toArray();
        if (row) controller.enqueue(new Uint8Array(row.data));
        else controller.close();
      },
    });

    // A known length lets the browser show download progress.
    const { readable, writable } = new FixedLengthStream(book.size);
    // Rejects when the visitor cancels the download; nothing to clean up.
    chunks.pipeTo(writable).catch(() => {});

    return new Response(readable, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="book.pdf"; filename*=UTF-8''${encodeRFC5987(`${book.title}.pdf`)}`,
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
}

function encodeRFC5987(value: string) {
  return encodeURIComponent(value).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}
