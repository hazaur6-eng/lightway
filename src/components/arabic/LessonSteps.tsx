import {
  FORM_NAMES,
  type Item,
  type Lesson,
  letterForms,
  ordinal,
  playItem,
  speak,
} from "../../lib/arabic";
import LetterCard from "./LetterCard";
import SoundButton from "./SoundButton";

export function WordRow({ item }: { item: Item }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground">{item.az}</p>
        <p className="text-sm italic text-muted-foreground">{item.latin}</p>
      </div>
      <span
        lang="ar"
        dir="rtl"
        className="font-amiri text-right text-2xl leading-[1.8] text-primary"
      >
        {item.ar}
      </span>
      <SoundButton item={item} />
    </li>
  );
}

const heading = "mb-2 text-base font-bold text-primary";

/** The teaching part of a lesson. */
export default function LessonSteps({ lesson }: { lesson: Lesson }) {
  return (
    <div className="space-y-5">
      {lesson.steps.map((step, i) => {
        const key = `${lesson.id}-${i}`;
        if (step.t === "text")
          return (
            <p key={key} className="leading-relaxed text-foreground">
              {step.text}
            </p>
          );
        if (step.t === "letters")
          return (
            <div key={key} className="space-y-3">
              {step.letters.map((letter) => (
                <LetterCard key={letter.ar} letter={letter} />
              ))}
            </div>
          );
        if (step.t === "syllables")
          return (
            <section key={key}>
              <h3 className={heading}>{step.title}</h3>
              <div className="grid grid-cols-3 gap-2" dir="rtl">
                {step.items.map((item) => (
                  <button
                    key={item.ar}
                    type="button"
                    onClick={() => speak(item.ar)}
                    className="rounded-xl border border-border bg-card py-2 active:scale-95"
                    data-ocid="learn.syllable"
                  >
                    <span
                      lang="ar"
                      className="font-amiri block text-3xl leading-[1.7] text-primary"
                    >
                      {item.ar}
                    </span>
                    <span dir="ltr" className="text-sm text-foreground">
                      {item.latin}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        if (step.t === "forms")
          return (
            <table
              key={key}
              className="w-full overflow-hidden rounded-2xl border border-border bg-card text-center"
              dir="rtl"
            >
              <thead>
                <tr className="text-xs text-muted-foreground">
                  {FORM_NAMES.map((name) => (
                    <th key={name} scope="col" className="py-2 font-semibold">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {step.letters.map((letter) => (
                  <tr key={letter} className="border-t border-border">
                    {letterForms(letter).map((form, column) => (
                      <td
                        key={FORM_NAMES[column]}
                        lang="ar"
                        className={`font-amiri text-2xl leading-[1.9] ${
                          column ? "text-foreground" : "text-primary"
                        }`}
                      >
                        {form}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        if (step.t === "ayahs")
          return (
            <section key={key} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Sözə toxunun və dinləyin. Sağdan sola oxunur.
              </p>
              {step.ayahs.map((ayah) => (
                <article
                  key={ayah.n}
                  className="rounded-2xl border border-border bg-card p-3"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-primary">
                      {ordinal(ayah.n)} ayə
                    </h3>
                    <SoundButton
                      item={{
                        ar: ayah.words.map((w) => w.ar).join(" "),
                        q: `${step.surah}:${ayah.n}:1-${ayah.words.length}`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2" dir="rtl">
                    {ayah.words.map((word) => (
                      <button
                        key={word.q}
                        type="button"
                        onClick={() => playItem(word)}
                        className="min-w-[6.25rem] flex-1 rounded-xl bg-background px-2 py-1 active:scale-95"
                        data-ocid="learn.word"
                      >
                        <span
                          lang="ar"
                          className="font-amiri block text-2xl leading-[1.8] text-primary"
                        >
                          {word.ar}
                        </span>
                        <span
                          dir="ltr"
                          className="block text-xs italic text-muted-foreground"
                        >
                          {word.latin}
                        </span>
                        <span
                          dir="ltr"
                          className="block text-sm leading-snug text-foreground"
                        >
                          {word.az}
                        </span>
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </section>
          );
        return (
          <section key={key}>
            <h3 className={heading}>{step.title}</h3>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4 py-1">
              {step.items.map((item) => (
                <WordRow key={item.ar} item={item} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
