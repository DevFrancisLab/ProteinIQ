import { useId } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";

import { usePrefersReducedMotion } from "../../lib/hooks";
import { colour } from "../../styles/tokens";

export interface TrendPoint {
  label: string;
  primary: number;
  secondary?: number;
}

export interface TrendAreaChartProps {
  data: TrendPoint[];
  primaryName: string;
  secondaryName?: string;
  format?: (v: number) => string;
  height?: number;
  curve?: "monotone" | "step";
}

const axisTick = { fontSize: 12, style: { fill: "var(--color-muted)" } };

function PillTooltip({ active, payload, label, format }: TooltipProps<number, string> & { format: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-full px-3 py-1 text-caption font-semibold text-white shadow-overlay" style={{ background: "var(--color-tooltip)" }}>
      <span className="sr-only">{label}: </span>
      {payload
        .filter((p) => p.value !== undefined)
        .map((p) => `${p.name} ${format(Number(p.value))}`)
        .join(" · ")}
    </div>
  );
}

/** Primary series: 2 px brand-700 line with brand-300 gradient fill. Secondary: thinner brand-400 line. */
export function TrendAreaChart({ data, primaryName, secondaryName, format = String, height = 260, curve = "monotone" }: TrendAreaChartProps) {
  const gradientId = useId().replace(/:/g, "");
  const reduced = usePrefersReducedMotion();
  return (
    <div className="flex flex-col gap-3">
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colour["brand-300"]} stopOpacity={0.6} />
              <stop offset="100%" stopColor={colour["brand-300"]} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={colour.grid} strokeDasharray="4 4" />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} dy={8} />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={format} width={56} />
          <Tooltip
            cursor={{ stroke: colour["brand-700"], strokeWidth: 1.5 }}
            content={<PillTooltip format={format} />}
            offset={12}
          />
          <Area
            type={curve}
            dataKey="primary"
            name={primaryName}
            stroke={colour["brand-700"]}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 5, fill: colour["brand-600"], stroke: colour.surface, strokeWidth: 2 }}
            isAnimationActive={!reduced}
            animationDuration={250}
          />
          {secondaryName && (
            <Line
              type={curve}
              dataKey="secondary"
              name={secondaryName}
              stroke={colour["brand-400"]}
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 4, fill: colour["brand-400"], stroke: colour.surface, strokeWidth: 2 }}
              isAnimationActive={!reduced}
              animationDuration={250}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      <ul className="flex flex-wrap gap-4 text-caption text-ink-700" aria-label="Legend">
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-5 rounded-full" style={{ background: colour["brand-700"] }} />
          {primaryName}
        </li>
        {secondaryName && (
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-5 rounded-full" style={{ background: colour["brand-400"] }} />
            {secondaryName}
          </li>
        )}
      </ul>
    </div>
  );
}
