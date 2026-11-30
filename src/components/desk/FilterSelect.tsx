import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/i18n/I18nProvider";
import { ALL_VALUE } from "@/lib/filters";

export const ALL = ALL_VALUE;

/** Toolbar dropdown with an "All" option; the trigger reads "Label: Value". */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const { t } = useI18n();
  const selected =
    value === ALL ? t.common.all : (options.find((o) => o.value === value)?.label ?? t.common.all);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-9 w-full bg-card sm:w-48">
        <SelectValue>
          <span className="text-muted-foreground">{label}: </span>
          <span className="font-medium text-foreground">{selected}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{t.common.all}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
