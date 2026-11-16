import { useFormField } from "@/components/ui/form";
import { useI18n } from "@/i18n/I18nProvider";
import type { Dict } from "@/i18n/en";

/** Form error message that translates validation keys (schemas use keys of `t.validation`). */
export function TFormMessage() {
  const { error, formMessageId } = useFormField();
  const { t } = useI18n();
  if (!error?.message) return null;
  const key = error.message as keyof Dict["validation"];
  return (
    <p id={formMessageId} className="text-xs font-medium text-destructive">
      {t.validation[key] ?? error.message}
    </p>
  );
}
