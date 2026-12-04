import { Globe } from "lucide-react";

import { useI18n } from "@/i18n";
import { LOCALES, LOCALE_LABELS, isLocale } from "@/i18n/locales";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="relative inline-flex items-center gap-1.5 text-sm text-cream/85">
      <Globe className="size-4 text-gold" aria-hidden="true" />
      <span className="sr-only">{t.languageLabel}</span>
      <select
        data-track-ignore
        value={locale}
        onChange={(event) => {
          if (isLocale(event.target.value)) setLocale(event.target.value);
        }}
        className="cursor-pointer appearance-none rounded-full border border-gold/40 bg-pine-surface/80 py-1 pr-3 pl-2 text-sm text-cream focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-hidden"
      >
        {LOCALES.map((code) => (
          <option key={code} value={code} className="bg-pine text-cream">
            {LOCALE_LABELS[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
