import {
  CAMPAIGN_CONFIG,
  formatUsd,
  isCheckoutConfigured,
  isPlaceholderValue,
} from "@/config/campaign";

export type ConsentState = "unknown" | "granted" | "denied";

export interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
}

const UTM_KEYS: readonly (keyof UtmParams)[] = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
];

const UTM_STORAGE_KEY = "fmn_utm_params_v1";

export function readUtmParamsFromSearch(search: string): UtmParams {
  const params = new URLSearchParams(search);
  const collected: UtmParams = {};
  for (const key of UTM_KEYS) {
    const raw = params.get(key)?.trim();
    if (raw) {
      collected[key] = raw;
    }
  }
  return collected;
}

export function captureAndPersistUtmParams(): UtmParams {
  if (typeof window === "undefined") return {};
  const fromUrl = readUtmParamsFromSearch(window.location.search);
  let stored: UtmParams = {};
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const key of UTM_KEYS) {
        const val = parsed[key];
        if (typeof val === "string" && val.trim()) {
          stored[key] = val.trim();
        }
      }
    }
  } catch {
    stored = {};
  }
  const merged: UtmParams = { ...stored, ...fromUrl };
  setTrackingContext(merged);
  try {
    if (Object.keys(merged).length > 0) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
    }
  } catch {
    // Storage unavailable in private contexts; keep in memory.
  }
  return merged;
}

export function buildCheckoutUrlWithUtms(baseUrl: string, utms: UtmParams): string {
  if (!isCheckoutConfigured(baseUrl)) return baseUrl;
  const url = new URL(baseUrl);
  for (const key of UTM_KEYS) {
    const value = utms[key];
    if (value && !url.searchParams.has(key)) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}

export function readStoredConsent(): ConsentState {
  if (typeof window === "undefined") return "unknown";
  try {
    const val = window.localStorage.getItem(CAMPAIGN_CONFIG.analytics.consentStorageKey);
    if (val === "granted" || val === "denied") return val;
  } catch {
    // Ignore storage read errors.
  }
  return "unknown";
}

export function saveConsent(state: Exclude<ConsentState, "unknown">): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CAMPAIGN_CONFIG.analytics.consentStorageKey, state);
  } catch {
    // Ignore storage write errors.
  }
}

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[][];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
  }
}

export function initMetaPixelWithConsent(consent: ConsentState): boolean {
  if (typeof window === "undefined" || consent !== "granted") return false;
  const pixelId = CAMPAIGN_CONFIG.analytics.metaPixelId;
  if (isPlaceholderValue(pixelId)) return false;

  if (!window.fbq) {
    const fbqFn: NonNullable<Window["fbq"]> = (...args: unknown[]) => {
      if (fbqFn.callMethod) {
        fbqFn.callMethod(...args);
      } else {
        fbqFn.queue?.push(args);
      }
    };
    fbqFn.queue = [];
    fbqFn.loaded = true;
    fbqFn.version = "2.0";
    fbqFn.push = fbqFn;
    window.fbq = fbqFn;
    window._fbq = fbqFn;

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }

  window.fbq("consent", "grant");
  window.fbq("init", pixelId, { external_id: getOrCreateVisitorId() });
  const pageViewId = createEventId();
  window.fbq("track", "PageView", {}, { eventID: pageViewId });
  mirrorToServer("PageView", pageViewId, {});
  return true;
}

export function revokeMetaPixelConsent(): void {
  if (typeof window === "undefined") return;
  window.fbq?.("consent", "revoke");
}

export type MetaPayload = Record<string, unknown>;

export interface ServerEventRequest {
  eventName: "PageView" | MetaStandardEvent;
  eventId: string;
  eventSourceUrl: string;
  externalId?: string | undefined;
  fbc?: string | undefined;
  fbp?: string | undefined;
  customData?: MetaPayload | undefined;
}
type ServerEventSender = (request: ServerEventRequest) => Promise<unknown>;

let serverEventSender: ServerEventSender | undefined;

