import { Button } from "@/components/ui/button";
import { Loader2, LocateFixed, Navigation } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import CitySelect from "../components/CitySelect";
import type { City } from "../lib/prayer";

// Mecca coordinates
const MECCA_LAT = 21.4225;
const MECCA_LNG = 39.8262;

/** The installed app has no address bar, so access is only found in settings. */
function permissionHelp() {
  return /iPhone|iPad/.test(navigator.userAgent)
    ? "İcazəni açmaq üçün: Parametrlər → Məxfilik və Təhlükəsizlik → Məkan Xidmətləri → Safari Saytları."
    : "İcazəni açmaq üçün: LightWay ikonunu basıb saxlayın → Tətbiq haqqında (ⓘ) → İcazələr → Məkan. Orada yoxdursa: Chrome → ⋮ → Parametrlər → Sayt parametrləri → Məkan.";
}

type Coordinates = { lat: number; lng: number };

/** City centres: the direction barely changes within a city. */
const CITY_COORDINATES: Record<City, [lat: number, lng: number]> = {
  agdam: [39.99, 46.93],
  astara: [38.46, 48.87],
  baki: [40.41, 49.87],
  cebrayil: [39.4, 47.03],
  fuzuli: [39.6, 47.14],
  gence: [40.68, 46.36],
  goycay: [40.65, 47.74],
  kelbecer: [40.1, 46.04],
  lacin: [39.64, 46.55],
  lenkeran: [38.75, 48.85],
  masalli: [39.03, 48.66],
  naxcivan: [39.21, 45.41],
  neftcala: [39.38, 49.25],
  qazax: [41.09, 45.37],
  quba: [41.36, 48.51],
  qubadli: [39.34, 46.58],
  qusar: [41.43, 48.43],
  saatli: [39.93, 48.37],
  sabirabad: [40.01, 48.48],
  salyan: [39.6, 48.98],
  sumqayit: [40.59, 49.67],
  samaxi: [40.63, 48.64],
  seki: [41.2, 47.17],
  susa: [39.76, 46.75],
  xacmaz: [41.46, 48.8],
  xankendi: [39.82, 46.75],
  xocali: [39.91, 46.79],
  yevlax: [40.62, 47.15],
  zaqatala: [41.63, 46.64],
  zengilan: [39.09, 46.65],
};

function calculateQiblaAngle(lat: number, lng: number): number {
  const lat1 = (lat * Math.PI) / 180;
  const lat2 = (MECCA_LAT * Math.PI) / 180;
  const deltaLng = ((MECCA_LNG - lng) * Math.PI) / 180;
  const x = Math.sin(deltaLng) * Math.cos(lat2);
  const y =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);
  const bearing = (Math.atan2(x, y) * 180) / Math.PI;
  return (bearing + 360) % 360;
}

