import { Cell, Pie, PieChart, ResponsiveContainer, type PieLabelRenderProps } from "recharts";

import { usePrefersReducedMotion } from "../../lib/hooks";
import { colour, seriesColours } from "../../styles/tokens";

export interface DonutDatum {
  label: string;
  value: number;
  colour?: string;
}

const RAD = Math.PI / 180;

/** Callout label with a thin leader line. */
function Callout(props: PieLabelRenderProps & { format: (v: number) => string }) {
  const { cx, cy, midAngle, outerRadius, value, format } = props;
  const r = Number(outerRadius);
  const a = -Number(midAngle) * RAD;
  const [x0, y0] = [Number(cx) + (r + 4) * Math.cos(a), Number(cy) + (r + 4) * Math.sin(a)];
  const [x1, y1] = [Number(cx) + (r + 18) * Math.cos(a), Number(cy) + (r + 18) * Math.sin(a)];
  const right = Math.cos(a) >= 0;
  const x2 = x1 + (right ? 14 : -14);
  return (
    <g>
      <polyline points={`${x0},${y0} ${x1},${y1} ${x2},${y1}`} fill="none" stroke={colour["ink-400"]} strokeWidth={1} />
      <text x={x2 + (right ? 4 : -4)} y={y1} dy={4} textAnchor={right ? "start" : "end"} fontSize={12} style={{ fill: "var(--color-ink-700)" }}>
        {format(Number(value))}
      </text>
    </g>
  );
}

/** Segmented donut with white gaps, rounded segments, total in the centre and a legend. */
export function DonutChart({
  data,
  centreLabel,
  centreValue,
  format = String,
  height = 240,
}: {
  data: DonutDatum[];
  centreLabel: string;
  centreValue: string;
  format?: (v: number) => string;
  height?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const colours = data.map((d, i) => d.colour ?? seriesColours[i % seriesColours.length]);
  return (
    <div className="flex flex-col gap-4">
      <div className="relative" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 16, right: 48, bottom: 16, left: 48 }}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="62%"
              outerRadius="82%"
              paddingAngle={2}
              cornerRadius={6}
              stroke={colour.surface}
              strokeWidth={4}
              startAngle={90}
              endAngle={-270}
              labelLine={false}
              label={(p) => <Callout {...p} format={format} />}
              // Recharts makes the pie group focusable by default; the card's summary and table view replace it.
              rootTabIndex={-1}
              isAnimationActive={!reduced}
              animationDuration={250}
            >
              {data.map((d, i) => (
                <Cell key={d.label} fill={colours[i]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
          <span className="text-caption text-ink-700">{centreLabel}</span>
          <span className="text-[28px] font-semibold leading-tight tabular-nums text-ink-900">{centreValue}</span>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-caption text-ink-700 sm:grid-cols-3" aria-label="Legend">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: colours[i] }} />
            <span className="truncate">{d.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
