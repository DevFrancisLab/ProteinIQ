import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

import { cx } from "../../lib/cx";
import { useLayoutMode } from "../../lib/hooks";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export interface AppShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/**
 * Floating sidebar shell (design-system §4).
 * >= 1280 px full sidebar, 768–1279 px icon rail, < 768 px drawer.
 */
export function AppShell({ title, subtitle, children }: AppShellProps) {
  const mode = useLayoutMode();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setDrawerOpen(false), [location.pathname, mode]);

  useEffect(() => {
    if (!drawerOpen) return;
    const drawer = drawerRef.current;
    drawer?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      }
      if (e.key === "Tab" && drawer) {
        const items = Array.from(drawer.querySelectorAll<HTMLElement>("a, button"));
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-button focus:bg-surface focus:px-4 focus:py-2 focus:shadow-overlay"
      >
        Skip to content
      </a>

      {mode !== "drawer" && (
        <aside className="fixed inset-y-4 left-4 z-30" aria-label="Sidebar">
          <Sidebar variant={mode} />
        </aside>
      )}

      {mode === "drawer" && drawerOpen && (
        <div className="fixed inset-0 z-40">
          <button
            type="button"
            aria-label="Close navigation"
            tabIndex={-1}
            className="absolute inset-0 bg-ink-900/30"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            ref={drawerRef}
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="motion-fade absolute inset-y-3 left-3"
          >
            <Sidebar
              variant="drawer"
              onClose={() => {
                setDrawerOpen(false);
                menuButtonRef.current?.focus();
              }}
            />
          </div>
        </div>
      )}

      <div className={cx("min-w-0 px-4 py-4 md:py-6 md:pr-6", mode === "full" ? "xl:pl-[280px]" : mode === "rail" ? "md:pl-[112px]" : "")}>
        <TopBar
          ref={menuButtonRef}
          title={title}
          subtitle={subtitle}
          showMenuButton={mode === "drawer"}
          menuOpen={drawerOpen}
          onOpenMenu={() => setDrawerOpen(true)}
        />
        <main id="main" tabIndex={-1} className="min-w-0 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
