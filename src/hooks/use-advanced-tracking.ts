import { useEffect, useRef } from "react";

import { CAMPAIGN_CONFIG, isPlanPriceConfigured } from "@/config/campaign";
import {
  setTrackingContext,
  trackMetaPixelCustomEvent,
  trackMetaPixelEvent,
  type ConsentState,
  type UtmParams,
} from "@/lib/tracking";

export const SCROLL_DEPTH_THRESHOLDS = [25, 50, 75, 90] as const;
export const TIME_ON_PAGE_THRESHOLDS_SECONDS = [30, 60, 120, 300] as const;
export const TRACKED_SECTION_IDS = [
  "top",
  "benefits",
  "before-after",
  "steps",
  "story",
  "catalog",
  "calculator",
  "bonuses",
  "inspiration",
  "reviews",
  "comparison",
  "plans",
  "guarantee",
  "faq",
] as const;

const MAX_EVENTS_PER_PAGE_LOAD = 150;
const IGNORED_BUTTON_TEXT = /accept|decline|cookie|consent/i;

/** Returns the scroll-depth thresholds crossed by `percent` that are not in `already`. */
export function getNewScrollThresholds(percent: number, already: ReadonlySet<number>): number[] {
  return SCROLL_DEPTH_THRESHOLDS.filter((t) => percent >= t && !already.has(t));
}

export function getScrollPercent(doc: Document, win: Window): number {
  const scrollable = doc.documentElement.scrollHeight - win.innerHeight;
  if (scrollable <= 0) return 100;
  return Math.min(100, Math.round((win.scrollY / scrollable) * 100));
}

function cleanText(value: string | null | undefined, max = 80): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * Advanced, consent-aware Meta Pixel tracking: content view, scroll depth, time on page,
 * section visibility, CTA / FAQ / simulator interactions, exit intent and an engagement summary.
 * Nothing is sent until the visitor grants consent (see trackMetaPixelEvent).
 */
export function useAdvancedTracking(consent: ConsentState, utms: UtmParams): void {
  const consentRef = useRef(consent);
  const firedRef = useRef<Set<string>>(new Set());
  const sentCountRef = useRef(0);
  const maxScrollRef = useRef(0);
  const secondsRef = useRef(0);

  consentRef.current = consent;

  useEffect(() => {
    setTrackingContext(utms);
  }, [utms]);

  useEffect(() => {
    if (consent !== "granted") return;

    const sendOnce = (key: string, name: string, payload: Record<string, unknown> = {}) => {
      if (consentRef.current !== "granted") return;
      if (firedRef.current.has(key)) return;
      if (sentCountRef.current >= MAX_EVENTS_PER_PAGE_LOAD) return;
      if (trackMetaPixelCustomEvent("granted", name, payload)) {
        firedRef.current.add(key);
        sentCountRef.current += 1;
      }
    };
    const send = (name: string, payload: Record<string, unknown> = {}) => {
      if (consentRef.current !== "granted") return;
      if (sentCountRef.current >= MAX_EVENTS_PER_PAGE_LOAD) return;
      if (trackMetaPixelCustomEvent("granted", name, payload)) sentCountRef.current += 1;
    };

    // Landing page content view (once per page load).
    if (!firedRef.current.has("ViewContent")) {
      const { basic, pro } = CAMPAIGN_CONFIG.plans;
      const payload: Record<string, unknown> = {
        content_name: CAMPAIGN_CONFIG.brandName,
        content_type: "product_group",
        content_ids: [basic.key, pro.key],
        currency: CAMPAIGN_CONFIG.currency,
      };
      if (isPlanPriceConfigured(basic.priceUsd)) payload["value"] = basic.priceUsd;
      if (trackMetaPixelEvent("granted", "ViewContent", payload)) {
        firedRef.current.add("ViewContent");
        sentCountRef.current += 1;
      }
    }

    // Scroll depth.
    const onScroll = () => {
      const percent = getScrollPercent(document, window);
      maxScrollRef.current = Math.max(maxScrollRef.current, percent);
      const reached = new Set(
        SCROLL_DEPTH_THRESHOLDS.filter((t) => firedRef.current.has(`scroll:${t}`)),
      );
      for (const t of getNewScrollThresholds(percent, reached)) {
        sendOnce(`scroll:${t}`, "ScrollDepth", { percent: t });
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Engaged time on page (only while the tab is visible).
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      secondsRef.current += 1;
      for (const t of TIME_ON_PAGE_THRESHOLDS_SECONDS) {
        if (secondsRef.current >= t) sendOnce(`time:${t}`, "TimeOnPage", { seconds: t });
      }
    }, 1000);

    // Section visibility.
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const id = (entry.target as HTMLElement).id;
            sendOnce(`section:${id}`, "SectionView", { section_id: id });
          }
        },
        { threshold: 0.35 },
      );
      for (const id of TRACKED_SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    }

    // Delegated clicks: CTAs, FAQ, simulator, catalog.
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const el = target?.closest("a, button");
      if (!el || el.closest("[data-track-ignore]")) return;
      const text = cleanText(el.textContent);
      if (IGNORED_BUTTON_TEXT.test(text)) return;
      if (el.closest('[role="dialog"], [role="alertdialog"]')) return;
      const section = el.closest("section[id]")?.id ?? "unknown";

      if (section === "faq" && el.getAttribute("aria-expanded") === "false") {
        send("FAQOpen", { question: text });
        return;
      }
      if (section === "calculator") {
        sendOnce("simulator", "SimulatorInteraction", { control: text || "control" });
        return;
      }
      if (section === "plans") return; // Plan buttons emit AddToCart / InitiateCheckout.
      if (section === "catalog") {
        send("CatalogInteraction", { label: text });
        return;
      }
      const href = el.getAttribute("href") ?? "";
      send("CTAClick", { cta_text: text, section_id: section, target: href || "button" });
    };
    document.addEventListener("click", onClick, true);

    const onInput = (event: Event) => {
      const target = event.target as Element | null;
      if (!target?.closest("#calculator")) return;
      const field = (target as HTMLInputElement).name || (target as HTMLInputElement).id || "field";
      sendOnce("simulator", "SimulatorInteraction", { control: field });
    };
    document.addEventListener("input", onInput, true);

    // Exit intent (desktop pointer leaving through the top edge).
    const onMouseOut = (event: MouseEvent) => {
      if (event.relatedTarget === null && event.clientY <= 0) {
        sendOnce("exit-intent", "ExitIntent", { max_scroll_percent: maxScrollRef.current });
      }
    };
    document.addEventListener("mouseout", onMouseOut);

    // Engagement summary when the visitor leaves.
    const onPageHide = () => {
      sendOnce("engagement-summary", "EngagementSummary", {
        max_scroll_percent: maxScrollRef.current,
        engaged_seconds: secondsRef.current,
      });
    };
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearInterval(timer);
      observer?.disconnect();
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("mouseout", onMouseOut);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [consent]);
}
