import { type City, TIMES, type Timings } from "../src/lib/prayer";

const MONTHS = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avqust",
  "sentyabr",
  "oktyabr",
  "noyabr",
  "dekabr",
];

/**
 * Reads one city's table for `month` ("2026-12"), one entry per day.
 * Throws rather than return anything that does not look like that month:
 * no prayer times are better than wrong ones.
 */
export async function fetchMonth(
  city: City,
  month: string,
): Promise<Timings[]> {
  const res = await fetch(`https://namazvaxti.az/namaz-vaxti-${city}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`namazvaxti.az: HTTP ${res.status}`);
  return parseMonth(await res.text(), month);
}

export function parseMonth(html: string, month: string): Timings[] {
  const [year, monthNumber] = month.split("-").map(Number);

  const [, name, shownYear] =
    html.match(/class="subbugun">\s*(\p{L}+)\s+(\d{4})\s*</u) ?? [];
  const shownMonth = name?.replace(/[İIı]/g, "i").toLowerCase();
  if (shownMonth !== MONTHS[monthNumber - 1] || Number(shownYear) !== year) {
    throw new Error(`namazvaxti.az shows ${name} ${shownYear}, not ${month}`);
  }

  const table = html.match(/<table id="timetable"[\s\S]*?<\/table>/)?.[0] ?? "";
  const days = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
    .map(([, row]) =>
      [...row.matchAll(/<td[^>]*>\s*([\d:]+)\s*<\/td>/g)].map(
        ([, cell]) => cell,
      ),
    )
    .filter((cells) => cells.length > 0);

  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const valid =
    days.length === daysInMonth &&
    days.every(
      ([day, ...times], index) =>
        Number(day) === index + 1 &&
        times.length === TIMES.length &&
        times.every(
          (time, i) =>
            /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
            (i === 0 || time > times[i - 1]),
        ),
    );
  if (!valid) throw new Error("namazvaxti.az: unexpected table");

  return days.map(
    ([, ...times]) =>
      Object.fromEntries(TIMES.map((key, i) => [key, times[i]])) as Timings,
  );
}
