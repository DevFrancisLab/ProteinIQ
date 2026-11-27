import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Check,
  FlaskConical,
  Minus,
  Sigma,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { cx } from "../../lib/cx";

const chipBase = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-chip whitespace-nowrap";

export type TrendDirection = "up" | "down" | "flat";

/** Trend chip: arrow icon plus signed text, never colour alone. */
export function TrendChip({ direction, value, context }: { direction: TrendDirection; value: string; context?: string }) {
  const Icon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus;
  const tone =
    direction === "up"
      ? "bg-brand-100 text-chip-ink"
      : direction === "down"
        ? "bg-accent-red-bg text-accent-red"
        : "bg-canvas text-ink-700";
  const word = direction === "up" ? "up" : direction === "down" ? "down" : "no change";
  return (
    <span className={cx(chipBase, tone)}>
      <Icon aria-hidden size={12} strokeWidth={2.25} />
      <span aria-hidden>{value}</span>
      <span className="sr-only">
        {word} {value}
        {context ? ` ${context}` : ""}
      </span>
    </span>
  );
}

/** Data provenance labels from docs/DATA_STRATEGY.md §1. */
export type DataKind = "real" | "published" | "assumption" | "synthetic" | "estimate";

const dataKinds: Record<DataKind, { label: string; icon: LucideIcon; tone: string }> = {
  real: { label: "Measured", icon: Users, tone: "bg-brand-100 text-chip-ink" },
  published: { label: "Published", icon: BookOpen, tone: "bg-accent-teal-bg text-teal-ink" },
  assumption: { label: "Assumption", icon: AlertTriangle, tone: "bg-canvas text-warning-ink ring-1 ring-inset ring-line" },
  synthetic: { label: "Synthetic", icon: FlaskConical, tone: "bg-accent-purple-bg text-accent-purple" },
  estimate: { label: "Model estimate", icon: Sigma, tone: "bg-brand-50 text-chip-ink ring-1 ring-inset ring-brand-200" },
};

export function DataTypeBadge({ kind }: { kind: DataKind }) {
  const { label, icon: Icon, tone } = dataKinds[kind];
  return (
    <span className={cx(chipBase, tone)}>
      <Icon aria-hidden size={12} strokeWidth={2.25} />
      {label}
    </span>
  );
}

export type Fit = "strong" | "weak" | "poor";

const fits: Record<Fit, { label: string; icon: LucideIcon; tone: string }> = {
  strong: { label: "Strong fit", icon: Check, tone: "bg-brand-100 text-chip-ink" },
  weak: { label: "Weak fit", icon: AlertTriangle, tone: "bg-canvas text-warning-ink ring-1 ring-inset ring-line" },
  poor: { label: "Poor fit", icon: X, tone: "bg-accent-red-bg text-accent-red" },
};

export function FitLabel({ fit }: { fit: Fit }) {
  const { label, icon: Icon, tone } = fits[fit];
  return (
    <span className={cx(chipBase, tone)}>
      <Icon aria-hidden size={12} strokeWidth={2.5} />
      {label}
    </span>
  );
}

/** Neutral label, for example a development status. */
export function Badge({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }) {
  return (
    <span className={cx(chipBase, "bg-canvas text-ink-700")}>
      {Icon && <Icon aria-hidden size={12} strokeWidth={2.25} />}
      {children}
    </span>
  );
}
