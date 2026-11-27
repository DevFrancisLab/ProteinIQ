import { ArrowRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { cx } from "../../lib/cx";
import { TrendChip, type TrendDirection } from "./Badge";

export type ChipTone = "brand" | "teal" | "red" | "purple";

const chipTone: Record<ChipTone, string> = {
  brand: "bg-brand-100 text-brand-600",
  teal: "bg-accent-teal-bg text-accent-teal",
  red: "bg-accent-red-bg text-accent-red",
  purple: "bg-accent-purple-bg text-accent-purple",
};

export interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: ChipTone;
  trend?: { direction: TrendDirection; value: string };
  caption?: ReactNode;
  to?: string;
  badge?: ReactNode;
}

export function KpiCard({ label, value, icon: Icon, tone = "brand", trend, caption, to, badge }: KpiCardProps) {
  return (
    <section className="flex min-w-0 flex-col rounded-card bg-surface p-5 shadow-card" aria-label={label}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-body font-medium text-ink-900">{label}</h3>
        <span className={cx("inline-flex size-8 shrink-0 items-center justify-center rounded-full", chipTone[tone])} aria-hidden>
          <Icon size={16} strokeWidth={1.75} />
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <p className="text-kpi text-ink-900 tabular-nums">{value}</p>
        {trend && <TrendChip direction={trend.direction} value={trend.value} context={typeof caption === "string" ? caption : undefined} />}
        {badge}
      </div>
      <div className="mt-auto flex items-end justify-between gap-2 pt-2">
        <p className="text-caption text-muted">{caption}</p>
        {to && (
          <Link
            to={to}
            aria-label={`Open ${label}`}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-ink-600 hover:bg-canvas focus-visible:shadow-[var(--shadow-focus)]"
          >
            <ArrowRight aria-hidden size={16} strokeWidth={1.75} />
          </Link>
        )}
      </div>
    </section>
  );
}
