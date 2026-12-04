import coneClassicRed from "@/assets/cone-classic-red.webp";
import conePineGold from "@/assets/cone-pine-gold.webp";
import coneNordicCream from "@/assets/cone-nordic-cream.webp";
import coneGingerbread from "@/assets/cone-gingerbread.webp";
import coneRoyalVelvet from "@/assets/cone-royal-velvet.webp";
import coneAtelierKit from "@/assets/cone-atelier-kit.webp";

/**
 * Structural catalog data only (ids + images). All visible copy lives in src/i18n/messages/*.
 */
export const CATALOG_ITEMS = [
  { id: "classic-red", image: coneClassicRed },
  { id: "pine-gold", image: conePineGold },
  { id: "nordic-cream", image: coneNordicCream },
  { id: "gingerbread", image: coneGingerbread },
  { id: "royal-velvet", image: coneRoyalVelvet },
  { id: "atelier-kit", image: coneAtelierKit },
] as const;

export type CatalogItemId = (typeof CATALOG_ITEMS)[number]["id"];

/** Which comparison rows (same order as messages.comparison.rows) are included in Basic. */
export const COMPARISON_BASIC_INCLUDED = [true, true, true, false, false, true] as const;
