import { useSearch } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import CitySelect from "../components/CitySelect";
import NamazGuide from "../components/NamazGuide";
import { useI18n } from "../contexts/i18n";
import { useBakuNow } from "../hooks/useBakuNow";
import { usePrayerTimes } from "../hooks/useQueries";
import { countSearch } from "../lib/api";
import {
  CITIES,
  type City,
  TIMES,
  getNextPrayer,
  isCity,
  toMinutes,
} from "../lib/prayer";

const PRAYER_ICONS: Record<string, string> = {
  Fajr: "🌙",
  Sunrise: "🌅",
  Dhuhr: "☀️",
  Asr: "🌤️",
  Maghrib: "🌇",
  Isha: "🌌",
};

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} saat ${m} dəq` : `${m} dəqiqə`;
}

function formatDate(date: string) {
  const day = new Date(`${date}T12:00:00Z`);
  const format = (locale: string) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: "UTC",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(day);
  return {
    gregorian: format("en-GB"),
    hijri: format("en-GB-u-ca-islamic-umalqura"),
  };
}

export default function PrayerTimesPage() {
  const { t } = useI18n();
  const searchParams = useSearch({ strict: false }) as { city?: string };
  const [city, setCity] = useState<City>(
    isCity(searchParams.city) ? searchParams.city : "baki",
  );
  const now = useBakuNow();
  const { data, isLoading, isError } = usePrayerTimes(city, now.date);
  const [azanPlaying, setAzanPlaying] = useState(false);
  const [iqamaPlaying, setIqamaPlaying] = useState(false);
  const azanRef = useRef<HTMLAudioElement | null>(null);
  const iqamaRef = useRef<HTMLAudioElement | null>(null);

  const handleAzan = () => {
    if (azanPlaying) {
      azanRef.current?.pause();
      if (azanRef.current) azanRef.current.currentTime = 0;
      setAzanPlaying(false);
      return;
    }
    if (iqamaPlaying) {
      iqamaRef.current?.pause();
      if (iqamaRef.current) iqamaRef.current.currentTime = 0;
      setIqamaPlaying(false);
    }
    const audio = new Audio("/assets/azan.mp3");
    azanRef.current = audio;
    setAzanPlaying(true);
    audio.play().catch(() => setAzanPlaying(false));
    audio.onended = () => setAzanPlaying(false);
    audio.onerror = () => setAzanPlaying(false);
  };

  const handleIqama = () => {
    if (iqamaPlaying) {
      iqamaRef.current?.pause();
      if (iqamaRef.current) iqamaRef.current.currentTime = 0;
      setIqamaPlaying(false);
      return;
    }
    if (azanPlaying) {
      azanRef.current?.pause();
      if (azanRef.current) azanRef.current.currentTime = 0;
      setAzanPlaying(false);
    }
    const audio = new Audio("/assets/iqamat.mp3");
    iqamaRef.current = audio;
    setIqamaPlaying(true);
    audio.play().catch(() => setIqamaPlaying(false));
    audio.onended = () => setIqamaPlaying(false);
    audio.onerror = () => setIqamaPlaying(false);
  };

  useEffect(() => {
    if (isCity(searchParams.city)) setCity(searchParams.city);
  }, [searchParams.city]);

  const handleCityChange = (value: City) => {
    setCity(value);
    countSearch("prayer");
  };

  const prayerLabels: Record<string, string> = {
    Fajr: t("fajr"),
    Sunrise: t("sunrise"),
    Dhuhr: t("dhuhr"),
    Asr: t("asr"),
    Maghrib: t("maghrib"),
    Isha: t("isha"),
  };

  const nextPrayer = data && getNextPrayer(data.timings, now.minutes);
  const dates = data && formatDate(data.date);

  return (
    <div className="islamic-bg-pattern min-h-screen">
      {/* Page header */}
      <div className="hero-gradient py-12 px-4">
        <div className="container mx-auto text-center">
          <p
            className="font-amiri text-xl mb-2"
            style={{ color: "oklch(var(--islamic-gold))" }}
          >
            حَافِظُوا عَلَى الصَّلَوَاتِ
          </p>
          <h1 className="text-4xl font-extrabold text-white mb-2">
            {t("prayerTimes")}
          </h1>
          <p className="text-white/60">{t("baqarahQuote")}</p>

          {/* Azan & Iqama buttons */}
          <div className="flex justify-center gap-3 mt-5">
            <button
              type="button"
              onClick={handleAzan}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all"
              style={{
                background: azanPlaying
                  ? "oklch(var(--islamic-gold))"
                  : "oklch(var(--islamic-gold) / 0.15)",
                color: azanPlaying
                  ? "oklch(var(--islamic-dark))"
                  : "oklch(var(--islamic-gold-light))",
                border: "1.5px solid oklch(var(--islamic-gold) / 0.4)",
              }}
              data-ocid="prayer.azan_button"
            >
              {azanPlaying ? "⏹ Dayandır" : "🔊 Azan"}
            </button>
            <button
              type="button"
              onClick={handleIqama}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all"
              style={{
                background: iqamaPlaying
                  ? "oklch(var(--islamic-gold))"
                  : "oklch(var(--islamic-gold) / 0.15)",
                color: iqamaPlaying
                  ? "oklch(var(--islamic-dark))"
                  : "oklch(var(--islamic-gold-light))",
                border: "1.5px solid oklch(var(--islamic-gold) / 0.4)",
              }}
              data-ocid="prayer.iqama_button"
            >
              {iqamaPlaying ? "⏹ Dayandır" : "🔊 İqamə"}
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        {/* Search */}
        <div className="max-w-xl mx-auto mb-10">
          <CitySelect value={city} onChange={handleCityChange} />
        </div>

        {isLoading && (
          <div className="text-center py-12" data-ocid="prayer.loading_state">
            <Loader2
              className="w-8 h-8 animate-spin mx-auto mb-3"
              style={{ color: "oklch(var(--islamic-gold))" }}
            />
            <p className="text-muted-foreground">{t("loading")}</p>
          </div>
        )}

        {isError && (
          <div className="text-center py-8" data-ocid="prayer.error_state">
            <p className="text-destructive">{t("errorFetchingPrayer")}</p>
          </div>
        )}

        {data && (
          <motion.div
            initial={{ y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Date info */}
            <div className="text-center mb-8">
              <p
                className="text-2xl font-bold"
                style={{ color: "oklch(var(--islamic-green-text))" }}
              >
                {CITIES[city]}
              </p>
              <p className="text-muted-foreground">{dates?.gregorian}</p>
              <p
                className="text-sm"
                style={{ color: "oklch(var(--islamic-gold))" }}
              >
                {dates?.hijri}
              </p>
              {nextPrayer && (
                <motion.div
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                  className="inline-flex flex-col items-center gap-1 mt-4 px-6 py-3 rounded-2xl shadow-lg"
                  style={{ backgroundColor: "oklch(var(--islamic-gold))" }}
                >
                  <span
                    className="text-xs font-semibold uppercase tracking-widest"
                    style={{ color: "oklch(var(--islamic-dark))" }}
                  >
                    {t("nextPrayer")}
                  </span>
                  <span
                    className="text-2xl font-extrabold"
                    style={{ color: "oklch(var(--islamic-dark))" }}
                  >
                    {PRAYER_ICONS[nextPrayer.name]}{" "}
                    {prayerLabels[nextPrayer.name]} — {nextPrayer.time}
                  </span>
                  <span
                    className="text-sm font-medium"
                    style={{ color: "oklch(var(--islamic-dark))" }}
                  >
                    {formatDuration(nextPrayer.minutesLeft)} qaldı
                  </span>
                </motion.div>
              )}
            </div>

            {/* Prayer cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {TIMES.map((prayer, i) => {
                const isNext = prayer === nextPrayer?.name;
                const time = data.timings[prayer];
                const isPast = toMinutes(time) <= now.minutes;
                return (
                  <motion.div
                    key={prayer}
                    initial={{ y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07 }}
                    className={`rounded-2xl p-5 text-center transition-all ${
                      isNext
                        ? "card-gradient gold-glow text-white"
                        : "bg-card border border-border shadow-xs"
                    }`}
                    data-ocid={`prayer.item.${i + 1}`}
                  >
                    <div className="text-3xl mb-2">{PRAYER_ICONS[prayer]}</div>
                    <div
                      className={`font-semibold text-sm mb-1 ${
                        isNext ? "text-white/70" : "text-muted-foreground"
                      }`}
                    >
                      {prayerLabels[prayer]}
                    </div>
                    <div
                      className={`text-2xl font-extrabold ${
                        isNext
                          ? "text-white"
                          : isPast
                            ? "text-muted-foreground"
                            : ""
                      }`}
                      style={
                        !isNext && !isPast
                          ? { color: "oklch(var(--islamic-green-text))" }
                          : {}
                      }
                    >
                      {time}
                    </div>
                    {isNext && (
                      <div className="mt-2 text-xs text-white/60">
                        ▶ {t("nextPrayer")}
                      </div>
                    )}
                    {isPast && !isNext && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        ✓
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Namaz Guide */}
            <div className="max-w-3xl mx-auto mt-6">
              <NamazGuide />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
