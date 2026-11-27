import { Bell, Menu, Search } from "lucide-react";
import { forwardRef } from "react";

import { useMediaQuery } from "../../lib/hooks";
import { IconButton } from "../ui/Button";

/** Full placeholder from design-system §4; a shorter one where the field is too narrow to show it (< 640 px). */
const SEARCH_PLACEHOLDER = "Search products, segments, reports…";
const SEARCH_PLACEHOLDER_SHORT = "Search products…";

export interface TopBarProps {
  title: string;
  subtitle: string;
  showMenuButton: boolean;
  onOpenMenu: () => void;
  menuOpen?: boolean;
}

export const TopBar = forwardRef<HTMLButtonElement, TopBarProps>(function TopBar(
  { title, subtitle, showMenuButton, onOpenMenu, menuOpen },
  menuButtonRef,
) {
  const wide = useMediaQuery("(min-width: 640px)");
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 pb-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {showMenuButton && (
          <IconButton
            ref={menuButtonRef}
            icon={Menu}
            label="Open navigation"
            tone="surface"
            size={40}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={onOpenMenu}
          />
        )}
        <div className="min-w-0">
          <h1 className="text-page-title text-ink-900">{title}</h1>
          <p className="text-page-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="flex w-full items-center gap-3 lg:w-auto">
        <form role="search" className="relative min-w-0 flex-1 lg:w-80 lg:flex-none" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="global-search" className="sr-only">
            Search
          </label>
          <Search aria-hidden size={18} strokeWidth={1.75} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-600" />
          <input
            id="global-search"
            type="search"
            placeholder={wide ? SEARCH_PLACEHOLDER : SEARCH_PLACEHOLDER_SHORT}
            className="h-11 w-full rounded-full border border-transparent bg-surface pl-11 pr-4 text-body text-ink-900 placeholder:text-muted focus-visible:border-brand-600"
          />
        </form>
        <IconButton icon={Bell} label="Notifications: none" tone="surface" size={40} />
        <div className="flex shrink-0 items-center gap-2.5">
          <span aria-hidden className="inline-flex size-10 items-center justify-center rounded-full bg-brand-100 text-body font-semibold text-chip-ink">
            WU
          </span>
          <div className="hidden leading-tight xl:block">
            <p className="text-body font-medium text-ink-900">Workspace user</p>
            <p className="text-caption text-muted">Local MVP, no sign-in</p>
          </div>
          <span className="sr-only xl:hidden">Workspace user, local MVP, no sign-in</span>
        </div>
      </div>
    </header>
  );
});
