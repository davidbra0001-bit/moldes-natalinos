export const LOCALES = ["en", "de", "fr", "es", "it", "pt", "nl"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "fmn_locale";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
  pt: "Português",
  nl: "Nederlands",
};

/** BCP 47 tags used for <html lang>, number and date formatting. */
export const LOCALE_TAGS: Record<Locale, string> = {
  en: "en-US",
  de: "de-DE",
  fr: "fr-FR",
  es: "es-ES",
  it: "it-IT",
  pt: "pt-PT",
  nl: "nl-NL",
};

/** Currency used only to display the profit simulator figures (prices are always charged in USD). */
export const SIMULATOR_CURRENCY: Record<Locale, string> = {
  en: "USD",
  de: "EUR",
  fr: "EUR",
  es: "EUR",
  it: "EUR",
  pt: "EUR",
  nl: "EUR",
};

/**
 * Country (ISO 3166-1 alpha-2, as sent by Vercel's x-vercel-ip-country) → languages.
 * The first entry is the default; for multilingual countries the browser's
 * Accept-Language picks among the listed ones. Unlisted countries fall back to
 * Accept-Language and then English.
 */
export const COUNTRY_LOCALES: Record<string, readonly Locale[]> = {
  // German-speaking
  DE: ["de"],
  AT: ["de"],
  LI: ["de"],
  CH: ["de", "fr", "it"],
  // French-speaking
  FR: ["fr"],
  MC: ["fr"],
  LU: ["fr", "de"],
  BE: ["nl", "fr"],
  // Spanish
  ES: ["es"],
  AD: ["es"],
  MX: ["es"],
  AR: ["es"],
  CO: ["es"],
  CL: ["es"],
  PE: ["es"],
  // Italian
  IT: ["it"],
  SM: ["it"],
  VA: ["it"],
  // Portuguese
  PT: ["pt"],
  BR: ["pt"],
  // Dutch
  NL: ["nl"],
  // English
  GB: ["en"],
  IE: ["en"],
  MT: ["en"],
  US: ["en"],
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Parses an Accept-Language header into supported locales, best first. */
export function parseAcceptLanguage(header: string | undefined | null): Locale[] {
  if (!header) return [];
  return header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      const quality = q ? Number(q.trim().slice(2)) : 1;
      return {
        lang: tag.toLowerCase().split("-")[0] ?? "",
        quality: Number.isFinite(quality) ? quality : 0,
        index,
      };
    })
    .filter((entry) => entry.quality > 0 && isLocale(entry.lang))
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map((entry) => entry.lang as Locale)
    .filter((lang, i, all) => all.indexOf(lang) === i);
}

export interface LocaleSignals {
  /** Explicit ?lang= choice. */
  override?: string | null | undefined;
  /** Previously chosen language (cookie). */
  cookie?: string | null | undefined;
  /** Visitor country from the IP (e.g. "DE"). */
  country?: string | null | undefined;
  acceptLanguage?: string | null | undefined;
}

/** Resolves the page language: explicit choice → saved choice → IP country → browser → English. */
export function resolveLocale(signals: LocaleSignals): Locale {
  if (isLocale(signals.override)) return signals.override;
  if (isLocale(signals.cookie)) return signals.cookie;

  const browser = parseAcceptLanguage(signals.acceptLanguage);
  const countryLocales = signals.country
    ? COUNTRY_LOCALES[signals.country.toUpperCase()]
    : undefined;
  if (countryLocales && countryLocales.length > 0) {
    const preferred = browser.find((lang) => countryLocales.includes(lang));
    return preferred ?? countryLocales[0] ?? DEFAULT_LOCALE;
  }
  return browser[0] ?? DEFAULT_LOCALE;
}
