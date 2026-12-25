import { useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import LessonSteps, { WordRow } from "../components/arabic/LessonSteps";
import LetterCard from "../components/arabic/LetterCard";
import Practice from "../components/arabic/Practice";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import {
  type Exercise,
  LESSONS,
  LETTERS,
  type Lesson,
  UNITS,
  dueWords,
  finishLesson,
  learnedWords,
  lessonExercises,
  lessonWords,
  reviewExercises,
  useProgress,
} from "../lib/arabic";

const REVIEW = "tekrar";

function useOpenLesson() {
  const navigate = useNavigate();
  return (ders?: string, replace = false) =>
    navigate({ to: "/arabic-learn", search: { ders }, replace });
}

/** A lesson's goal is either a short phrase or the letters it teaches. */
function Goal({ text, className }: { text: string; className: string }) {
  const arabic = /^[\u0600-\u06ff\s]+$/.test(text);
  return (
    <span
      lang={arabic ? "ar" : undefined}
      dir={arabic ? "rtl" : undefined}
      className={`block w-fit ${className} ${arabic ? "font-amiri text-xl leading-[1.6]" : ""}`}
    >
      {text}
    </span>
  );
}

function BackButton() {
  const open = useOpenLesson();
  return (
    <button
      type="button"
      onClick={() => open()}
      className="mb-3 flex min-h-[44px] items-center gap-2 text-sm font-semibold text-primary"
      data-ocid="learn.back"
    >
      <ArrowLeft className="h-4 w-4" /> Bütün dərslər
    </button>
  );
}

function Result({ percent, lesson }: { percent: number; lesson?: Lesson }) {
  const open = useOpenLesson();
  const next = lesson && LESSONS[LESSONS.indexOf(lesson) + 1];
  return (
    <div
      className="rounded-2xl border border-border bg-card p-6 text-center"
      data-ocid="practice.result"
    >
      <p className="text-5xl font-extrabold text-primary">{percent}%</p>
      <p className="mt-2 font-semibold text-foreground">
        {percent === 100
          ? "Əla! Hamısını birinci dəfədən bildiniz."
          : percent >= 70
            ? "Yaxşı nəticədir!"
            : "Dərsi bir də oxusanız, yadda daha yaxşı qalar."}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Sözləri unutmamaq üçün "Təkrar" düyməsi ilə vaxtaşırı yoxlayın.
      </p>
      <div className="mt-5 grid gap-2">
        {next && (
          <Button
            className="h-12 rounded-full text-base font-bold"
            onClick={() => open(next.id, true)}
            data-ocid="learn.next"
          >
            Növbəti: {next.title}
          </Button>
        )}
        <Button
          variant="outline"
          className="h-12 rounded-full"
          onClick={() => open(undefined, true)}
        >
          Bütün dərslər
        </Button>
      </div>
    </div>
  );
}

function LessonView({ lesson }: { lesson: Lesson }) {
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const top = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new part of the lesson starts at its top
  useEffect(() => {
    top.current?.scrollIntoView();
  }, [exercises, percent]);

  return (
    <div ref={top} className="scroll-mt-4 px-4 py-4">
      <BackButton />
      {percent !== null ? (
        <Result percent={percent} lesson={lesson} />
      ) : exercises ? (
        <Practice
          exercises={exercises}
          onFinish={(score) => {
            finishLesson(lesson.id, score);
            setPercent(score);
          }}
        />
      ) : (
        <>
          <h1 className="text-2xl font-extrabold text-foreground">
            {lesson.title}
          </h1>
          <Goal text={lesson.goal} className="mb-5 text-muted-foreground" />
          <LessonSteps lesson={lesson} />
          <Button
            className="mt-6 h-12 w-full rounded-full text-base font-bold"
            onClick={() => setExercises(lessonExercises(lesson))}
            data-ocid="learn.practice"
          >
            Məşqə başla
          </Button>
        </>
      )}
    </div>
  );
}

function ReviewView() {
  const progress = useProgress();
  // Fixed at the start: answers change what is due.
  const [exercises] = useState(() => {
    const due = dueWords(progress);
    return reviewExercises(due.length ? due : learnedWords(progress));
  });
  const [percent, setPercent] = useState<number | null>(null);
  return (
    <div className="px-4 py-4">
      <BackButton />
      {percent !== null ? (
        <Result percent={percent} />
      ) : exercises.length ? (
        <Practice exercises={exercises} onFinish={setPercent} />
      ) : (
        <p className="text-foreground">
          Hələ təkrar etməyə söz yoxdur. Əvvəlcə bir dərsi bitirin.
        </p>
      )}
    </div>
  );
}

function LessonList() {
  const progress = useProgress();
  const open = useOpenLesson();
  const next = LESSONS.find((lesson) => !(lesson.id in progress.done));
  return (
    <div className="space-y-3">
      {UNITS.map((unit, u) => {
        const done = unit.lessons.filter((l) => l.id in progress.done).length;
        return (
          <details
            key={unit.id}
            open={next ? unit.lessons.includes(next) : u === 0}
            className="group rounded-2xl border border-border bg-card"
            data-ocid={`learn.unit.${unit.id}`}
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-primary">
                  {u + 1}. {unit.title}
                </h2>
                <p className="text-sm text-muted-foreground">{unit.about}</p>
              </div>
              <span className="text-sm font-semibold text-foreground">
                {done}/{unit.lessons.length}
              </span>
              <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <ol className="border-t border-border">
              {unit.lessons.map((lesson, i) => {
                const score = progress.done[lesson.id];
                return (
                  <li
                    key={lesson.id}
                    className="border-b border-border last:border-0"
                  >
                    <button
                      type="button"
                      onClick={() => open(lesson.id)}
                      className="flex min-h-[3.5rem] w-full items-center gap-3 px-4 py-2 text-left"
                      data-ocid={`learn.lesson.${lesson.id}`}
                    >
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                          score !== undefined || lesson === next
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-foreground"
                        }`}
                      >
                        {score !== undefined ? (
                          <Check className="h-4 w-4" aria-label="Bitib" />
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-foreground">
                          {lesson.title}
                        </span>
                        <Goal
                          text={lesson.goal}
                          className="text-sm text-muted-foreground"
                        />
                      </span>
                      {score !== undefined && (
                        <span className="text-sm text-muted-foreground">
                          {score}%
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </details>
        );
      })}
    </div>
  );
}

function LetterTable() {
  const [selected, setSelected] = useState(LETTERS[0]);
  return (
    <div>
      <LetterCard letter={selected} />
      <div className="mt-4 grid grid-cols-5 gap-2" dir="rtl">
        {LETTERS.map((letter) => (
          <button
            key={letter.ar}
            type="button"
            aria-pressed={selected === letter}
            onClick={() => setSelected(letter)}
            className={`rounded-xl border-2 bg-card pb-1 ${
              selected === letter ? "border-primary" : "border-border"
            }`}
            data-ocid="alphabet.item"
          >
            <span
              lang="ar"
              className="font-amiri block text-2xl leading-[1.7] text-primary"
            >
              {letter.ar}
            </span>
            <span dir="ltr" className="block text-xs text-foreground">
              {letter.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

const WORD_GROUPS = LESSONS.filter((lesson) =>
  /^(s\d|q\d)/.test(lesson.id),
).map((lesson) => ({ lesson, words: lessonWords(lesson) }));

/** Lets "rehmet" find "raḥmət" and "mərhəmət". */
const plain = (text: string) =>
  text
    .toLocaleLowerCase("az")
    .normalize("NFD")
    .replace(/[\p{M}ʿʾ']/gu, "")
    .replace(/[aə]/g, "e")
    .replace(/ı/g, "i")
    .replace(/ẕ/g, "z");

function Dictionary() {
  const [query, setQuery] = useState("");
  const wanted = plain(query.trim());
  const groups = WORD_GROUPS.map(({ lesson, words }) => ({
    lesson,
    words: words.filter((word) =>
      plain(`${word.az} ${word.latin} ${word.ar}`).includes(wanted),
    ),
  })).filter((group) => group.words.length);
  return (
    <div>
      <label
        htmlFor="arabic-word"
        className="mb-1 block text-sm font-semibold text-muted-foreground"
      >
        Söz axtarın
      </label>
      <Input
        id="arabic-word"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Məsələn: mərhəmət"
        className="mb-4 h-11"
        data-ocid="learn.search"
      />
      {groups.length === 0 && (
        <p className="text-foreground">Belə söz dərslərdə yoxdur.</p>
      )}
      {groups.map(({ lesson, words }) => (
        <section key={lesson.id} className="mb-5">
          <h2 className="mb-1 font-bold text-primary">{lesson.title}</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4 py-1">
            {words.map((word) => (
              <WordRow key={word.ar} item={word} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Overview() {
  const progress = useProgress();
  const open = useOpenLesson();
  const done = LESSONS.filter((lesson) => lesson.id in progress.done).length;
  const next = LESSONS.find((lesson) => !(lesson.id in progress.done));
  const learned = Object.keys(progress.words).length;
  const due = dueWords(progress).length;
  return (
    <div className="px-4 py-5">
      <h1 className="text-2xl font-extrabold text-foreground">
        Quran ərəbcəsini öyrənin
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Hərflərdən başlayıb qısa surələri mənası ilə oxumağa qədər. Hər dərs bir
        neçə dəqiqə çəkir.
      </p>

      <section className="my-5 rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${(done / LESSONS.length) * 100}%` }}
          />
        </div>
        <p className="mb-3 text-sm text-foreground">
          {done}/{LESSONS.length} dərs bitib, {learned} söz məşq olunub
        </p>
        <div className="grid gap-2">
          {next && (
            <Button
              className="h-12 rounded-full text-base font-bold"
              onClick={() => open(next.id)}
              data-ocid="learn.continue"
            >
              {done ? "Davam et" : "Başla"}: {next.title}
            </Button>
          )}
          {learned > 0 && (
            <Button
              variant="outline"
              className="h-12 rounded-full"
              onClick={() => open(REVIEW)}
              data-ocid="learn.review"
            >
              {due
                ? `Təkrar: ${due} sözün vaxtı çatıb`
                : "Öyrəndiyim sözləri təkrar et"}
            </Button>
          )}
        </div>
      </section>

      <Tabs defaultValue="dersler">
        <TabsList className="mb-4 h-12 w-full rounded-2xl">
          {[
            ["dersler", "Dərslər"],
            ["herfler", "Hərflər"],
            ["lugat", "Lüğət"],
          ].map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="h-full flex-1 rounded-xl font-semibold"
              data-ocid={`learn.tab.${value}`}
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="dersler">
          <LessonList />
        </TabsContent>
        <TabsContent value="herfler">
          <LetterTable />
        </TabsContent>
        <TabsContent value="lugat">
          <Dictionary />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ArabicLearnPage() {
  const { ders } = useSearch({ strict: false }) as { ders?: string };
  const lesson = LESSONS.find((l) => l.id === ders);
  return (
    <div className="min-h-screen bg-background pb-24">
      {ders === REVIEW ? (
        <ReviewView />
      ) : lesson ? (
        <LessonView key={lesson.id} lesson={lesson} />
      ) : (
        <Overview />
      )}
    </div>
  );
}
