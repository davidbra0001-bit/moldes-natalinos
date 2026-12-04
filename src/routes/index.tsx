import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { HeroAndStorySections } from "@/components/HeroAndStorySections";
import { CatalogAndEmotionSections } from "@/components/CatalogAndEmotionSections";
import { SimulatorAndBonusesSections } from "@/components/SimulatorAndBonusesSections";
import { PricingAndTrustSections } from "@/components/PricingAndTrustSections";
import {
  AnalyticsConsentBanner,
  BasicUpgradeModal,
  CheckoutPlaceholderModal,
  StickyMobileCta,
} from "@/components/OfferModals";
import {
  CAMPAIGN_CONFIG,
  isCheckoutConfigured,
  isPlanPriceConfigured,
  type PlanConfig,
} from "@/config/campaign";
import { detectLocale } from "@/i18n/detect";
import { I18nProvider, MESSAGES } from "@/i18n";
import { DEFAULT_LOCALE, LOCALES, LOCALE_TAGS, type Locale } from "@/i18n/locales";
import { useAdvancedTracking } from "@/hooks/use-advanced-tracking";
import { sendMetaServerEvent } from "@/lib/meta-capi";
import {
  buildCheckoutUrlWithUtms,
  captureAndPersistUtmParams,
  initMetaPixelWithConsent,
  readStoredConsent,
  registerServerEventSender,
  revokeMetaPixelConsent,
  saveConsent,
  setAudienceContext,
  createEventId,
  trackMetaPixelCustomEvent,
  trackMetaPixelEvent,
  type ConsentState,
  type UtmParams,
} from "@/lib/tracking";

const SITE_URL = "https://christmas-templates.vercel.app/";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { lang?: string } =>
    typeof search["lang"] === "string" ? { lang: search["lang"] } : {},
  loaderDeps: ({ search }) => ({ lang: search.lang }),
  loader: ({ deps }) => detectLocale({ data: { lang: deps.lang } }),
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? DEFAULT_LOCALE;
    const meta = MESSAGES[locale].meta;
    return {
      meta: [
        { title: meta.title },
        { name: "description", content: meta.description },
        { property: "og:title", content: meta.ogTitle },
        { property: "og:description", content: meta.ogDescription },
        { property: "og:locale", content: LOCALE_TAGS[locale].replace("-", "_") },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        ...LOCALES.map((l) => ({
          rel: "alternate",
          hrefLang: l,
          href: `${SITE_URL}?lang=${l}`,
        })),
        { rel: "alternate", hrefLang: "x-default", href: SITE_URL },
      ],
    };
  },
  component: LocalizedLanding,
});

