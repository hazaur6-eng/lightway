/** The cities published by namazvaxti.az, keyed by the slug in its URLs. */
export const CITIES = {
  agdam: "Ağdam",
  astara: "Astara",
  baki: "Bakı",
  cebrayil: "Cəbrayıl",
  fuzuli: "Füzuli",
  gence: "Gəncə",
  goycay: "Göyçay",
  kelbecer: "Kəlbəcər",
  lacin: "Laçın",
  lenkeran: "Lənkəran",
  masalli: "Masallı",
  naxcivan: "Naxçıvan",
  neftcala: "Neftçala",
  qazax: "Qazax",
  quba: "Quba",
  qubadli: "Qubadlı",
  qusar: "Qusar",
  saatli: "Saatlı",
  sabirabad: "Sabirabad",
  salyan: "Salyan",
  sumqayit: "Sumqayıt",
  samaxi: "Şamaxı",
  seki: "Şəki",
  susa: "Şuşa",
  xacmaz: "Xaçmaz",
  xankendi: "Xankəndi",
  xocali: "Xocalı",
  yevlax: "Yevlax",
  zaqatala: "Zaqatala",
  zengilan: "Zəngilan",
} as const;

export type City = keyof typeof CITIES;

export const isCity = (value: unknown): value is City =>
  typeof value === "string" && Object.hasOwn(CITIES, value);

/** In the order of the columns on namazvaxti.az. */
export const TIMES = [
  "Fajr",
  "Sunrise",
  "Dhuhr",
  "Asr",
  "Maghrib",
  "Isha",
] as const;

export type Timings = Record<(typeof TIMES)[number], string>;

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

const bakuClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Baku",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Azerbaijan's date and time, whatever the device's own time zone is. */
export function bakuNow(now = new Date()) {
  const part = Object.fromEntries(
    bakuClock.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return {
    date: `${part.year}-${part.month}-${part.day}`,
    minutes: Number(part.hour) * 60 + Number(part.minute),
  };
}

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function getNextPrayer(timings: Timings, nowMinutes: number) {
  const name =
    PRAYERS.find((prayer) => toMinutes(timings[prayer]) > nowMinutes) ?? "Fajr";
  const minutes = toMinutes(timings[name]);
  return {
    name,
    time: timings[name],
    minutesLeft: (minutes - nowMinutes + 24 * 60) % (24 * 60),
  };
}
