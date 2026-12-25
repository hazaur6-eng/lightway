import { CheckCircle, Volume2, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  type Exercise,
  type Item,
  ordinal,
  playItem,
  recordWord,
  shuffle,
  stopSound,
} from "../../lib/arabic";
import { Button } from "../ui/button";

const isArabic = (text: string) => /[\u0600-\u06ff]/.test(text);

function OrderWords({
  words,
  answered,
  onAnswer,
}: {
  words: Item[];
  answered: boolean;
  onAnswer: (correct: boolean) => void;
}) {
  const [bank] = useState(() =>
    shuffle(words.map((word, i) => ({ id: i, ar: word.ar }))),
  );
  const [picked, setPicked] = useState<number[]>([]);
  const toggle = (id: number) => {
    if (answered) return;
    const next = picked.includes(id)
      ? picked.filter((p) => p !== id)
      : [...picked, id];
    setPicked(next);
    if (next.length === words.length)
      onAnswer(next.every((p, i) => words[p].ar === words[i].ar));
  };
  const word =
    "font-amiri rounded-xl border border-border bg-card px-3 text-2xl leading-[2] text-foreground";
  return (
    <div dir="rtl">
      <div className="mb-4 flex min-h-[4rem] flex-wrap gap-2 rounded-2xl border border-dashed border-input p-2">
        {picked.map((id) => (
          <button
            key={id}
            type="button"
            lang="ar"
            className={word}
            onClick={() => toggle(id)}
          >
            {words[id].ar}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {bank.map(({ id, ar }) => (
          <button
            key={id}
            type="button"
            lang="ar"
            disabled={picked.includes(id)}
            className={`${word} disabled:opacity-25`}
            onClick={() => toggle(id)}
            data-ocid="practice.word"
          >
            {ar}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Asks every question; a wrong answer comes back at the end until it is right. */
export default function Practice({
  exercises,
  onFinish,
}: {
  exercises: Exercise[];
  onFinish: (percent: number) => void;
}) {
  const [queue, setQueue] = useState(exercises);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [firstTry, setFirstTry] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const exercise = queue[index];
  const answered = correct !== null;
  const retry = index >= exercises.length;

  useEffect(() => {
    if (exercise.kind === "choice" && exercise.listen)
      playItem(exercise.listen);
  }, [exercise]);
  useEffect(() => stopSound, []);
  useEffect(() => {
    if (answered) next.current?.focus();
  }, [answered]);

  const answer = (right: boolean, option: string | null) => {
    if (answered) return;
    setChosen(option);
    setCorrect(right);
    if (right && !retry) setFirstTry((n) => n + 1);
    if (!right)
      setQueue((q) => [
        ...q,
        exercise.kind === "choice"
          ? { ...exercise, options: shuffle(exercise.options) }
          : exercise,
      ]);
    if (exercise.kind === "choice" && exercise.word) {
      if (!retry) recordWord(exercise.word.ar, right);
      if (!exercise.listen) playItem(exercise.word);
    }
  };
  const goOn = () => {
    if (index + 1 === queue.length) {
      onFinish(Math.round((firstTry / exercises.length) * 100));
      return;
    }
    setChosen(null);
    setCorrect(null);
    setIndex(index + 1);
  };

  return (
    <div data-ocid="practice">
      <p className="sr-only">
        {ordinal(index + 1)} sual, cəmi {queue.length}
      </p>
      <div
        aria-hidden="true"
        className="mb-5 h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${(index / queue.length) * 100}%` }}
        />
      </div>
      {retry && (
        <p className="mb-2 text-sm font-semibold text-primary">
          Səhv etdiyiniz sual, bir də yoxlayın
        </p>
      )}
      <h2 className="mb-4 text-xl font-bold text-foreground">
        {exercise.prompt}
      </h2>

      {exercise.kind === "order" ? (
        <OrderWords
          key={index}
          words={exercise.words}
          answered={answered}
          onAnswer={(right) => answer(right, null)}
        />
      ) : (
        <>
          {exercise.ar && (
            <p
              lang="ar"
              dir="rtl"
              className="font-amiri mb-4 text-center text-5xl leading-[1.8] text-primary"
            >
              {exercise.ar}
            </p>
          )}
          {exercise.listen && (
            <button
              type="button"
              aria-label="Yenidən dinlə"
              onClick={() => exercise.listen && playItem(exercise.listen)}
              className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground active:scale-95"
            >
              <Volume2 className="h-9 w-9" />
            </button>
          )}
          <div className="grid gap-2">
            {exercise.options.map((option) => {
              const right = answered && option === exercise.answer;
              const wrong = answered && option === chosen && !right;
              return (
                <button
                  key={option}
                  type="button"
                  disabled={answered}
                  onClick={() => answer(option === exercise.answer, option)}
                  className={`flex min-h-[3.25rem] items-center justify-between gap-3 rounded-2xl border-2 px-4 py-2 text-left ${
                    right
                      ? "border-emerald-400 bg-emerald-950"
                      : wrong
                        ? "border-red-400 bg-red-950"
                        : "border-border bg-card"
                  }`}
                  data-ocid="practice.option"
                >
                  <span
                    dir="auto"
                    className={
                      isArabic(option)
                        ? "font-amiri text-2xl leading-[1.7] text-foreground"
                        : "font-semibold text-foreground"
                    }
                  >
                    {option}
                  </span>
                  {right && (
                    <CheckCircle className="h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                  {wrong && (
                    <XCircle className="h-5 w-5 shrink-0 text-red-400" />
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      <div aria-live="polite" className="mt-5 min-h-[7rem]">
        {answered && (
          <>
            <p className="mb-3 font-semibold text-foreground">
              {correct ? "Düzdür!" : "Düzgün cavab: "}
              {!correct &&
                (exercise.kind === "order" ? (
                  <span lang="ar" dir="rtl" className="font-amiri text-xl">
                    {exercise.words.map((w) => w.ar).join(" ")}
                  </span>
                ) : (
                  <span dir="auto">{exercise.answer}</span>
                ))}
              {exercise.kind === "choice" && exercise.word && (
                <span className="block text-sm font-normal text-muted-foreground">
                  <span lang="ar" dir="rtl" className="font-amiri text-lg">
                    {exercise.word.ar}
                  </span>{" "}
                  {exercise.word.latin}: {exercise.word.az}
                </span>
              )}
            </p>
            <Button
              ref={next}
              onClick={goOn}
              className="h-12 w-full rounded-full text-base font-bold"
              data-ocid="practice.next"
            >
              Davam et
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
