export interface ColumnDatum {
  label: string;
  value: number;
}

/**
 * "Purchase frequency" style columns: label above, value below, 4-px brand-600 top cap,
 * gradient body fading to near-white, no y-axis (design-system §5).
 */
export function ColumnChart({ data, format = String, height = 220 }: { data: ColumnDatum[]; format?: (v: number) => string; height?: number }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-3 sm:gap-4" style={{ height: height + 64 }} aria-hidden>
      {data.map((d) => {
        const h = Math.max(8, (d.value / max) * height);
        return (
          <div key={d.label} className="flex min-w-0 flex-1 flex-col items-center justify-end">
            <span className="mb-2 truncate text-center text-[16px] font-medium leading-tight text-ink-900">{d.label}</span>
            <div
              className="w-full rounded-t-[4px] border-t-4 border-brand-600"
              style={{ height: h, background: "linear-gradient(to bottom, rgba(14,167,102,0.30), rgba(229,246,240,0.15))" }}
            />
            <span className="mt-3 text-body tabular-nums text-ink-700">{format(d.value)}</span>
          </div>
        );
      })}
    </div>
  );
}
