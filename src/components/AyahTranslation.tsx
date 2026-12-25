import { ChevronDown } from "lucide-react";
import { useOzdemirSurah } from "../hooks/useQueries";
import { useMeal } from "../lib/meal";

/** One verse in the translation the reader has chosen. */
export default function AyahTranslation({
  surah,
  ayah,
  azerbaijani,
  inList = false,
  className = "",
}: {
  surah: number;
  ayah: number;
  azerbaijani: string;
  /** Neighbouring verses are on the page too, so a shared text shows once. */
  inList?: boolean;
  className?: string;
}) {
  const meal = useMeal();
  const { data, isError, refetch } = useOzdemirSurah(surah, meal === "ozdemir");

  if (meal === "bunyadov") return <p className={className}>{azerbaijani}</p>;

  if (isError) {
    return (
      <button
        type="button"
        onClick={() => refetch()}
        className="text-sm underline text-muted-foreground"
      >
        Meal yüklənmədi. Yenidən cəhd edin.
      </button>
    );
  }
  if (!data) {
    return <p className="text-sm text-muted-foreground">Yüklənir...</p>;
  }

  const passage = data.find((p) => p.from <= ayah && ayah <= p.to);
  if (!passage) {
    return (
      <p className="text-sm text-muted-foreground">
        Bu ayənin tərcüməsi kitabda ayrıca verilməyib.
      </p>
    );
  }

  const shared = passage.to > passage.from;
  if (inList && ayah !== passage.from) {
    return (
      <p className="text-sm text-muted-foreground">
        Tərcüməsi {passage.from}-ci ayə ilə birlikdədir.
      </p>
    );
  }

  return (
    <div lang="tr">
      {shared && (
        <p lang="az" className="mb-1 text-xs font-semibold text-primary">
          {passage.from}–{passage.to} ayələri birlikdə
        </p>
      )}
      <p className={className}>{passage.text}</p>
      {passage.notes.length > 0 && (
        <details className="group mt-3 border-t border-border pt-2">
          <summary
            lang="az"
            className="flex cursor-pointer list-none items-center gap-1 py-1 text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden"
          >
            Müəllifin şərhi
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-2 pt-1 text-sm leading-relaxed text-muted-foreground">
            {passage.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
