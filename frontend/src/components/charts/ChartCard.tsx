import { BarChart3, Table2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { cx } from "../../lib/cx";
import { Card, CardHeader, type MenuItem } from "../ui/Card";
import { DataTable, type Column } from "../ui/DataTable";

export interface ChartCardProps<T> {
  title: string;
  /** Plain-language summary of what the chart shows; used as the figure's accessible name. */
  summary: string;
  table: { columns: Column<T>[]; rows: T[]; rowKey: (row: T, i: number) => string };
  children: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  menu?: MenuItem[];
  className?: string;
}

/** Card wrapper for every chart: title, "View as table" toggle and an aria summary (design-system §7). */
export function ChartCard<T>({ title, summary, table, children, subtitle, actions, menu, className }: ChartCardProps<T>) {
  const [asTable, setAsTable] = useState(false);
  const titleId = useId();
  return (
    <Card className={cx("@container flex min-w-0 flex-col", className)} aria-labelledby={titleId}>
      <CardHeader
        title={title}
        titleId={titleId}
        subtitle={subtitle}
        menu={menu}
        actions={
          <>
            {actions}
            {/* In narrow cards (content < 22rem) the toggle is icon-only; the text stays as its accessible name. */}
            <button
              type="button"
              aria-pressed={asTable}
              title={asTable ? "View as chart" : "View as table"}
              onClick={() => setAsTable((v) => !v)}
              className={cx(
                "inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-caption font-medium text-ink-700",
                "hover:bg-canvas focus-visible:shadow-[var(--shadow-focus)]",
                "@max-[22rem]:w-8 @max-[22rem]:justify-center @max-[22rem]:px-0",
              )}
            >
              {asTable ? <BarChart3 aria-hidden size={14} /> : <Table2 aria-hidden size={14} />}
              <span className="@max-[22rem]:sr-only">{asTable ? "View as chart" : "View as table"}</span>
            </button>
          </>
        }
      />
      {asTable ? (
        <DataTable caption={`${title}: data table`} {...table} />
      ) : (
        <figure role="img" aria-label={summary} className="m-0 min-w-0 flex-1">
          {/* The summary is the accessible name; the drawing itself is decorative to assistive tech. */}
          <div aria-hidden="true">{children}</div>
        </figure>
      )}
    </Card>
  );
}
