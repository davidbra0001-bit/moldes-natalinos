import { ArrowRight, Check, Minus, ShieldCheck, Calendar, Cookie, Star, Crown } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import inspirationOne from "@/assets/inspiration-cone-selfie-1.webp";
import inspirationTwo from "@/assets/inspiration-cone-selfie-2.webp";
import {
  CAMPAIGN_CONFIG,
  getDaysUntilChristmas,
  hasUnsetCommercialConfig,
  isPlanPriceConfigured,
} from "@/config/campaign";
import { COMPARISON_BASIC_INCLUDED } from "@/config/content";
import { TwinklingLightsOverlay } from "@/components/SnowfallOverlay";
import { useI18n } from "@/i18n";
import type { ConsentState } from "@/lib/tracking";

interface PricingAndTrustProps {
  onSelectBasic: () => void;
  onSelectPro: () => void;
  onJumpToPlans: () => void;
  consent: ConsentState;
  onResetConsent: () => void;
}

export function PricingAndTrustSections({
  onSelectBasic,
  onSelectPro,
  onJumpToPlans,
  consent,
  onResetConsent,
}: PricingAndTrustProps) {
  const { t, formatPrice, formatDate } = useI18n();
  const { basic, pro } = CAMPAIGN_CONFIG.plans;
  const verifiedTestimonials = CAMPAIGN_CONFIG.testimonials;
  const hasSampleReviews = verifiedTestimonials.some((t) => t.isSample);
  const proExtraUsd =
    isPlanPriceConfigured(basic.priceUsd) && isPlanPriceConfigured(pro.priceUsd)
      ? Math.round((pro.priceUsd - basic.priceUsd) * 100) / 100
      : null;
  const daysUntilChristmas = getDaysUntilChristmas();
  const showPrelaunchNotice = hasUnsetCommercialConfig();

  const basicPriceLabel = isPlanPriceConfigured(basic.priceUsd) ? formatPrice(basic.priceUsd) : "";
  const proPriceLabel = isPlanPriceConfigured(pro.priceUsd) ? formatPrice(pro.priceUsd) : "";

  return (
    <>
      <section id="inspiration" className="bg-cream py-16 sm:py-24">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-medium tracking-[0.18em] text-crimson uppercase">
              {t.inspiration.eyebrow}
            </p>
            <h2 className="mt-3 font-display text-4xl leading-tight font-medium text-pine sm:text-5xl">
              {t.inspiration.title}
            </h2>
            <p className="mt-3 text-base text-pine/75">{t.inspiration.subtitle}</p>
          </div>
          <div data-stagger-group className="mt-10 grid gap-6 sm:grid-cols-2">
            {[
              { src: inspirationOne, alt: t.inspiration.alts[0] },
              { src: inspirationTwo, alt: t.inspiration.alts[1] },
            ].map((img) => (
              <figure
                key={img.src}
                data-stagger-item
                className="overflow-hidden rounded-[2rem] border-4 border-gold/60 bg-card editorial-shadow"
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  loading="lazy"
                  width={1254}
                  height={1254}
                  className="aspect-square w-full object-cover"
                />
              </figure>
            ))}
          </div>
        </div>
      </section>

      {verifiedTestimonials.length > 0 && (
        <section id="reviews" className="relative overflow-hidden bg-cream-warm py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div data-reveal className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-medium tracking-[0.18em] text-crimson uppercase">
                {t.reviews.eyebrow}
              </p>
              <h2 className="mt-3 font-display text-4xl leading-tight font-medium text-pine sm:text-5xl">
                {t.reviews.title}
              </h2>
              <p className="mt-3 text-base text-pine/75">{t.reviews.subtitle}</p>
              {hasSampleReviews && (
                <p
                  role="note"
                  className="mx-auto mt-5 inline-block rounded-full border border-crimson/30 bg-crimson/5 px-4 py-1.5 text-xs text-crimson"
                >
                  {t.reviews.sampleNotice}
                </p>
              )}
            </div>
            <div data-stagger-group className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {verifiedTestimonials.map((item) => (
                <figure
                  key={item.id}
                  data-stagger-item
                  className="relative flex flex-col justify-between rounded-3xl border border-pine/10 bg-card p-6 editorial-shadow sm:p-7"
                >
                  {item.isSample && (
                    <span className="absolute -top-3 right-5 rounded-full bg-pine px-3 py-1 text-[10px] tracking-wider text-gold uppercase">
                      {t.reviews.sampleBadge}
                    </span>
                  )}
                  <div>
                    <div
                      className="flex gap-0.5 text-gold-deep"
                      role="img"
                      aria-label={t.reviews.stars(item.rating)}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          aria-hidden="true"
                          className={`size-4 ${n <= item.rating ? "fill-gold text-gold-deep" : "text-pine/20"}`}
                        />
                      ))}
                    </div>
                    <blockquote className="mt-4 text-[15px] leading-relaxed text-pine/90">
                      “{item.quote}”
                    </blockquote>
                  </div>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-pine/10 pt-4">
                    {item.photoUrl ? (
                      <img
                        src={item.photoUrl}
                        alt={t.reviews.photoOf(item.author)}
                        loading="lazy"
                        className="size-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-pine text-sm text-gold"
                      >
                        {item.author.charAt(0)}
                      </span>
                    )}
                    <span className="min-w-0 text-xs text-pine/70">
                      <span className="block text-sm font-medium text-pine">{item.author}</span>
                      {item.location} •{" "}
                      {item.plan === "pro" ? t.reviews.planPro : t.reviews.planBasic}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="comparison" className="bg-cream py-16 editorial-paper sm:py-24">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div data-reveal className="max-w-2xl">
            <h2 className="font-display text-3xl leading-tight font-semibold text-pine sm:text-4xl">
              {t.comparison.title}
            </h2>
            <p className="mt-3 text-base text-pine/75">{t.comparison.subtitle}</p>
          </div>

          <div
            data-reveal
            className="mt-10 overflow-hidden rounded-2xl border border-pine/15 bg-card editorial-shadow"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_84px_84px] items-center border-b border-pine/15 bg-pine px-4 py-3.5 text-xs font-semibold tracking-wider text-cream uppercase sm:grid-cols-[minmax(0,1fr)_120px_120px] sm:px-6">
              <span>{t.comparison.headerFeature}</span>
              <span className="text-center">{t.comparison.headerBasic}</span>
              <span className="text-center text-gold">{t.comparison.headerPro}</span>
            </div>
            <div className="divide-y divide-pine/10">
              {t.comparison.rows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[minmax(0,1fr)_84px_84px] items-center gap-2 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_120px_120px] sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-pine">{row.label}</p>
                    <p className="mt-0.5 text-xs text-pine/70">{row.detail}</p>
                  </div>
                  <div className="flex justify-center">
                    {COMPARISON_BASIC_INCLUDED[idx] ? (
                      <Check className="size-5 text-pine" aria-label={t.comparison.includedBasic} />
                    ) : (
                      <Minus
                        className="size-4 text-pine/30"
                        aria-label={t.comparison.notIncludedBasic}
                      />
                    )}
                  </div>
                  <div className="flex justify-center">
                    <Check className="size-5 text-crimson" aria-label={t.comparison.includedPro} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        id="plans"
        className="relative overflow-hidden bg-pine py-20 text-cream gold-aura sm:py-28"
      >
        <TwinklingLightsOverlay />
        <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl leading-tight font-semibold text-cream sm:text-5xl">
              {t.plans.title}
            </h2>
            <p className="mt-3 text-base text-cream/80">{t.plans.subtitle}</p>
          </div>

          <div
            data-stagger-group
            className="mt-14 grid items-center gap-6 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8"
          >
            <article
              data-stagger-item
              className="flex flex-col justify-between rounded-3xl border border-gold/20 bg-pine-surface/80 p-6 opacity-90 sm:p-7"
            >
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-gold uppercase">
                  {t.plans.basicEyebrow}
                </p>
                <h3 className="mt-2 font-display text-3xl font-semibold text-cream">
                  {t.plans.basicName}
                </h3>
                <div className="mt-5 flex flex-wrap items-baseline gap-2">
                  <span
                    className={
                      isPlanPriceConfigured(basic.priceUsd)
                        ? "font-display text-4xl font-medium text-cream"
                        : "font-display text-2xl font-semibold text-gold"
                    }
                  >
                    {basicPriceLabel}
                  </span>
                  <span className="text-xs text-cream/70">{t.plans.oneTime}</span>
                </div>
                <p className="mt-2 text-xs text-gold">{t.plans.basicAccess}</p>

                <ul className="mt-7 space-y-3 border-t border-gold/20 pt-6 text-sm text-cream/85">
                  {t.plans.basicFeatures.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-2">
                <Button
                  type="button"
                  variant="creamOutline"
                  size="xl"
                  onClick={onSelectBasic}
                  className="w-full"
                >
                  {t.plans.chooseBasic(basicPriceLabel)}
                </Button>
              </div>
            </article>

            <article
              data-stagger-item
              className="relative flex flex-col justify-between rounded-[2rem] border-4 border-gold bg-cream p-8 text-pine gold-halo md:scale-[1.04] sm:p-10"
            >
              <div>
                <span className="absolute -top-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-crimson px-5 py-1.5 text-xs font-medium tracking-wider whitespace-nowrap text-cream uppercase shadow-lg">
                  <Crown className="size-3.5" aria-hidden="true" />
                  {t.plans.proBadge}
                </span>
                <p className="text-xs font-medium tracking-[0.16em] text-crimson uppercase">
                  {t.plans.proEyebrow}
                </p>
                <h3 className="mt-2 font-display text-3xl font-semibold text-pine">
                  {t.plans.proName}
                </h3>
                <div className="mt-5 flex flex-wrap items-baseline gap-2">
                  <span
                    className={
                      isPlanPriceConfigured(pro.priceUsd)
                        ? "font-display text-7xl font-medium text-pine sm:text-8xl"
                        : "font-display text-2xl font-semibold text-crimson"
                    }
                  >
                    {proPriceLabel}
                  </span>
                  <span className="text-xs text-pine/65">{t.plans.oneTime}</span>
                </div>
                <p className="mt-2 text-xs font-medium text-crimson">{t.plans.proAccess}</p>
                {proExtraUsd !== null && (
                  <p className="mt-3 inline-block rounded-full bg-gold/25 px-3 py-1 text-xs text-pine">
                    {t.plans.proExtra(formatPrice(proExtraUsd))}
                  </p>
                )}

                <ul className="mt-7 space-y-3 border-t border-pine/15 pt-6 text-sm text-pine/90">
                  {t.plans.proFeatures.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-crimson" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-2">
                <Button
                  type="button"
                  variant="crimson"
                  size="xl"
                  onClick={onSelectPro}
                  className="w-full py-7 text-lg crimson-glow"
                >
                  {t.plans.getPro(proPriceLabel)}
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="guarantee" className="bg-cream-warm py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div
            data-reveal
            className="grid items-center gap-6 rounded-3xl border border-pine/15 bg-card p-7 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-10"
          >
            <div className="flex size-16 items-center justify-center rounded-2xl bg-pine text-gold">
              <ShieldCheck className="size-8" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-pine sm:text-3xl">
                {t.guarantee.title(
                  CAMPAIGN_CONFIG.guarantees.basicDays,
                  CAMPAIGN_CONFIG.guarantees.proDays,
                )}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-pine/80">{t.guarantee.body}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="bg-cream py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <div data-reveal className="text-center">
            <h2 className="font-display text-3xl leading-tight font-semibold text-pine sm:text-4xl">
              {t.faq.title}
            </h2>
            <p className="mt-2.5 text-base text-pine/75">{t.faq.subtitle}</p>
          </div>

          <Accordion type="single" collapsible className="mt-10 border-t border-pine/15">
            {t.faq.items.map((item, idx) => (
              <AccordionItem key={idx} value={`faq-${idx + 1}`} className="border-pine/15">
                <AccordionTrigger className="py-5 text-base font-semibold text-pine hover:text-crimson hover:no-underline">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-pine/80">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="relative overflow-hidden bg-pine py-20 text-cream gold-aura sm:py-28">
        <TwinklingLightsOverlay />
        <div className="relative z-10 mx-auto max-w-3xl px-5 text-center sm:px-8">
          <div data-reveal className="space-y-6">
            <p className="inline-flex items-center justify-center gap-2 text-xs font-semibold tracking-wider text-gold uppercase">
              <Calendar className="size-4" aria-hidden="true" />
              <span>
                {t.finalCta.christmasOn(formatDate(CAMPAIGN_CONFIG.campaignDate.christmasIso))}
                {daysUntilChristmas !== null && daysUntilChristmas > 0
                  ? ` • ${t.finalCta.daysAway(daysUntilChristmas)}`
                  : ""}
              </span>
            </p>
            <h2 className="font-display text-3xl leading-tight font-semibold text-cream sm:text-5xl">
              {t.finalCta.title}
            </h2>
            <p className="mx-auto max-w-xl text-base leading-relaxed text-cream/80">
              {t.finalCta.body}
            </p>
            <div className="pt-2">
              <Button type="button" variant="crimson" size="xl" onClick={onJumpToPlans}>
                {t.finalCta.cta}
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-gold/20 bg-pine py-12 text-cream/75">
        <div className="mx-auto max-w-6xl space-y-6 px-5 text-xs leading-relaxed sm:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <p className="font-display text-base font-semibold text-cream">{t.brandName}</p>
              <p>{t.footer.productNote}</p>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-gold">{t.footer.licenseTitle}</p>
              <p>{t.footer.licenseSummary}</p>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-gold">{t.footer.privacyTitle}</p>
              <button
                type="button"
                data-track-ignore
                onClick={onResetConsent}
                className="inline-flex cursor-pointer items-center gap-1.5 text-gold underline underline-offset-4 hover:text-cream"
              >
                <Cookie className="size-3.5" aria-hidden="true" />
                {t.footer.cookiePrefs(t.footer.consentStates[consent])}
              </button>
            </div>
          </div>

          {showPrelaunchNotice && (
            <div className="rounded-xl border border-gold/30 bg-pine-surface px-4 py-3 text-cream/85">
              <strong className="text-gold">{t.footer.prelaunchTitle}</strong>{" "}
              {CAMPAIGN_CONFIG.legal.commercialNotice}
            </div>
          )}
        </div>
      </footer>
    </>
  );
}
