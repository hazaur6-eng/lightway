import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MapPin } from "lucide-react";
import { useI18n } from "../contexts/i18n";
import { CITIES, type City } from "../lib/prayer";

export default function CitySelect({
  value,
  onChange,
}: {
  /** Empty while something other than a listed city is in use. */
  value: City | "";
  onChange: (city: City) => void;
}) {
  const { t } = useI18n();
  return (
    <Select value={value} onValueChange={(city) => onChange(city as City)}>
      <SelectTrigger
        className="w-full"
        aria-label={t("city")}
        data-ocid="city.select"
      >
        <span className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-muted-foreground" />
          <SelectValue placeholder={t("city")} />
        </span>
      </SelectTrigger>
      <SelectContent>
        {Object.entries(CITIES).map(([slug, name]) => (
          <SelectItem key={slug} value={slug}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
