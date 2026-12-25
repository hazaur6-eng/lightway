import { FORM_NAMES, type Letter, letterForms } from "../../lib/arabic";
import SoundButton from "./SoundButton";

/** A letter with its sound, its four shapes and a word from the Quran. */
export default function LetterCard({ letter }: { letter: Letter }) {
  // The last three signs are not letters with a name sound of their own.
  const hasSound = !"اءةى".includes(letter.ar);
  return (
    <article className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-4">
        <span
          lang="ar"
          className="font-amiri w-16 shrink-0 text-center text-5xl leading-[1.5] text-primary"
        >
          {letter.ar}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold text-foreground">{letter.name}</h3>
          <p className="text-sm text-muted-foreground">Səsi: {letter.sound}</p>
        </div>
        {hasSound && <SoundButton item={{ ar: `${letter.ar}َ` }} />}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-foreground">
        {letter.tip}
      </p>
      <dl className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-background p-2 text-center">
        {letterForms(letter.ar).map((form, i) => (
          <div key={FORM_NAMES[i]} className="flex flex-col-reverse">
            <dt className="text-xs text-muted-foreground">{FORM_NAMES[i]}</dt>
            <dd
              lang="ar"
              dir="rtl"
              className="font-amiri text-2xl leading-[1.7] text-foreground"
            >
              {(letter.ar === "ة" || letter.ar === "ى") && (i === 1 || i === 2)
                ? "–"
                : form}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-center gap-3">
        <span
          lang="ar"
          dir="rtl"
          className="font-amiri text-2xl leading-[1.7] text-primary"
        >
          {letter.word.ar}
        </span>
        <span className="min-w-0 flex-1 text-sm text-foreground">
          <span className="italic text-muted-foreground">
            {letter.word.latin}
          </span>
          <br />
          {letter.word.az}
        </span>
        <SoundButton item={letter.word} />
      </div>
    </article>
  );
}
