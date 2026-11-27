import { useEffect, useRef, useState, type ReactNode } from "react";

import { cx } from "../../lib/cx";

export interface Column<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render?: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  captionVisible?: boolean;
  empty?: ReactNode;
}

/** True while the element's content is wider than its box (it scrolls horizontally). */
function useHorizontalOverflow<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [overflowing, setOverflowing] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflowing(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  return [ref, overflowing] as const;
}

export function DataTable<T>({ caption, columns, rows, rowKey, captionVisible = false, empty }: DataTableProps<T>) {
  const [scrollRef, scrollable] = useHorizontalOverflow<HTMLDivElement>();
  // When the table scrolls sideways (narrow screens), the wrapper becomes a labelled, focusable region
  // so keyboard users can scroll it with the arrow keys (WCAG 2.1.1).
  const scrollProps = scrollable
    ? { role: "region" as const, "aria-label": `${caption} (scrolls horizontally)`, tabIndex: 0 }
    : {};
  return (
    <div
      ref={scrollRef}
      className="-mx-1 overflow-x-auto rounded-[8px] px-1 focus-visible:shadow-[var(--shadow-focus)]"
      {...scrollProps}
    >
      <table className="w-full border-collapse text-body">
        <caption className={cx(captionVisible ? "mb-2 text-left text-caption text-muted" : "sr-only")}>{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cx(
                  "whitespace-nowrap px-3 py-2 text-caption font-semibold text-ink-700",
                  c.align === "right" ? "text-right" : "text-left",
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-6 text-center text-muted">
                {empty ?? "No rows."}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={rowKey(row, i)} className="border-b border-line last:border-0">
                {columns.map((c, ci) => {
                  const content = c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? "");
                  const cls = cx("px-3 py-2.5 text-ink-700", c.align === "right" ? "text-right tabular-nums" : "text-left");
                  return ci === 0 ? (
                    <th key={c.key} scope="row" className={cx(cls, "font-medium text-ink-900")}>
                      {content}
                    </th>
                  ) : (
                    <td key={c.key} className={cls}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
