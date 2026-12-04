import { ArrowRight, Check, Info, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CAMPAIGN_CONFIG,
  getUpgradePriceDifferenceUsd,
  isPlanPriceConfigured,
  type PlanConfig,
} from "@/config/campaign";
import { useI18n } from "@/i18n";
import type { ConsentState } from "@/lib/tracking";

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAcceptUpgrade: () => void;
  onDeclineAndContinueBasic: () => void;
}

export function BasicUpgradeModal({
  open,
  onOpenChange,
  onAcceptUpgrade,
  onDeclineAndContinueBasic,
}: UpgradeModalProps) {
  const { t, formatPrice } = useI18n();
  const u = t.upgrade;
  const upgrade = CAMPAIGN_CONFIG.plans.basicUpgrade;
  const basic = CAMPAIGN_CONFIG.plans.basic;

  const diffUsd = getUpgradePriceDifferenceUsd(basic.priceUsd, upgrade.priceUsd);
  const total = isPlanPriceConfigured(upgrade.priceUsd) ? formatPrice(upgrade.priceUsd) : "";
  const diff = diffUsd !== null ? formatPrice(diffUsd) : "";
  const basicPrice = isPlanPriceConfigured(basic.priceUsd) ? formatPrice(basic.priceUsd) : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto border-gold/40 bg-cream p-6 text-pine sm:rounded-2xl sm:p-8">
        <DialogHeader className="text-left">
          <p className="text-xs font-semibold tracking-[0.16em] text-crimson uppercase">
            {u.eyebrow}
          </p>
          <DialogTitle className="mt-1 font-display text-2xl leading-snug font-semibold text-pine sm:text-3xl">
            {u.title}
          </DialogTitle>
          <DialogDescription className="pt-2 text-sm leading-relaxed text-pine/80">
            {u.body(diff, total, upgrade.guaranteeDays)}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl border border-pine/15 bg-cream-warm p-4">
          <div className="flex items-baseline justify-between gap-3 border-b border-pine/10 pb-3">
            <span className="font-display text-lg font-semibold text-pine">{u.boxTitle}</span>
            <span className="font-display text-xl font-semibold text-crimson sm:text-2xl">
              {u.boxPrice(diff, total)}
            </span>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-pine/85">
            {u.features.map((feat) => (
              <li key={feat} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-crimson" aria-hidden="true" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <Button
            type="button"
            variant="crimson"
            size="xl"
            onClick={onAcceptUpgrade}
            className="h-auto w-full py-3 whitespace-normal"
          >
            {u.accept(diff, total)}
            <ArrowRight className="size-4" />
          </Button>
          <Button
            type="button"
            variant="pineOutline"
            size="lg"
            onClick={onDeclineAndContinueBasic}
            className="h-auto w-full rounded-full py-2.5 whitespace-normal"
          >
            {u.decline(basicPrice)}
          </Button>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-pine/65">
          <ShieldCheck className="size-3.5 text-pine" aria-hidden="true" />
          {u.reassurance(upgrade.guaranteeDays, basic.guaranteeDays)}
        </p>
      </DialogContent>
    </Dialog>
  );
}

interface CheckoutNoticeModalProps {
  plan: PlanConfig | null;
  onClose: () => void;
}

/** Shown only if a plan's checkout URL is missing; never simulates a payment. */
export function CheckoutPlaceholderModal({ plan, onClose }: CheckoutNoticeModalProps) {
  const { t } = useI18n();
  return (
    <Dialog
      open={plan !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md border-gold/40 bg-cream p-6 text-pine sm:rounded-2xl">
        {plan && (
          <>
            <DialogHeader className="text-left">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-crimson uppercase">
                <Info className="size-4" aria-hidden="true" />
                <span>{t.checkoutNotice.eyebrow}</span>
              </div>
              <DialogTitle className="mt-1 font-display text-2xl font-semibold text-pine">
                {plan.key === "basic" ? t.plans.basicName : t.plans.proName}
              </DialogTitle>
              <DialogDescription className="pt-2 text-sm leading-relaxed text-pine/80">
                {t.checkoutNotice.body}
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end pt-1">
              <Button type="button" variant="crimson" onClick={onClose} className="rounded-full">
                {t.checkoutNotice.close}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface ConsentBannerProps {
  consent: ConsentState;
  onAccept: () => void;
  onDecline: () => void;
}

export function AnalyticsConsentBanner({ consent, onAccept, onDecline }: ConsentBannerProps) {
  const { t } = useI18n();
  if (consent !== "unknown") return null;

  return (
    <aside
      aria-label={t.consent.ariaLabel}
      data-track-ignore
      className="fixed right-3 bottom-3 left-3 z-40 mx-auto max-w-2xl rounded-2xl border border-gold/35 bg-pine/95 p-4 text-cream shadow-2xl backdrop-blur-md sm:right-6 sm:bottom-6 sm:left-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-cream/85">{t.consent.text}</p>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="creamOutline"
            size="sm"
            onClick={onDecline}
            data-consent="decline"
            className="rounded-full"
          >
            {t.consent.decline}
          </Button>
          <Button
            type="button"
            variant="gold"
            size="sm"
            onClick={onAccept}
            data-consent="accept"
            className="rounded-full"
          >
            {t.consent.accept}
          </Button>
        </div>
      </div>
    </aside>
  );
}

interface StickyMobileCtaProps {
  visible: boolean;
  onClick: () => void;
}

export function StickyMobileCta({ visible, onClick }: StickyMobileCtaProps) {
  const { t, formatPrice } = useI18n();
  if (!visible) return null;
  const basicPriceUsd = CAMPAIGN_CONFIG.plans.basic.priceUsd;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gold/30 bg-pine/95 px-4 py-3 backdrop-blur-md md:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-gold">{t.sticky.title}</p>
          {isPlanPriceConfigured(basicPriceUsd) && (
            <p className="text-[11px] text-cream/80">
              {t.sticky.priceFrom(formatPrice(basicPriceUsd))}
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="crimson"
          size="sm"
          onClick={onClick}
          className="shrink-0 rounded-full px-4"
        >
          {t.sticky.cta}
        </Button>
      </div>
    </div>
  );
}
