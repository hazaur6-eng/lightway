import { Volume2 } from "lucide-react";
import { type Item, playItem } from "../../lib/arabic";

export default function SoundButton({
  item,
  className = "",
}: { item: Pick<Item, "ar" | "q">; className?: string }) {
  return (
    <button
      type="button"
      aria-label={`${item.ar}: dinlə`}
      onClick={() => playItem(item)}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary text-primary active:scale-95 ${className}`}
      data-ocid="learn.sound"
    >
      <Volume2 className="h-5 w-5" />
    </button>
  );
}
