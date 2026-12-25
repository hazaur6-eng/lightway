import { useSyncExternalStore } from "react";
import course from "./arabic-course.json";

/** A word or phrase. `q` is its place in the Quran: "surah:ayah:word" or "surah:ayah:from-to". */
export type Item = { ar: string; latin: string; az: string; q?: string };
export type Letter = {
  ar: string;
  name: string;
  sound: string;
  tip: string;
  word: Item;
};
export type Step =
  | { t: "text"; text: string }
  | { t: "items"; title: string; items: Item[] }
  | { t: "syllables"; title: string; items: { ar: string; latin: string }[] }
  | { t: "letters"; letters: Letter[] }
  | { t: "forms"; letters: string[] }
  | { t: "ayahs"; surah: number; ayahs: { n: number; words: Item[] }[] };
export type Lesson = {
  id: string;
  title: string;
  goal: string;
  steps: Step[];
  quiz: { q: string; ar?: string; a: string; wrong: string[] }[];
};
export type Unit = {
  id: string;
  title: string;
  about: string;
  lessons: Lesson[];
};

export const UNITS = course as Unit[];
export const LESSONS = UNITS.flatMap((unit) => unit.lessons);
export const LETTERS = LESSONS.flatMap((lesson) =>
  lesson.steps.flatMap((step) => (step.t === "letters" ? step.letters : [])),
);

/** Letters that never join to the one after them. */
const NON_JOINING = "اأإدذرزوةىء";

/** In the order `letterForms` gives them. */
export const FORM_NAMES = ["Ayrı", "Əvvəldə", "Ortada", "Sonda"];

export function letterForms(letter: string) {
  if (letter === "ء") return [letter, letter, letter, letter];
  const joins = !NON_JOINING.includes(letter);
  return [
    letter,
    joins ? `${letter}ـ` : letter,
    joins ? `ـ${letter}ـ` : `ـ${letter}`,
    `ـ${letter}`,
  ];
}

export function lessonWords(lesson: Lesson): Item[] {
  const words = lesson.steps.flatMap((step) => {
    if (step.t === "items") return step.items;
    if (step.t === "letters") return step.letters.map((l) => l.word);
    if (step.t === "ayahs") return step.ayahs.flatMap((a) => a.words);
    return [];
  });
  return [...new Map(words.map((word) => [word.ar, word])).values()];
}

// --- Progress, kept in this browser -------------------------------------

type WordState = { box: number; due: number };
type Progress = {
  /** Lesson id → best score in percent. */
  done: Record<string, number>;
  /** Arabic word → how well it is known and when to ask it again. */
  words: Record<string, WordState>;
};

const STORAGE_KEY = "lightway_arabic";
const DAY = 86_400_000;
/** Days until a word comes back, by box. */
const INTERVALS = [0, 1, 3, 7, 16, 35];
const listeners = new Set<() => void>();
let progress = readProgress();

function readProgress(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return { done: saved?.done ?? {}, words: saved?.words ?? {} };
  } catch {
    return { done: {}, words: {} };
  }
}

function save(next: Progress) {
  progress = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode: progress lasts until the page is closed.
  }
  for (const listener of listeners) listener();
}

export function useProgress() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => progress,
  );
}

export function finishLesson(id: string, percent: number) {
  const best = Math.max(percent, progress.done[id] ?? 0);
  save({ ...progress, done: { ...progress.done, [id]: best } });
}

export function recordWord(ar: string, correct: boolean) {
  const box = progress.words[ar]?.box ?? 0;
  const next = correct ? Math.min(box + 1, INTERVALS.length - 1) : 0;
  const due = Date.now() + INTERVALS[next] * DAY;
  save({
    ...progress,
    words: { ...progress.words, [ar]: { box: next, due } },
  });
}

/** The meaning from the first lesson that teaches the word. */
const ALL_WORDS = new Map(
  LESSONS.flatMap(lessonWords)
    .reverse()
    .map((word) => [word.ar, word]),
);

export function learnedWords(state: Progress): Item[] {
  return Object.keys(state.words).flatMap((ar) => ALL_WORDS.get(ar) ?? []);
}

