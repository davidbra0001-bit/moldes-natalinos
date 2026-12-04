import { createServerFn } from "@tanstack/react-start";
import {
  getCookie,
  getRequestHeader,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server";

import { LOCALE_COOKIE, isLocale, resolveLocale, type Locale } from "@/i18n/locales";

export interface DetectedLocale {
  locale: Locale;
  country: string | null;
}

/**
 * Picks the page language on the server so the first HTML is already translated.
 * Country comes from Vercel's geo-IP header (Cloudflare's as a fallback).
 */
export const detectLocale = createServerFn({ method: "GET" })
  .validator((input: { lang?: string | undefined } | undefined) => ({
    lang: typeof input?.lang === "string" ? input.lang.slice(0, 5).toLowerCase() : undefined,
  }))
  .handler(({ data }): DetectedLocale => {
    const rawCountry = getRequestHeader("x-vercel-ip-country") ?? getRequestHeader("cf-ipcountry");
    const country =
      rawCountry && /^[A-Za-z]{2}$/.test(rawCountry) ? rawCountry.toUpperCase() : null;

    const locale = resolveLocale({
      override: data.lang,
      cookie: getCookie(LOCALE_COOKIE),
      country,
      acceptLanguage: getRequestHeader("accept-language"),
    });

    if (isLocale(data.lang)) {
      setCookie(LOCALE_COOKIE, data.lang, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
    // The same URL renders different languages, so shared caches must key on these inputs.
    setResponseHeader("Vary", "Accept-Language, Cookie, X-Vercel-IP-Country");

    return { locale, country };
  });
