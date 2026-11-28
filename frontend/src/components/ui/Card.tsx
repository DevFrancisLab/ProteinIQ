import { MoreHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from "react";

import { cx } from "../../lib/cx";
import { IconButton } from "./Button";

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    // min-w-0: as a grid/flex item, never grow to fit wide content (tables scroll inside instead).
    <section className={cx("min-w-0 rounded-card bg-surface p-5 shadow-card sm:p-6", className)} {...rest}>
      {children}
    </section>
  );
}

export interface MenuItem {
  label: string;
  onSelect: () => void;
}

export interface CardHeaderProps {
  title: string;
  titleId?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  menu?: MenuItem[];
}

export function CardHeader({ title, titleId, subtitle, actions, menu }: CardHeaderProps) {
  return (
    // flex-wrap with the title at its natural width: if title and actions don't fit on one line,
    // the actions move to the next line instead of the title wrapping.
    <header className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div className="min-w-0 flex-[1_1_auto]">
        <h3 id={titleId} className="text-card-title text-ink-900">
          {title}
        </h3>
        {subtitle && <div className="mt-0.5 text-caption text-muted">{subtitle}</div>}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {actions}
        {menu && menu.length > 0 && <OverflowMenu label={`More options for ${title}`} items={menu} />}
      </div>
    </header>
  );
}

/** 32-px round "⋯" button with a small accessible menu. */
export function OverflowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !buttonRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? []);
    const i = nodes.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") close();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      nodes[(i + 1) % nodes.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nodes[(i - 1 + nodes.length) % nodes.length]?.focus();
    }
  };

  return (
    <div className="relative">
      <IconButton
        ref={buttonRef}
        icon={MoreHorizontal}
        label={label}
        tone="canvas"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          className="absolute right-0 z-20 mt-2 min-w-44 rounded-[12px] bg-surface p-1 shadow-overlay motion-fade"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="block w-full rounded-[8px] px-3 py-2 text-left text-body text-ink-700 hover:bg-canvas focus-visible:bg-canvas"
              onClick={() => {
                item.onSelect();
                close();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