export function dueWords(state: Progress, now = Date.now()): Item[] {
  return Object.entries(state.words)
    .filter(([, word]) => word.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .flatMap(([ar]) => ALL_WORDS.get(ar) ?? []);
}

// --- Exercises -----------------------------------------------------------

export type Exercise =
  | {
      kind: "choice";
      prompt: string;
      ar?: string;
      /** Play this instead of showing it. */
      listen?: Item;
      options: string[];
      answer: string;
      /** The word this question is about, for spaced repetition. */
      word?: Item;
    }
  | { kind: "order"; prompt: string; words: Item[] };

export function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function options(answer: string, others: string[], count = 3) {
  const wrong = [...new Set(others)].filter((other) => other !== answer);
  return shuffle([answer, ...shuffle(wrong).slice(0, count)]);
}

function wordExercise(word: Item, pool: Item[], kind: number): Exercise {
  // Words with the same meaning would make two answers correct.
  const others = pool.filter((o) => o.az !== word.az && o.ar !== word.ar);
  if (kind === 1)
    return {
      kind: "choice",
      prompt: `"${word.az}" hansıdır?`,
      options: options(
        word.ar,
        others.map((o) => o.ar),
      ),
      answer: word.ar,
      word,
    };
  if (kind === 2 && word.q)
    return {
      kind: "choice",
      prompt: "Dinləyin. Hansı sözdür?",
      listen: word,
      options: options(
        word.ar,
        others.map((o) => o.ar),
      ),
      answer: word.ar,
      word,
    };
  return {
    kind: "choice",
    prompt: "Bu nə deməkdir?",
    ar: word.ar,
    options: options(
      word.az,
      others.map((o) => o.az),
    ),
    answer: word.az,
    word,
  };
}

const LESSON_LENGTH = 12;

export function lessonExercises(lesson: Lesson): Exercise[] {
  const fixed: Exercise[] = lesson.quiz.map((item) => ({
    kind: "choice",
    prompt: item.q,
    ar: item.ar,
    options: shuffle([item.a, ...item.wrong]),
    answer: item.a,
  }));
  const letters = lesson.steps.flatMap((s) =>
    s.t === "letters" ? s.letters : [],
  );
  const letterQuestions = letters.map((letter, i): Exercise => {
    const others = letters.length > 3 ? letters : LETTERS;
    return i % 2
      ? {
          kind: "choice",
          prompt: `"${letter.name}" hansıdır?`,
          options: options(
            letter.ar,
            others.map((l) => l.ar),
          ),
          answer: letter.ar,
        }
      : {
          kind: "choice",
          prompt: "Bu hərfin adı nədir?",
          ar: letter.ar,
          options: options(
            letter.name,
            others.map((l) => l.name),
          ),
          answer: letter.name,
        };
  });
  const syllables = lesson.steps.flatMap((s) =>
    s.t === "syllables" ? s.items : [],
  );
  const syllableQuestions = shuffle(syllables)
    .slice(0, 4)
    .map(
      (item): Exercise => ({
        kind: "choice",
        prompt: "Necə oxunur?",
        ar: item.ar,
        options: options(
          item.latin,
          syllables.map((s) => s.latin),
        ),
        answer: item.latin,
      }),
    );
  const ayahs = lesson.steps.flatMap((s) => (s.t === "ayahs" ? s.ayahs : []));
  const orderQuestions = shuffle(
    ayahs.filter((a) => a.words.length > 2 && a.words.length < 8),
  )
    .slice(0, 2)
    .map(
      (ayah): Exercise => ({
        kind: "order",
        prompt: `${ordinal(ayah.n)} ayənin sözlərini sıra ilə seçin`,
        words: ayah.words,
      }),
    );

  const words = shuffle(lessonWords(lesson));
  const pool = words.length > 3 ? words : [...words, ...ALL_WORDS.values()];
  const firm = [
    ...fixed,
    ...letterQuestions,
    ...syllableQuestions,
    ...orderQuestions,
  ];
  const room = Math.max(LESSON_LENGTH - firm.length, 3);
  const wordQuestions = words
    .slice(0, room)
    .map((word, i) => wordExercise(word, pool, i % 3));
  return [
    ...letterQuestions,
    ...syllableQuestions,
    ...wordQuestions,
    ...shuffle(fixed),
    ...orderQuestions,
  ];
}

export function reviewExercises(words: Item[]): Exercise[] {
  return words.slice(0, LESSON_LENGTH).map((word, i) => {
    const meaning = word.az.toLocaleLowerCase("az");
    // "kitab" and "bir kitab" side by side would both look right.
    const pool = [...ALL_WORDS.values()].filter((other) => {
      const az = other.az.toLocaleLowerCase("az");
      return !az.includes(meaning) && !meaning.includes(az);
    });
    return wordExercise(word, pool, i % 3);
  });
}

/** "1-ci", "3-cü", "6-cı", "10-cu" */
export function ordinal(n: number) {
  const last = n % 10 || (n % 100 ? 10 : 0);
  const suffix = [6, 40, 60, 90].includes(n)
    ? "cı"
    : last === 6
      ? "cı"
      : last === 9 || n === 10 || n === 30
        ? "cu"
        : last === 3 || last === 4 || n === 100
          ? "cü"
          : "ci";
  return `${n}-${suffix}`;
}

// --- Sound -----------------------------------------------------------------

const SPEECH =
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  typeof SpeechSynthesisUtterance !== "undefined";

const pad = (n: string | number) => String(n).padStart(3, "0");

function recordings(q: string) {
  const [surah, ayah, words] = q.split(":");
  const [from, to = from] = words.split("-").map(Number);
  return Array.from(
    { length: to - from + 1 },
    (_, i) =>
      `https://audio.qurancdn.com/wbw/${pad(surah)}_${pad(ayah)}_${pad(from + i)}.mp3`,
  );
}

let player: HTMLAudioElement | null = null;
let turn = 0;

export function stopSound() {
  turn++;
  player?.pause();
  if (SPEECH) window.speechSynthesis.cancel();
}

/** Reads text with the phone's own Arabic voice. */
export function speak(text: string) {
  stopSound();
  if (!SPEECH) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ar-SA";
  utterance.rate = 0.75;
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.startsWith("ar"));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

/** Plays the reciter's recording of a Quran word, or the phone's voice without one. */
export async function playItem(item: { ar: string; q?: string }) {
  stopSound();
  if (!item.q) return speak(item.ar);
  const mine = turn;
  player ??= new Audio();
  const audio = player;
  try {
    for (const url of recordings(item.q)) {
      if (mine !== turn) return;
      audio.src = url;
      const ended = new Promise<void>((resolve, reject) => {
        audio.onended = () => resolve();
        audio.onerror = () => reject(new Error("audio"));
      });
      await Promise.all([audio.play(), ended]);
    }
  } catch {
    if (mine === turn) speak(item.ar);
  }
}
