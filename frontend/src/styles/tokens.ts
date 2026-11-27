/**
 * Design tokens from docs/design/design-system.md §1–3.
 * index.css declares the same values for Tailwind; tokens.test.ts keeps them in sync.
 */

export interface ColourToken {
  token: string;
  hex: string;
  use: string;
}

export const colourTokens: ColourToken[] = [
  { token: "brand-600", hex: "#0EA766", use: "Primary: buttons, active nav, logo tile, main chart series" },
  { token: "brand-700", hex: "#0B8A54", use: "Button hover/pressed, chart line stroke, tooltip pill" },
  { token: "brand-800", hex: "#00844B", use: "Darkest chart line, text on light-green chips" },
  { token: "brand-400", hex: "#72C8A5", use: "Secondary series, striped bars, donut 2nd segment" },
  { token: "brand-300", hex: "#9FDBC2", use: "Area-fill top, hover tints" },
  { token: "brand-200", hex: "#B9E4D1", use: "Donut 3rd segment, borders on green surfaces" },
  { token: "brand-100", hex: "#E5F6F0", use: "Trend chips, icon chips, area-fill bottom" },
  { token: "brand-50", hex: "#F0FFFA", use: "Active sidebar item background" },
  { token: "canvas", hex: "#F2F6FF", use: "App background behind cards" },
  { token: "surface", hex: "#FFFFFF", use: "Cards, sidebar, top bar, search" },
  { token: "frame", hex: "#D1D5DE", use: "Outer page / marketing background only" },
  { token: "ink-900", hex: "#111315", use: "Headings, KPI numbers" },
  { token: "ink-700", hex: "#404348", use: "Subtitles, body" },
  { token: "ink-600", hex: "#565656", use: "Sidebar items (inactive)" },
  { token: "ink-400", hex: "#878A8F", use: "Captions, axis labels, section labels" },
  { token: "line", hex: "#E6E9F0", use: "Card borders, dividers" },
  { token: "grid", hex: "#DDE3EA", use: "Dashed chart grid lines" },
  { token: "accent-red-bg", hex: "#FEEFF2", use: "Risk icon chip background" },
  { token: "accent-red", hex: "#AA1809", use: "Risk, \u201cPoor fit\u201d" },
  { token: "accent-purple-bg", hex: "#F6E9F0", use: "Icon chip for a 4th KPI (background)" },
  { token: "accent-purple", hex: "#A23B8C", use: "Icon chip for a 4th KPI" },
  { token: "accent-teal-bg", hex: "#E7F3F1", use: "People/segment icon chip background" },
  { token: "accent-teal", hex: "#2F7F86", use: "People/segment icon chip" },
  { token: "warning", hex: "#D97706", use: "\u201cWeak fit\u201d, assumption flags" },
];

/**
 * Semantic roles used by components for text and interactive states (design-system §7, "Accessibility adjustments").
 * `adopted` is the approved default; `original` is the value the design system first specified.
 * Palette tokens above are unchanged: charts, icons, fills and borders still use them directly.
 */
export interface SemanticToken {
  token: string;
  role: string;
  original: string;
  adopted: string;
  /** Background the role is read against, for the contrast audit. */
  on: string;
  nonText?: boolean;
}

export const semanticTokens: SemanticToken[] = [
  { token: "primary", role: "Primary button background (white text)", original: "#0EA766", adopted: "#00844B", on: "#FFFFFF" },
  { token: "primary-hover", role: "Primary button hover / pressed (white text)", original: "#0B8A54", adopted: "#006B3D", on: "#FFFFFF" },
  { token: "nav-active", role: "Active navigation label on brand-50", original: "#0EA766", adopted: "#00844B", on: "#F0FFFA" },
  { token: "chip-ink", role: "Trend chip and success label text on brand-100", original: "#00844B", adopted: "#007A45", on: "#E5F6F0" },
  { token: "muted", role: "Captions, axis labels, hints, group labels", original: "#878A8F", adopted: "#6B6E73", on: "#FFFFFF" },
  { token: "warning-ink", role: "Warning text (\u201cWeak fit\u201d, assumptions)", original: "#D97706", adopted: "#B45309", on: "#FFFFFF" },
  { token: "teal-ink", role: "Teal label text on teal-bg", original: "#2F7F86", adopted: "#276E74", on: "#E7F3F1" },
  { token: "tooltip", role: "Chart tooltip pill (white text)", original: "#0B8A54", adopted: "#00844B", on: "#FFFFFF" },
];

export const focusRing = {
  original: "0 0 0 3px #B9E4D1",
  adopted: "0 0 0 1px #0B8A54, 0 0 0 4px #B9E4D1",
} as const;

export const colour = Object.fromEntries(colourTokens.map((t) => [t.token, t.hex])) as Record<string, string>;

/** Chart series colours (design-system §1, segment colours). */
export const seriesColours = ["#0EA766", "#0B8A54", "#72C8A5", "#B9E4D1", "#878A8F"] as const;

export const helpCardGradient = { from: "#ACF9D9", to: "#E5F6F0" } as const;

export const typeScale = [
  { name: "Page title", sample: "Product studio", className: "text-page-title text-ink-900", spec: "22 / 600 / 1.3, ink-900" },
  { name: "Page subtitle", sample: "Configure and compare soy mince concepts.", className: "text-page-subtitle", spec: "13 / 400, ink-700" },
  { name: "Card title", sample: "Attribute importance", className: "text-card-title text-ink-900", spec: "18 / 500, ink-900" },
  { name: "KPI value", sample: "1,240", className: "text-kpi text-ink-900 tabular-nums", spec: "28 / 700, ink-900, tabular numbers" },
  { name: "Body", sample: "Respondents chose between two concepts and a none option.", className: "text-body text-ink-700", spec: "14 / 400, ink-700" },
  { name: "Caption / axis", sample: "Updated 2 minutes ago", className: "text-caption text-muted", spec: "12 / 400, ink-400" },
  { name: "Chip", sample: "Synthetic", className: "text-chip text-brand-800", spec: "11 / 600" },
] as const;

export const radii = [
  { name: "Card", value: "16px", className: "rounded-card" },
  { name: "Sidebar", value: "24px", className: "rounded-sidebar" },
  { name: "Button", value: "10px", className: "rounded-button" },
  { name: "Input / search / chip", value: "999px", className: "rounded-full" },
  { name: "Bar top corners", value: "4px", className: "rounded-t-[4px]" },
] as const;

export const shadows = [
  { name: "Card (optional)", value: "0 1px 2px rgba(17,19,21,.04)", className: "shadow-card" },
  { name: "Overlay / menu", value: "0 8px 24px rgba(17,19,21,.08)", className: "shadow-overlay" },
] as const;
