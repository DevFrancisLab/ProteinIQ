export interface HatchedDatum {
  label: string;
  /** Share in percent, 0–100. */
  value: number;
}

/**
 * Horizontal preference bars: brand-400 with a 45° white hatch, percentage right after the bar,
 * category right-aligned at the card edge (design-system §5).
 */
export function HatchedBars({ data, format = (v: number) => `${Math.round(v)}%` }: { data: HatchedDatum[]; format?: (v: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="flex flex-col gap-3" aria-hidden>
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-11 shrink-0 rounded-[8px] bg-hatch" style={{ width: `calc(${(d.value / max) * 100}% - 64px)`, minWidth: 12 }} />
            <span className="shrink-0 text-[18px] font-medium tabular-nums text-ink-900">{format(d.value)}</span>
          </div>
          <span className="max-w-[9rem] text-right text-body text-ink-700 sm:max-w-none">{d.label}</span>
        </li>
      ))}
    </ul>
  );
}