function LocalizedLanding() {
  const { locale, country } = Route.useLoaderData();
  const handleLocaleChange = useCallback((next: Locale) => {
    setAudienceContext({ content_language: next });
  }, []);

  useEffect(() => {
    setAudienceContext({
      content_language: locale,
      ...(country ? { visitor_country: country } : {}),
    });
    // Run once per page load; later switches go through handleLocaleChange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <I18nProvider key={locale} initialLocale={locale} onLocaleChange={handleLocaleChange}>
      <ChristmasTreatWorkshopLanding />
    </I18nProvider>
  );
}

function ChristmasTreatWorkshopLanding() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [pendingPlaceholderPlan, setPendingPlaceholderPlan] = useState<PlanConfig | null>(null);
  const [utms, setUtms] = useState<UtmParams>({});
  const [consent, setConsent] = useState<ConsentState>("denied");
  const [showStickyMobile, setShowStickyMobile] = useState(false);

  useEffect(() => {
    registerServerEventSender((request) => sendMetaServerEvent({ data: request }));
    return () => registerServerEventSender(undefined);
  }, []);

  useEffect(() => {
    setUtms(captureAndPersistUtmParams());
    const storedConsent = readStoredConsent();
    setConsent(storedConsent);
    if (storedConsent === "granted") {
      initMetaPixelWithConsent("granted");
    }
  }, []);

  useAdvancedTracking(consent, utms);

  useEffect(() => {
    const onScroll = () => {
      const plansEl = document.getElementById("plans");
      const passedHero = window.scrollY > 520;
      const nearPlans = plansEl
        ? plansEl.getBoundingClientRect().top < window.innerHeight * 0.85 &&
          plansEl.getBoundingClientRect().bottom > 120
        : false;
      setShowStickyMobile(passedHero && !nearPlans);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia(root);

    mm.add(
      {
        isDesktop: "(min-width: 768px)",
        reduceMotion: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        if (context.conditions?.["reduceMotion"]) return;

        const isDesktop = Boolean(context.conditions?.["isDesktop"]);

        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, {
            y: isDesktop ? 26 : 16,
            opacity: 0,
            duration: isDesktop ? 0.72 : 0.52,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-stagger-group]").forEach((group) => {
          const items = group.querySelectorAll<HTMLElement>("[data-stagger-item]");
          if (items.length === 0) return;
          gsap.from(items, {
            y: isDesktop ? 22 : 14,
            opacity: 0,
            duration: isDesktop ? 0.62 : 0.48,
            stagger: isDesktop ? 0.1 : 0.06,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 86%",
              once: true,
            },
          });
        });

        if (isDesktop) {
          gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
            gsap.to(el, {
              yPercent: -6,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });
          });
        }
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  const scrollToPlans = useCallback(() => {
    const target = document.getElementById("plans");
    if (!target) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }, []);

  const proceedToCheckout = useCallback(
    (plan: PlanConfig) => {
      const payload: Record<string, unknown> = {
        content_name: plan.name,
        content_type: "product",
        content_ids: [plan.key],
        contents: [{ id: plan.key, quantity: 1 }],
        num_items: 1,
        currency: CAMPAIGN_CONFIG.currency,
      };
      if (isPlanPriceConfigured(plan.priceUsd)) {
        payload["value"] = plan.priceUsd;
      }
      trackMetaPixelEvent(consent, "AddToCart", payload);
      trackMetaPixelEvent(consent, "InitiateCheckout", payload, createEventId());

      if (!isCheckoutConfigured(plan.checkoutUrl)) {
        setPendingPlaceholderPlan(plan);
        return;
      }

      const finalUrl = buildCheckoutUrlWithUtms(plan.checkoutUrl, utms);
      window.open(finalUrl, "_blank", "noopener,noreferrer");
    },
    [consent, utms],
  );

  const handleSelectBasic = useCallback(() => {
    const upgrade = CAMPAIGN_CONFIG.plans.basicUpgrade;
    const payload: Record<string, unknown> = {
      content_name: "Basic to PRO Upgrade Modal",
      content_type: "product",
      content_ids: [upgrade.key],
      currency: CAMPAIGN_CONFIG.currency,
    };
    if (isPlanPriceConfigured(upgrade.priceUsd)) {
      payload["value"] = upgrade.priceUsd;
    }
    trackMetaPixelEvent(consent, "ViewContent", payload);
    trackMetaPixelCustomEvent(consent, "BasicPlanSelected", { plan: "basic" });
    setUpgradeModalOpen(true);
  }, [consent]);

  const handleSelectPro = useCallback(() => {
    proceedToCheckout(CAMPAIGN_CONFIG.plans.pro);
  }, [proceedToCheckout]);

  const handleAcceptUpgrade = useCallback(() => {
    trackMetaPixelCustomEvent(consent, "UpgradeAccepted", { plan: "pro" });
    setUpgradeModalOpen(false);
    proceedToCheckout(CAMPAIGN_CONFIG.plans.basicUpgrade);
  }, [consent, proceedToCheckout]);

  const handleDeclineUpgrade = useCallback(() => {
    trackMetaPixelCustomEvent(consent, "UpgradeDeclined", { plan: "basic" });
    setUpgradeModalOpen(false);
    proceedToCheckout(CAMPAIGN_CONFIG.plans.basic);
  }, [consent, proceedToCheckout]);

  const handleAcceptConsent = useCallback(() => {
    saveConsent("granted");
    setConsent("granted");
    initMetaPixelWithConsent("granted");
  }, []);

  const handleDeclineConsent = useCallback(() => {
    saveConsent("denied");
    revokeMetaPixelConsent();
    setConsent("denied");
  }, []);

  const handleResetConsent = useCallback(() => {
    setConsent("unknown");
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-cream text-pine">
      <main>
        <HeroAndStorySections onJumpToPlans={scrollToPlans} />
        <CatalogAndEmotionSections />
        <SimulatorAndBonusesSections />
        <PricingAndTrustSections
          onSelectBasic={handleSelectBasic}
          onSelectPro={handleSelectPro}
          onJumpToPlans={scrollToPlans}
          consent={consent}
          onResetConsent={handleResetConsent}
        />
      </main>

      <BasicUpgradeModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
        onAcceptUpgrade={handleAcceptUpgrade}
        onDeclineAndContinueBasic={handleDeclineUpgrade}
      />

      <CheckoutPlaceholderModal
        plan={pendingPlaceholderPlan}
        onClose={() => setPendingPlaceholderPlan(null)}
      />

      <AnalyticsConsentBanner
        consent={consent}
        onAccept={handleAcceptConsent}
        onDecline={handleDeclineConsent}
      />

      <StickyMobileCta
        visible={showStickyMobile && consent !== "unknown"}
        onClick={scrollToPlans}
      />
    </div>
  );
}
