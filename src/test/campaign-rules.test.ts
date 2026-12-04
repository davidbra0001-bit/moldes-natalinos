import { describe, expect, it } from "vitest";

import {
  CAMPAIGN_CONFIG,
  formatUsd,
  getDaysUntilChristmas,
  getPlanPriceLabel,
  getUpgradePriceDifferenceUsd,
  getUpgradeSavingsVsProUsd,
  isCheckoutConfigured,
  isPlanPriceConfigured,
  isPlaceholderValue,
} from "@/config/campaign";
import { FAQ_ITEMS } from "@/config/content";
import { getNewScrollThresholds } from "@/hooks/use-advanced-tracking";
import { validateMetaServerEventInput } from "@/lib/meta-capi";
import {
  buildCheckoutUrlWithUtms,
  calculateBreakEvenUnits,
  calculateProfitSimulation,
  buildFbc,
  readUtmParamsFromSearch,
  trackMetaPixelCustomEvent,
  trackMetaPixelEvent,
} from "@/lib/tracking";

describe("Christmas Treat Workshop commercial & USD compliance rules", () => {
  it("keeps USD currency, actual guarantee windows, and unset configurable prices without inventing USD figures", () => {
    expect(CAMPAIGN_CONFIG.currency).toBe("USD");
    expect(CAMPAIGN_CONFIG.plans.basic.priceUsd).toBe(12.9);
    expect(CAMPAIGN_CONFIG.plans.basic.guaranteeDays).toBe(7);

    expect(CAMPAIGN_CONFIG.plans.pro.priceUsd).toBe(19.9);
    expect(CAMPAIGN_CONFIG.plans.pro.guaranteeDays).toBe(30);

    expect(CAMPAIGN_CONFIG.plans.basicUpgrade.priceUsd).toBe(19.9);
    expect(CAMPAIGN_CONFIG.plans.basicUpgrade.guaranteeDays).toBe(30);

    expect(isPlanPriceConfigured(CAMPAIGN_CONFIG.plans.basic.priceUsd)).toBe(true);
    expect(getPlanPriceLabel(null)).toBe("USD price configurable");
    expect(getUpgradePriceDifferenceUsd(null, null)).toBeNull();
  });

  it("computes exact USD upgrade price difference and savings when real USD prices are provided", () => {
    expect(getUpgradePriceDifferenceUsd(9, 19)).toBe(10);
    expect(getUpgradePriceDifferenceUsd(9.99, 19.99)).toBe(10);
    expect(getUpgradeSavingsVsProUsd(27, 19)).toBe(8);
    expect(formatUsd(19.99)).toBe("$19.99");
  });

  it("preserves all 6 bonuses and 10 FAQ items", () => {
    expect(CAMPAIGN_CONFIG.bonuses).toHaveLength(6);
    expect(FAQ_ITEMS).toHaveLength(10);
  });

  it("keeps testimonials empty until real reviews exist and uses the live CenterPag checkouts", () => {
    expect(CAMPAIGN_CONFIG.testimonials).toHaveLength(0);
    const { basic, pro, basicUpgrade } = CAMPAIGN_CONFIG.plans;
    expect(basic.checkoutUrl).toBe("https://go.centerpag.com/PPU38CQI5BI");
    expect(pro.checkoutUrl).toBe("https://go.centerpag.com/PPU38CQI5BK");
    // Upgrading from Basic charges the full PRO price, so it uses the PRO checkout.
    expect(basicUpgrade.checkoutUrl).toBe(pro.checkoutUrl);
    for (const plan of [basic, pro, basicUpgrade]) {
      expect(isCheckoutConfigured(plan.checkoutUrl)).toBe(true);
    }
  });

  it("preserves and appends UTM parameters only on configured live checkout URLs", () => {
    const utms = readUtmParamsFromSearch(
      "?utm_source=pinterest&utm_medium=cpc&utm_campaign=christmas2026&fbclid=xyz789",
    );
    expect(utms.utm_source).toBe("pinterest");
    expect(utms.fbclid).toBe("xyz789");

    const configured = buildCheckoutUrlWithUtms("https://pay.example.com/pro?ref=site", utms);
    expect(configured).toContain("ref=site");
    expect(configured).toContain("utm_source=pinterest");
    expect(configured).toContain("utm_campaign=christmas2026");

    const unconfigured = buildCheckoutUrlWithUtms("CONFIGURE_CHECKOUT_URL_PRO", utms);
    expect(unconfigured).toBe("CONFIGURE_CHECKOUT_URL_PRO");
  });

  it("calculates USD profit scenarios with overhead and clamps invalid or negative inputs", () => {
    const sample = calculateProfitSimulation({
      quantity: 40,
      unitPrice: 8,
      unitCost: 2.5,
      extraBatchCost: 15,
    });
    expect(sample.grossRevenue).toBe(320);
    expect(sample.materialCost).toBe(100);
    expect(sample.totalCost).toBe(115);
    expect(sample.unitMargin).toBe(5.5);
    expect(sample.estimatedNet).toBe(205);
    expect(sample.breakEvenUnits).toBe(3);
    expect(sample.isUnitLoss).toBe(false);
    expect(sample.isNetLoss).toBe(false);

    const clamped = calculateProfitSimulation({
      quantity: -10,
      unitPrice: Number.NaN,
      unitCost: -5,
      extraBatchCost: -20,
    });
    expect(clamped.quantity).toBe(1);
    expect(clamped.unitPrice).toBe(8);
    expect(clamped.unitCost).toBe(0);
    expect(clamped.extraBatchCost).toBe(0);
    expect(calculateBreakEvenUnits(20, 0)).toBeNull();
  });

  it("calculates real calendar days remaining until the configured Christmas date", () => {
    const days = getDaysUntilChristmas(new Date("2026-12-20T12:00:00"));
    expect(days).toBe(5);
  });
});