/** Registers the Conversions API sender (kept injectable so this module stays testable). */
export function registerServerEventSender(sender: ServerEventSender | undefined): void {
  serverEventSender = sender;
}

const VISITOR_ID_KEY = "fmn_visitor_id_v1";
let memoryVisitorId: string | undefined;

/** Anonymous first-party id, shared by browser and server events as Meta `external_id`. */
export function getOrCreateVisitorId(): string {
  if (memoryVisitorId) return memoryVisitorId;
  try {
    const stored = window.localStorage.getItem(VISITOR_ID_KEY);
    if (stored) return (memoryVisitorId = stored);
  } catch {
    // Storage blocked: fall back to an in-memory id for this page load.
  }
  memoryVisitorId = createEventId();
  try {
    window.localStorage.setItem(VISITOR_ID_KEY, memoryVisitorId);
  } catch {
    // Ignore storage write errors.
  }
  return memoryVisitorId;
}

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

/** Click id in Meta's `fbc` format, rebuilt from a stored fbclid when the _fbc cookie is missing. */
export function buildFbc(fbclid: string | undefined, now: number = Date.now()): string | undefined {
  return fbclid ? `fb.1.${now}.${fbclid}` : undefined;
}

function mirrorToServer(
  eventName: ServerEventRequest["eventName"],
  eventId: string,
  customData: MetaPayload,
): void {
  if (!serverEventSender || typeof window === "undefined") return;
  const request: ServerEventRequest = {
    eventName,
    eventId,
    eventSourceUrl: window.location.href.split("#")[0] ?? window.location.href,
    externalId: getOrCreateVisitorId(),
    fbp: readCookie("_fbp"),
    fbc: readCookie("_fbc") ?? buildFbc(trackingUtmContext.fbclid),
    customData,
  };
  serverEventSender(request).catch(() => {
    // Server mirroring is best-effort; the browser event was already sent.
  });
}
export type MetaStandardEvent =
  "ViewContent" | "AddToCart" | "InitiateCheckout" | "Lead" | "Purchase";

let trackingUtmContext: UtmParams = {};

/** Registers the visitor's campaign UTMs so they are attached to every pixel event. */
export function setTrackingContext(utms: UtmParams): void {
  trackingUtmContext = utms;
}

export interface AudienceContext {
  content_language?: string;
  visitor_country?: string;
}

let audienceContext: AudienceContext = {};

/** Page language and geo-IP country, attached to every pixel event for per-market reporting. */
export function setAudienceContext(next: AudienceContext): void {
  audienceContext = { ...audienceContext, ...next };
}

/** Unique id used as Meta `eventID` so browser and future server (CAPI) events can be deduplicated. */
export function createEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function withCampaignContext(payload: MetaPayload): MetaPayload {
  const context: MetaPayload = {};
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ] as const) {
    const value = trackingUtmContext[key];
    if (value) context[key] = value;
  }
  if (audienceContext.content_language)
    context["content_language"] = audienceContext.content_language;
  if (audienceContext.visitor_country) context["visitor_country"] = audienceContext.visitor_country;
  return { ...context, ...payload };
}

function canSendMetaEvent(consent: ConsentState): boolean {
  if (typeof window === "undefined" || consent !== "granted") return false;
  if (isPlaceholderValue(CAMPAIGN_CONFIG.analytics.metaPixelId)) return false;
  return typeof window.fbq === "function";
}

export function trackMetaPixelEvent(
  consent: ConsentState,
  eventName: MetaStandardEvent,
  payload: MetaPayload,
  eventId: string = createEventId(),
): boolean {
  if (!canSendMetaEvent(consent)) return false;
  const data = withCampaignContext(payload);
  window.fbq?.("track", eventName, data, { eventID: eventId });
  mirrorToServer(eventName, eventId, data);
  return true;
}

