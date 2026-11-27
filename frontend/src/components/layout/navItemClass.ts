import { cx } from "../../lib/cx";

/** Nav item styling (design-system §4): 40 px tall, 12 px radius; active uses brand-50 with brand text. */
export function navItemClass(isActive: boolean, compact = false): string {
  return cx(
    "group flex h-10 items-center gap-3 rounded-nav text-body motion-fade focus-visible:shadow-[var(--shadow-focus)]",
    compact ? "w-10 justify-center" : "px-3",
    isActive ? "bg-brand-50 font-medium text-nav-active" : "text-ink-600 hover:bg-canvas hover:text-ink-900",
  );
}