describe("advanced Meta Pixel tracking", () => {
  it("uses the configured Pixel ID", () => {
    expect(CAMPAIGN_CONFIG.analytics.metaPixelId).toBe("2750641055353805");
    expect(isPlaceholderValue(CAMPAIGN_CONFIG.analytics.metaPixelId)).toBe(false);
  });

  it("never sends events without consent", () => {
    expect(trackMetaPixelEvent("denied", "ViewContent", {})).toBe(false);
    expect(trackMetaPixelEvent("unknown", "InitiateCheckout", {})).toBe(false);
    expect(trackMetaPixelCustomEvent("denied", "ScrollDepth", { percent: 25 })).toBe(false);
  });

  it("reports only new scroll depth thresholds", () => {
    expect(getNewScrollThresholds(10, new Set())).toEqual([]);
    expect(getNewScrollThresholds(60, new Set())).toEqual([25, 50]);
    expect(getNewScrollThresholds(95, new Set([25, 50]))).toEqual([75, 90]);
  });
});

describe("Meta Conversions API mirroring", () => {
  it("builds fbc from a stored fbclid", () => {
    expect(buildFbc("abc123", 1700000000000)).toBe("fb.1.1700000000000.abc123");
    expect(buildFbc(undefined)).toBeUndefined();
  });

  it("only accepts allow-listed server events with an id and source URL", () => {
    const ok = validateMetaServerEventInput({
      eventName: "Purchase",
      eventId: "evt-1",
      eventSourceUrl: "https://christmas-templates.vercel.app/",
      customData: { value: 19.9, currency: "USD" },
    });
    expect(ok.eventName).toBe("Purchase");
    expect(() =>
      validateMetaServerEventInput({
        eventName: "ScrollDepth",
        eventId: "x",
        eventSourceUrl: "https://a.b",
      }),
    ).toThrow();
    expect(() =>
      validateMetaServerEventInput({
        eventName: "PageView",
        eventId: "",
        eventSourceUrl: "https://a.b",
      }),
    ).toThrow();
    expect(() =>
      validateMetaServerEventInput({
        eventName: "PageView",
        eventId: "x",
        eventSourceUrl: "javascript:1",
      }),
    ).toThrow();
  });
});
