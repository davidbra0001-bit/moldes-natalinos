import { createServerFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

import { CAMPAIGN_CONFIG } from "@/config/campaign";

/**
 * Server-side mirror of browser pixel events (Meta Conversions API).
 * Each event reuses the browser `eventID`, so Meta deduplicates the pair and keeps the best signal.
 *
 * Server environment variables (set them in Vercel → Settings → Environment Variables):
 * - META_CAPI_ACCESS_TOKEN  required; without it every call is a no-op.
 * - META_TEST_EVENT_CODE    optional; ONLY while testing — it turns every event into a test event.
 * - META_PIXEL_ID           optional; defaults to the Pixel ID in src/config/campaign.ts.
 */

export const SERVER_MIRRORED_EVENTS = [
  "PageView",
  "ViewContent",
  "AddToCart",
  "InitiateCheckout",
  "Lead",
  "Purchase",
] as const;
export type ServerMirroredEvent = (typeof SERVER_MIRRORED_EVENTS)[number];

export interface MetaServerEventInput {
  eventName: ServerMirroredEvent;
  eventId: string;
  eventSourceUrl: string;
  externalId?: string | undefined;
  fbc?: string | undefined;
  fbp?: string | undefined;
  customData?: Record<string, unknown> | undefined;
}

const MAX_CUSTOM_DATA_BYTES = 4000;
const GRAPH_API_VERSION = "v21.0";

function shortString(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : undefined;
}

export function validateMetaServerEventInput(input: unknown): MetaServerEventInput {
  if (!input || typeof input !== "object") throw new Error("Invalid event payload");
  const raw = input as Record<string, unknown>;
  const eventName = raw["eventName"];
  if (!SERVER_MIRRORED_EVENTS.includes(eventName as ServerMirroredEvent)) {
    throw new Error("Event not allowed");
  }
  const eventId = shortString(raw["eventId"], 100);
  const eventSourceUrl = shortString(raw["eventSourceUrl"], 2000);
  if (!eventId || !eventSourceUrl || !/^https?:\/\//.test(eventSourceUrl)) {
    throw new Error("Missing event id or source URL");
  }
  let customData: Record<string, unknown> | undefined;
  if (raw["customData"] && typeof raw["customData"] === "object") {
    const serialized = JSON.stringify(raw["customData"]);
    if (serialized.length > MAX_CUSTOM_DATA_BYTES) throw new Error("customData too large");
    customData = JSON.parse(serialized) as Record<string, unknown>;
  }
  return {
    eventName: eventName as ServerMirroredEvent,
    eventId,
    eventSourceUrl,
    externalId: shortString(raw["externalId"], 100),
    fbc: shortString(raw["fbc"], 500),
    fbp: shortString(raw["fbp"], 200),
    customData,
  };
}

export const sendMetaServerEvent = createServerFn({ method: "POST" })
  .validator(validateMetaServerEventInput)
  .handler(async ({ data }) => {
    const token = process.env["META_CAPI_ACCESS_TOKEN"];
    if (!token) return { sent: false as const, reason: "META_CAPI_ACCESS_TOKEN not set" };

    const pixelId = process.env["META_PIXEL_ID"] || CAMPAIGN_CONFIG.analytics.metaPixelId;
    const testEventCode = process.env["META_TEST_EVENT_CODE"];

    const userData: Record<string, unknown> = {
      client_user_agent: getRequestHeader("user-agent") ?? undefined,
      client_ip_address: getRequestIP({ xForwardedFor: true }) ?? undefined,
      fbp: getCookie("_fbp") ?? data.fbp,
      fbc: getCookie("_fbc") ?? data.fbc,
      external_id: data.externalId ? [data.externalId] : undefined,
    };

    const body: Record<string, unknown> = {
      data: [
        {
          event_name: data.eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: data.eventId,
          event_source_url: data.eventSourceUrl,
          action_source: "website",
          user_data: userData,
          ...(data.customData ? { custom_data: data.customData } : {}),
        },
      ],
    };
    if (testEventCode) body["test_event_code"] = testEventCode;

    try {
      const response = await fetch(
        `https://graph.facebook.com/${GRAPH_API_VERSION}/${pixelId}/events`,
        {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify(body),
        },
      );
      const result = (await response.json().catch(() => ({}))) as {
        events_received?: number;
        error?: { message?: string };
      };
      if (!response.ok) {
        console.error("[meta-capi]", response.status, result.error?.message);
        return { sent: false as const, reason: `HTTP ${response.status}` };
      }
      return { sent: true as const, eventsReceived: result.events_received ?? 0 };
    } catch (error) {
      console.error("[meta-capi] request failed", error);
      return { sent: false as const, reason: "network error" };
    }
  });
