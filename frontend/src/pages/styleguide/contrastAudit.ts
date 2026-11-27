import { contrastRatio, passesAA } from "../../lib/contrast";

export interface ContrastPair {
  use: string;
  /** Pair as originally specified in the design system. */
  fg: string;
  bg: string;
  /** Large text (>= 24 px, or >= 18.66 px bold) or non-text: 3:1 threshold. */
  large?: boolean;
  nonText?: boolean;
  /** Approved adjustment, now the application default. Absent when the original already passes. */
  adopted?: { fg: string; bg: string; note: string };
}

export const contrastPairs: ContrastPair[] = [
  { use: "Primary button text (white on brand-600)", fg: "#FFFFFF", bg: "#0EA766",
    adopted: { fg: "#FFFFFF", bg: "#00844B", note: "--color-primary #00844B; hover --color-primary-hover #006B3D" } },
  { use: "Button hover / tooltip pill (white on brand-700)", fg: "#FFFFFF", bg: "#0B8A54",
    adopted: { fg: "#FFFFFF", bg: "#00844B", note: "--color-tooltip #00844B" } },
  { use: "Active nav label (brand-600 on brand-50)", fg: "#0EA766", bg: "#F0FFFA",
    adopted: { fg: "#00844B", bg: "#F0FFFA", note: "--color-nav-active #00844B; icon stays brand-600" } },
  { use: "Trend chip (brand-800 on brand-100, 11 px)", fg: "#00844B", bg: "#E5F6F0",
    adopted: { fg: "#007A45", bg: "#E5F6F0", note: "--color-chip-ink #007A45" } },
  { use: "Caption / axis (ink-400 on surface, 12 px)", fg: "#878A8F", bg: "#FFFFFF",
    adopted: { fg: "#6B6E73", bg: "#FFFFFF", note: "--color-muted #6B6E73; ink-400 kept for non-text" } },
  { use: "Caption on canvas (ink-400 on canvas)", fg: "#878A8F", bg: "#F2F6FF",
    adopted: { fg: "#6B6E73", bg: "#F2F6FF", note: "--color-muted #6B6E73" } },
  { use: "Warning text (warning on surface)", fg: "#D97706", bg: "#FFFFFF",
    adopted: { fg: "#B45309", bg: "#FFFFFF", note: "--color-warning-ink #B45309; #D97706 kept for icons" } },
  { use: "Teal label (accent-teal on teal-bg)", fg: "#2F7F86", bg: "#E7F3F1",
    adopted: { fg: "#276E74", bg: "#E7F3F1", note: "--color-teal-ink #276E74" } },
  { use: "Focus ring (#B9E4D1 on surface)", fg: "#B9E4D1", bg: "#FFFFFF", nonText: true,
    adopted: { fg: "#0B8A54", bg: "#FFFFFF", note: "1 px brand-700 inner edge added to the 3 px ring" } },
  { use: "Body (ink-700 on surface)", fg: "#404348", bg: "#FFFFFF" },
  { use: "Sidebar item (ink-600 on surface)", fg: "#565656", bg: "#FFFFFF" },
  { use: "Subtitle (ink-700 on canvas)", fg: "#404348", bg: "#F2F6FF" },
  { use: "Risk label (accent-red on red-bg)", fg: "#AA1809", bg: "#FEEFF2" },
  { use: "Synthetic label (accent-purple on purple-bg)", fg: "#A23B8C", bg: "#F6E9F0" },
];

export function audit(pair: ContrastPair) {
  const large = pair.large || pair.nonText;
  const originalRatio = contrastRatio(pair.fg, pair.bg);
  const adoptedRatio = pair.adopted ? contrastRatio(pair.adopted.fg, pair.adopted.bg) : originalRatio;
  return {
    originalRatio,
    originalPasses: passesAA(originalRatio, large),
    adoptedRatio,
    adoptedPasses: passesAA(adoptedRatio, large),
    changed: Boolean(pair.adopted),
    threshold: large ? 3 : 4.5,
  };
}
