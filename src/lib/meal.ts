import { useSyncExternalStore } from "react";

/** The translations a reader can choose between. */
export const MEALS = {
  bunyadov: {
    label: "Azərbaycanca",
    detail: "Vasim Məmmədəliyev, Ziya Bünyadov",
  },
  ozdemir: {
    label: "Türkcə, şərhlə",
    detail: "Prof. Dr. Gazi Özdemir, Son Davet Kuran",
  },
} as const;

export type Meal = keyof typeof MEALS;

const STORAGE_KEY = "lightway_meal";
const listeners = new Set<() => void>();
let current: Meal = read();

function read(): Meal {
  try {
    return localStorage.getItem(STORAGE_KEY) === "ozdemir"
      ? "ozdemir"
      : "bunyadov";
  } catch {
    return "bunyadov";
  }
}

export function setMeal(meal: Meal) {
  current = meal;
  try {
    localStorage.setItem(STORAGE_KEY, meal);
  } catch {
    // Private mode: the choice lasts until the page is closed.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMeal(): Meal {
  return useSyncExternalStore(subscribe, () => current);
}

/** Özdemir translates some neighbouring verses together, as one passage. */
export interface Passage {
  from: number;
  to: number;
  text: string;
  /** The author's own commentary on the passage. */
  notes: string[];
}

export async function fetchOzdemirSurah(surah: number): Promise<Passage[]> {
  const res = await fetch(`/meal/${surah}.json`);
  if (!res.ok) throw new Error(`Meal yüklənmədi: ${res.status}`);
  return res.json();
}
