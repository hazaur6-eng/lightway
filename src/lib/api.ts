import type { City, Timings } from "./prayer";

export type Book = {
  id: string;
  title: string;
  author: string;
  description: string;
  size: number;
  uploadedAt: number;
};

export type NewBook = Pick<Book, "title" | "author" | "description"> & {
  file: File;
  onProgress?: (percent: number) => void;
};

export type Stats = { prayer: number; quran: number };

export const MAX_PDF_MB = 95;

function errorMessage(status: number, body: string) {
  try {
    return (JSON.parse(body) as { error: string }).error;
  } catch {
    return `Server xətası: ${status}`;
  }
}

async function request(path: string, init?: RequestInit) {
  const res = await fetch(`/api${path}`, init);
  if (!res.ok) throw new Error(errorMessage(res.status, await res.text()));
  return res;
}

export const bookFileUrl = (id: string) => `/api/books/${id}/file`;

export const listBooks = async (): Promise<Book[]> =>
  (await request("/books")).json();

export const fetchPrayerTimes = async (
  city: City,
): Promise<{ date: string; timings: Timings }> =>
  (await request(`/prayer-times?city=${city}`)).json();

export const deleteBook = async (id: string) => {
  await request(`/books/${id}`, { method: "DELETE" });
};

export const fetchStats = async (): Promise<Stats> =>
  (await request("/stats")).json();

export const isAdmin = async (): Promise<boolean> =>
  (await (await request("/admin/session")).json()).admin;

export const login = async (password: string) => {
  await request("/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
};

export const logout = async () => {
  await request("/admin/logout", { method: "POST" });
};

/** Statistics must never get in the way of the search itself. */
export function countSearch(kind: keyof Stats) {
  request(`/stats/${kind}`, { method: "POST" }).catch(() => {});
}

/** Uses XMLHttpRequest because fetch cannot report upload progress. */
export function uploadBook({ file, onProgress, ...details }: NewBook) {
  return new Promise<Book>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/books?${new URLSearchParams(details)}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.((event.loaded / event.total) * 100);
      }
    };
    xhr.onload = () => {
      if (xhr.status === 201) resolve(JSON.parse(xhr.responseText));
      else reject(new Error(errorMessage(xhr.status, xhr.responseText)));
    };
    xhr.onerror = () => reject(new Error("Şəbəkə xətası"));
    xhr.send(file);
  });
}