function calculateDistance(lat: number, lng: number): number {
  const R = 6371;
  const dLat = ((MECCA_LAT - lat) * Math.PI) / 180;
  const dLng = ((MECCA_LNG - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((MECCA_LAT * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/** Some browsers, iPhones above all, share the compass only after a tap. */
const needsCompassPermission =
  typeof DeviceOrientationEvent !== "undefined" &&
  "requestPermission" in DeviceOrientationEvent;

export default function QiblaPage() {
  const [city, setCity] = useState<City>("baki");
  /** The phone's own position; until there is one, the chosen city is used. */
  const [gps, setGps] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [compassSupported, setCompassSupported] = useState(false);
  const [permissionRequested, setPermissionRequested] = useState(false);

  const [cityLat, cityLng] = CITY_COORDINATES[city];
  const { lat, lng } = gps ?? { lat: cityLat, lng: cityLng };
  const qiblaAngle = calculateQiblaAngle(lat, lng);
  const distance = calculateDistance(lat, lng);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("Cihazınız məkan təyinini dəstəkləmir.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGps({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? `Məkan icazəsi bağlıdır. Şəhərinizi siyahıdan seçin, bu da kifayətdir. ${permissionHelp()}`
            : "Məkan tapılmadı. Telefonda məkanı (GPS) yandırın və ya şəhərinizi siyahıdan seçin.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  // Ask only when the button is pressed: browsers tend to hide permission
  // requests that a page makes by itself. If access was given before, use it.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then(({ state }) => {
        if (state === "granted") locate();
      })
      .catch(() => {});
  }, [locate]);

  const startCompass = (onHeading: (h: number) => void) => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      let heading: number;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((e as any).webkitCompassHeading !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        heading = (e as any).webkitCompassHeading;
      } else if (e.alpha !== null) {
        heading = (360 - e.alpha) % 360;
      } else {
        return;
      }
      setCompassSupported(true);
      onHeading(heading);
    };

    const supportsAbsolute = "ondeviceorientationabsolute" in window;
    if (supportsAbsolute) {
      window.addEventListener(
        "deviceorientationabsolute" as "deviceorientation",
        handleOrientation,
        true,
      );
    } else {
      window.addEventListener("deviceorientation", handleOrientation, true);
    }

    return () => {
      if (supportsAbsolute) {
        window.removeEventListener(
          "deviceorientationabsolute" as "deviceorientation",
          handleOrientation,
          true,
        );
      } else {
        window.removeEventListener(
          "deviceorientation",
          handleOrientation,
          true,
        );
      }
    };
  };

  const requestCompassPermission = () => {
    setPermissionRequested(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const DOE = DeviceOrientationEvent as any;
    if (typeof DOE?.requestPermission === "function") {
      DOE.requestPermission()
        .then((res: string) => {
          if (res === "granted") {
            startCompass(setDeviceHeading);
          }
        })
        .catch(() => {});
    } else {
      startCompass(setDeviceHeading);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const DOE = DeviceOrientationEvent as any;
    if (typeof DOE?.requestPermission !== "function") {
      return startCompass(setDeviceHeading);
    }
  }, []);

  const needleAngle = compassSupported
    ? (qiblaAngle - deviceHeading + 360) % 360
    : qiblaAngle;

  const isAligned = compassSupported && (needleAngle < 10 || needleAngle > 350);

  return (
    <div
      className="min-h-screen pb-24"
      style={{
        background:
          "linear-gradient(180deg, oklch(var(--islamic-dark)) 0%, oklch(0.12 0.04 150) 100%)",
      }}
    >
      <div className="px-4 pt-6 pb-4 text-center">
        <h1
          className="text-2xl font-bold"
          style={{ color: "oklch(var(--islamic-gold))" }}
        >
          🕌 Qiblə
        </h1>
        <p className="text-white/60 text-sm mt-1">Məkkə istiqaməti</p>
      </div>

      <div className="flex flex-col items-center px-4 gap-6">
        <div className="w-full max-w-sm space-y-3">
          <CitySelect
            value={gps ? "" : city}
            onChange={(value) => {
              setCity(value);
              setGps(null);
              setLocationError(null);
            }}
          />
          <Button
            variant="outline"
            className="w-full rounded-full"
            onClick={locate}
            disabled={locating}
            data-ocid="qibla.locate_button"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            {locating
              ? "Məkan təyin edilir..."
              : gps
                ? "Dəqiq məkanınız istifadə olunur"
                : "Dəqiq məkanımı istifadə et"}
          </Button>
          {locationError && (
            <p
              className="text-sm text-center text-destructive"
              role="alert"
              data-ocid="qibla.error_state"
            >
              {locationError}
            </p>
          )}
          <p className="text-center text-sm text-muted-foreground">
            Məkkəyə məsafə: {distance} km
          </p>
        </div>

        {needsCompassPermission &&
          !compassSupported &&
          !permissionRequested && (
            <button
              type="button"
              className="px-5 py-2.5 rounded-full text-sm font-semibold"
              style={{
                background: "oklch(var(--islamic-gold))",
                color: "oklch(var(--islamic-dark))",
              }}
              onClick={requestCompassPermission}
            >
              📱 Kompası işə sal
            </button>
          )}

        {isAligned ? (
          <div
            className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold animate-pulse"
            style={{
              background: "oklch(0.55 0.18 145 / 0.3)",
              border: "2px solid oklch(0.65 0.2 145)",
              color: "oklch(0.75 0.2 145)",
            }}
          >
            ✅ Qiblə istiqamətindasınız!
          </div>
        ) : compassSupported ? (
          <p className="text-white/70 text-sm text-center">
            📱 Telefonu döndürün — ox yuxarıya (🕋 işarəsinə) baxanda Qiblə
            istiqamətindasınız
          </p>
        ) : (
          <p className="text-white/65 text-xs text-center">
            Kompas sensoru tapılmadı — aşağıdakı dərəcəyə uyğun istiqamət
            götürün
          </p>
        )}

        <div
          className="relative"
          style={{
            width: 280,
            height: 280,
            filter: isAligned
              ? "drop-shadow(0 0 20px oklch(0.65 0.2 145))"
              : undefined,
            transition: "filter 0.5s ease",
          }}
        >
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: isAligned
                ? "2px solid oklch(0.65 0.2 145)"
                : "2px solid oklch(var(--islamic-gold) / 0.4)",
              background:
                "radial-gradient(circle, oklch(0.15 0.05 150) 0%, oklch(0.08 0.03 150) 100%)",
              boxShadow: isAligned
                ? "0 0 40px oklch(0.65 0.2 145 / 0.4), inset 0 0 40px oklch(0 0 0 / 0.3)"
                : "0 0 40px oklch(var(--islamic-gold) / 0.15), inset 0 0 40px oklch(0 0 0 / 0.3)",
              transition: "border 0.5s, box-shadow 0.5s",
            }}
          />

          {/* The dial turns with the phone so that its letters stay true */}
          <div
            className="absolute inset-0"
            style={{
              transform: `rotate(${compassSupported ? -deviceHeading : 0}deg)`,
            }}
          >
            {["Şm", "Şr", "C", "Q"].map((dir, i) => {
              const angle = i * 90;
              const rad = ((angle - 90) * Math.PI) / 180;
              const r = 120;
              const x = 140 + r * Math.cos(rad);
              const y = 140 + r * Math.sin(rad);
              return (
                <span
                  key={dir}
                  className="absolute text-xs font-bold"
                  style={{
                    left: x - 6,
                    top: y - 8,
                    color: dir === "Şm" ? "#f87171" : "rgba(255,255,255,0.7)",
                  }}
                >
                  {dir}
                </span>
              );
            })}

            {Array.from({ length: 36 }).map((_, i) => {
              const angle = i * 10;
              const rad = ((angle - 90) * Math.PI) / 180;
              const isMajor = angle % 90 === 0;
              const r1 = 105;
              const r2 = isMajor ? 92 : 98;
              const x1 = 140 + r1 * Math.cos(rad);
              const y1 = 140 + r1 * Math.sin(rad);
              const x2 = 140 + r2 * Math.cos(rad);
              const y2 = 140 + r2 * Math.sin(rad);
              return (
                <svg
                  key={angle}
                  aria-label="compass tick"
                  role="img"
                  className="absolute inset-0"
                  width={280}
                  height={280}
                  style={{ pointerEvents: "none" }}
                >
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={`rgba(255,255,255,${isMajor ? 0.3 : 0.12})`}
                    strokeWidth={isMajor ? 2 : 1}
                  />
                </svg>
              );
            })}
          </div>

          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              transform: `rotate(${needleAngle}deg)`,
              transition: compassSupported
                ? "transform 0.1s linear"
                : "transform 0.4s ease",
            }}
          >
            <div className="relative" style={{ width: 8, height: 200 }}>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: 8,
                  height: 100,
                  background: isAligned
                    ? "linear-gradient(to top, oklch(0.65 0.2 145), #22c55e)"
                    : "linear-gradient(to top, oklch(var(--islamic-gold)), #f59e0b)",
                  borderRadius: "4px 4px 0 0",
                  boxShadow: isAligned
                    ? "0 0 16px oklch(0.65 0.2 145)"
                    : "0 0 12px oklch(var(--islamic-gold) / 0.8)",
                  transition: "background 0.5s, box-shadow 0.5s",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  width: 8,
                  height: 100,
                  background:
                    "linear-gradient(to bottom, rgba(255,255,255,0.3), rgba(255,255,255,0.1))",
                  borderRadius: "0 0 4px 4px",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  background: isAligned
                    ? "oklch(0.65 0.2 145)"
                    : "oklch(var(--islamic-gold))",
                  boxShadow: isAligned
                    ? "0 0 8px oklch(0.65 0.2 145)"
                    : "0 0 8px oklch(var(--islamic-gold))",
                  zIndex: 10,
                  transition: "background 0.5s",
                }}
              />
            </div>
          </div>

          <div
            className="absolute"
            style={{
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              fontSize: 22,
              zIndex: 20,
            }}
          >
            🕋
          </div>
        </div>

        <div className="text-center">
          <p
            className="text-3xl font-bold"
            style={{ color: "oklch(var(--islamic-gold))" }}
          >
            {Math.round(qiblaAngle)}°
          </p>
          <p className="text-white/70 text-sm">Şimaldan saat yönündə</p>
          {compassSupported && (
            <p className="text-white/65 text-xs mt-1">
              Cihaz istiqaməti: {Math.round(deviceHeading)}°
            </p>
          )}
        </div>

        <div
          className="w-full max-w-sm rounded-2xl p-4 text-sm text-white/70 text-center"
          style={{
            background: "oklch(var(--islamic-dark) / 0.5)",
            border: "1px solid oklch(var(--islamic-gold) / 0.1)",
          }}
        >
          <Navigation
            size={16}
            className="inline mr-1"
            style={{ color: "oklch(var(--islamic-gold))" }}
          />
          Şm — şimal, Şr — şərq, C — cənub, Q — qərb. Kompasın düz göstərməsi
          üçün telefonu metal əşyalardan uzaq tutun.
        </div>
      </div>
    </div>
  );
}
