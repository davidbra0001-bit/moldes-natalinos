import { describe, expect, it } from "vitest";

import { MESSAGES } from "@/i18n";
import { LOCALES, parseAcceptLanguage, resolveLocale } from "@/i18n/locales";
import { en } from "@/i18n/messages/en";

describe("locale resolution", () => {
  it("maps the visitor's IP country to its language", () => {
    expect(resolveLocale({ country: "DE" })).toBe("de");
    expect(resolveLocale({ country: "AT" })).toBe("de");
    expect(resolveLocale({ country: "FR" })).toBe("fr");
    expect(resolveLocale({ country: "ES" })).toBe("es");
    expect(resolveLocale({ country: "IT" })).toBe("it");
    expect(resolveLocale({ country: "PT" })).toBe("pt");
    expect(resolveLocale({ country: "NL" })).toBe("nl");
    expect(resolveLocale({ country: "IE" })).toBe("en");
  });

  it("uses the browser language to choose inside multilingual countries", () => {
    expect(resolveLocale({ country: "CH", acceptLanguage: "fr-CH,fr;q=0.9" })).toBe("fr");
    expect(resolveLocale({ country: "CH", acceptLanguage: "it-CH" })).toBe("it");
    expect(resolveLocale({ country: "CH" })).toBe("de");
    expect(resolveLocale({ country: "BE", acceptLanguage: "fr-BE,en;q=0.5" })).toBe("fr");
    expect(resolveLocale({ country: "BE", acceptLanguage: "en-US" })).toBe("nl");
  });

  it("lets ?lang= win over the cookie, and the cookie win over the IP", () => {
    expect(resolveLocale({ override: "it", cookie: "fr", country: "DE" })).toBe("it");
    expect(resolveLocale({ cookie: "fr", country: "DE" })).toBe("fr");
    expect(resolveLocale({ override: "xx", cookie: "zz", country: "DE" })).toBe("de");
  });

  it("falls back to the browser language, then English, for unmapped countries", () => {
    expect(resolveLocale({ country: "PL", acceptLanguage: "pl,de;q=0.8" })).toBe("de");
    expect(resolveLocale({ country: "PL", acceptLanguage: "pl" })).toBe("en");
    expect(resolveLocale({})).toBe("en");
  });

  it("parses Accept-Language by quality", () => {
    expect(parseAcceptLanguage("en;q=0.3, nl-NL, de;q=0.8")).toEqual(["nl", "de", "en"]);
    expect(parseAcceptLanguage("pl, xx;q=0.9")).toEqual([]);
  });
});

type Shape = string | { [key: string]: Shape } | Shape[];

function shapeOf(value: unknown): Shape {
  if (typeof value === "string") return "string";
  if (typeof value === "function") return `function/${value.length}`;
  if (Array.isArray(value)) return value.map(shapeOf);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shapeOf((value as Record<string, unknown>)[key])]),
    );
  }
  return typeof value;
}

describe("translations", () => {
  it.each(LOCALES)(
    "%s has exactly the same keys, list lengths and functions as English",
    (locale) => {
      expect(shapeOf(MESSAGES[locale])).toEqual(shapeOf(en));
    },
  );

  it.each(LOCALES)("%s functions return non-empty text", (locale) => {
    const t = MESSAGES[locale];
    expect(t.plans.getPro("$19.90")).toContain("$19.90");
    expect(t.plans.chooseBasic("$12.90")).toContain("$12.90");
    expect(t.finalCta.daysAway(21)).toContain("21");
    expect(t.upgrade.accept("$7.00", "$19.90").length).toBeGreaterThan(5);
  });
});
