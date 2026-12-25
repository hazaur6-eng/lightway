import { useEffect, useState } from "react";
import { bakuNow } from "../lib/prayer";

/** Azerbaijan's current date and time, kept up to date while mounted. */
export function useBakuNow() {
  const [now, setNow] = useState(() => bakuNow());
  useEffect(() => {
    const interval = setInterval(() => setNow(bakuNow()), 15_000);
    return () => clearInterval(interval);
  }, []);
  return now;
}
