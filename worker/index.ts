import { bakuNow, isCity } from "../src/lib/prayer";
import { Library, MAX_PDF_BYTES } from "./library";
import {
  clearedSessionCookie,
  createSessionCookie,
  isAdmin,
  passwordMatches,
} from "./session";

export { Library };

export interface Env {
  LIBRARY: DurableObjectNamespace<Library>;
  LOGIN_LIMITER: RateLimit;
  /** Set with `wrangler secret put ADMIN_PASSWORD`. */
  ADMIN_PASSWORD?: string;
}

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const route = `${request.method} ${url.pathname}`;
    const library = env.LIBRARY.get(env.LIBRARY.idFromName("main"));

    // ---- Public ----
    if (route === "GET /api/books") {
      return Response.json(await library.listBooks());
    }

    if (route === "GET /api/prayer-times") {
      const city = url.searchParams.get("city");
      if (!isCity(city)) return fail(400, "Belə şəhər yoxdur");
      const { date } = bakuNow();
      const timings = await library.prayerTimes(city, date);
      if (!timings) return fail(502, "namazvaxti.az cavab vermir");
      return Response.json({ date, timings });
    }

    const file = url.pathname.match(/^\/api\/books\/([\w-]+)\/file$/);
    if (file && request.method === "GET") {
      return library.fetch(`https://library/${file[1]}`);
    }

    if (
      route === "POST /api/stats/prayer" ||
      route === "POST /api/stats/quran"
    ) {
      await library.countSearch(
        url.pathname.endsWith("prayer") ? "prayer" : "quran",
      );
      return new Response(null, { status: 204 });
    }

    if (route === "POST /api/admin/login") {
      if (!env.ADMIN_PASSWORD) {
        return fail(503, "ADMIN_PASSWORD təyin edilməyib");
      }
      const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
      const { success } = await env.LOGIN_LIMITER.limit({ key: ip });
      if (!success) return fail(429, "Çox cəhd edildi. 1 dəqiqə gözləyin.");

      const body = await request
        .json<{ password?: unknown }>()
        .catch(() => null);
      const password = body?.password;
      if (
        typeof password !== "string" ||
        !(await passwordMatches(password, env.ADMIN_PASSWORD))
      ) {
        return fail(401, "Parol yanlışdır. Yenidən cəhd edin.");
      }
      return new Response(null, {
        status: 204,
        headers: {
          "Set-Cookie": await createSessionCookie(env.ADMIN_PASSWORD),
        },
      });
    }

    if (route === "POST /api/admin/logout") {
      return new Response(null, {
        status: 204,
        headers: { "Set-Cookie": clearedSessionCookie },
      });
    }

    // ---- Admin only ----
    const admin = await isAdmin(request, env.ADMIN_PASSWORD);

    if (route === "GET /api/admin/session") {
      return Response.json({ admin });
    }

    if (route === "GET /api/stats") {
      if (!admin) return fail(401, "Admin girişi tələb olunur");
      return Response.json(await library.stats());
    }

    if (route === "POST /api/books") {
      if (!admin) return fail(401, "Admin girişi tələb olunur");

      const title = url.searchParams.get("title")?.trim();
      const author = url.searchParams.get("author")?.trim();
      const description = url.searchParams.get("description")?.trim() ?? "";
      if (!title || !author || !request.body) {
        return fail(400, "Ad, müəllif və PDF faylı tələb olunur");
      }
      if (Number(request.headers.get("Content-Length")) > MAX_PDF_BYTES) {
        return fail(413, "PDF faylı 95 MB-dan böyük ola bilməz");
      }

      const target = new URL("https://library/");
      target.search = new URLSearchParams({
        title,
        author,
        description,
      }).toString();
      return library.fetch(target, { method: "POST", body: request.body });
    }

    const book = url.pathname.match(/^\/api\/books\/([\w-]+)$/);
    if (book && request.method === "DELETE") {
      if (!admin) return fail(401, "Admin girişi tələb olunur");
      await library.deleteBook(book[1]);
      return new Response(null, { status: 204 });
    }

    return fail(404, "Tapılmadı");
  },
} satisfies ExportedHandler<Env>;
