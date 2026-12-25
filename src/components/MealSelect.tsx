import { MEALS, type Meal, setMeal, useMeal } from "../lib/meal";

/** Lets the reader choose the translation; the choice is remembered. */
export default function MealSelect({ className = "" }: { className?: string }) {
  const meal = useMeal();
  return (
    <fieldset className={className} data-ocid="meal.select">
      <legend className="text-sm font-semibold text-muted-foreground mb-2">
        Meal (tərcümə)
      </legend>
      <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl border border-border bg-card">
        {(Object.keys(MEALS) as Meal[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={meal === key}
            onClick={() => setMeal(key)}
            className={`rounded-xl px-2 py-2 text-sm font-semibold transition-colors ${
              meal === key
                ? "bg-primary text-primary-foreground"
                : "text-foreground"
            }`}
            data-ocid={`meal.${key}`}
          >
            {MEALS[key].label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{MEALS[meal].detail}</p>
    </fieldset>
  );
}
