import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { de } from "@/i18n/messages/de";
import { en, type Messages } from "@/i18n/messages/en";
import { es } from "@/i18n/messages/es";
import { fr } from "@/i18n/messages/fr";
import { it } from "@/i18n/messages/it";
import { nl } from "@/i18n/messages/nl";
import { pt } from "@/i18n/messages/pt";
import { LOCALE_COOKIE, LOCALE_TAGS, SIMULATOR_CURRENCY, type Locale } from "@/i18n/locales";

export const MESSAGES: Record<Locale, Messages> = { en, de, fr, es, it, pt, nl };

export function formatPriceUsd(value: number, locale: Locale): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

interface I18nValue {
  locale: Locale;
  t: Messages;
  /** Plan prices: always US dollars (the checkout charges USD). */
  formatPrice: (value: number) => string;
  /** Simulator figures in the visitor's local currency symbol. */
  formatMoney: (value: number) => string;
  simulatorCurrency: string;
  formatDate: (isoDate: string) => string;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  initialLocale,
  onLocaleChange,
  children,
}: {
  initialLocale: Locale;
  onLocaleChange?: (locale: Locale) => void;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      try {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        document.documentElement.lang = LOCALE_TAGS[next];
      } catch {
        // Cookie or DOM unavailable: the choice still applies for this page view.
      }
      onLocaleChange?.(next);
    },
    [onLocaleChange],
  );

  const value = useMemo<I18nValue>(() => {
    const tag = LOCALE_TAGS[locale];
    const simulatorCurrency = SIMULATOR_CURRENCY[locale];
    const money = new Intl.NumberFormat(tag, {
      style: "currency",
      currency: simulatorCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const date = new Intl.DateTimeFormat(tag, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    return {
      locale,
      t: MESSAGES[locale],
      formatPrice: (v) => formatPriceUsd(v, locale),
      formatMoney: (v) => money.format(v),
      simulatorCurrency,
      formatDate: (iso) => date.format(new Date(`${iso}T12:00:00Z`)),
      setLocale,
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
