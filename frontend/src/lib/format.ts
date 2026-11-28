import type { FieldChoice, SupportedLevels } from "../types/api";

/** Whole-number percentage (approved: no false precision). */
export const pct = (p: number) => `${Math.round(p * 100)}%`;

export const kes = (n: number) => `KES ${Math.round(n).toLocaleString("en-KE")}`;

/**
 * Display-only price per 100 g for live feedback. The backend computes the authoritative value
 * (ProductConcept.price_per_100g_kes) and rejects out-of-range prices at compare.
 */
export const pricePer100g = (priceKes: number, packSizeG: number) => (priceKes * 100) / packSizeG;

export function priceInTestedRange(perHundred: number, levels: SupportedLevels | undefined): boolean {
  if (!levels) return true;
  const { min, max } = levels.price_per_100g_kes;
  return perHundred >= min - 1e-9 && perHundred <= max + 1e-9;
}

export const ATTRIBUTE_LABELS: Record<string, string> = {
  flavour: "Flavour",
  texture: "Texture",
  pack_size_g: "Pack size",
  price_per_100g_kes: "Price per 100 g",
  prep_time_min: "Preparation time",
};

export function levelLabel(attribute: string, level: string | number, choices: Record<string, FieldChoice[]>): string {
  if (attribute === "price_per_100g_kes") return `${kes(Number(level))} / 100 g`;
  const hit = choices[attribute]?.find((c) => String(c.value) === String(level));
  return hit?.display_name ?? String(level);
}