export function trackMetaPixelCustomEvent(
  consent: ConsentState,
  eventName: string,
  payload: MetaPayload = {},
  eventId: string = createEventId(),
): boolean {
  if (!canSendMetaEvent(consent)) return false;
  window.fbq?.("trackCustom", eventName, withCampaignContext(payload), { eventID: eventId });
  return true;
}

export interface SimulatorInput {
  quantity: number;
  unitPrice: number;
  unitCost: number;
  extraBatchCost?: number;
}

export interface SimulatorResult {
  quantity: number;
  unitPrice: number;
  unitCost: number;
  extraBatchCost: number;
  grossRevenue: number;
  materialCost: number;
  totalCost: number;
  unitMargin: number;
  estimatedNet: number;
  marginPercent: number;
  isUnitLoss: boolean;
  isNetLoss: boolean;
  breakEvenUnits: number | null;
}

export const SIMULATOR_LIMITS = {
  minQuantity: 1,
  maxQuantity: 1000,
  minPrice: 1,
  maxPrice: 150,
  minCost: 0,
  maxCost: 100,
  minExtraBatchCost: 0,
  maxExtraBatchCost: 5000,
} as const;

export const SIMULATOR_PRESETS = [
  {
    id: "neighbors",
    label: "Small Local Batch",
    detail: "25 cones • Friends & school",
    quantity: 25,
    unitPrice: 7.5,
    unitCost: 2.25,
    extraBatchCost: 10,
  },
  {
    id: "craft-fair",
    label: "Holiday Fair Table",
    detail: "60 cones • Weekend pop-up",
    quantity: 60,
    unitPrice: 8.5,
    unitCost: 2.5,
    extraBatchCost: 35,
  },
  {
    id: "office-orders",
    label: "Office & Gift Sets",
    detail: "120 cones • Pre-order sets",
    quantity: 120,
    unitPrice: 7,
    unitCost: 2.1,
    extraBatchCost: 45,
  },
] as const;

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function calculateBreakEvenUnits(
  fixedCostUsd: number,
  unitMarginUsd: number,
): number | null {
  if (!Number.isFinite(fixedCostUsd) || !Number.isFinite(unitMarginUsd)) return null;
  if (fixedCostUsd <= 0) return 0;
  if (unitMarginUsd <= 0) return null;
  return Math.ceil(fixedCostUsd / unitMarginUsd);
}

export function calculateProfitSimulation(input: SimulatorInput): SimulatorResult {
  const quantity = Math.round(
    clampNumber(input.quantity, SIMULATOR_LIMITS.minQuantity, SIMULATOR_LIMITS.maxQuantity, 40),
  );
  const unitPrice = clampNumber(
    input.unitPrice,
    SIMULATOR_LIMITS.minPrice,
    SIMULATOR_LIMITS.maxPrice,
    8,
  );
  const unitCost = clampNumber(
    input.unitCost,
    SIMULATOR_LIMITS.minCost,
    SIMULATOR_LIMITS.maxCost,
    2.5,
  );
  const extraBatchCost = clampNumber(
    input.extraBatchCost ?? 0,
    SIMULATOR_LIMITS.minExtraBatchCost,
    SIMULATOR_LIMITS.maxExtraBatchCost,
    0,
  );

  const grossRevenue = quantity * unitPrice;
  const materialCost = quantity * unitCost;
  const totalCost = materialCost + extraBatchCost;
  const unitMargin = unitPrice - unitCost;
  const estimatedNet = grossRevenue - totalCost;
  const marginPercent = grossRevenue > 0 ? (estimatedNet / grossRevenue) * 100 : 0;
  const breakEvenUnits = calculateBreakEvenUnits(extraBatchCost, unitMargin);

  return {
    quantity,
    unitPrice,
    unitCost,
    extraBatchCost,
    grossRevenue,
    materialCost,
    totalCost,
    unitMargin,
    estimatedNet,
    marginPercent,
    isUnitLoss: unitMargin < 0,
    isNetLoss: estimatedNet < 0,
    breakEvenUnits,
  };
}

export const formatUSD = formatUsd;
