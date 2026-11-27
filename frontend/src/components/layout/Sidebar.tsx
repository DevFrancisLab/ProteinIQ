import { Info, Sprout, X } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

import { cx } from "../../lib/cx";
import { helpCardGradient } from "../../styles/tokens";
import { Button, IconButton } from "../ui/Button";
import { navItemClass } from "./navItemClass";
import { mainNav, otherNav, type NavEntry } from "./navigation";

export function LogoTile() {
  return (
    <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-brand-600 text-white">
      <Sprout size={18} strokeWidth={2} />
    </span>
  );
}

export function NavItem({ entry, compact = false, onNavigate }: { entry: NavEntry; compact?: boolean; onNavigate?: () => void }) {
  const Icon = entry.icon;
  return (
    <NavLink
      to={entry.to}
      onClick={onNavigate}
      aria-label={compact ? entry.label : undefined}
      title={compact ? entry.label : undefined}
      className={({ isActive }) => navItemClass(isActive, compact)}
    >
      {({ isActive }) => (
        <>
          <Icon aria-hidden size={18} strokeWidth={1.75} className={isActive ? "text-brand-600" : undefined} />
          {!compact && <span className="truncate">{entry.label}</span>}
        </>
      )}
    </NavLink>
  );
}

function NavGroup({ label, entries, compact, onNavigate }: { label: string; entries: NavEntry[]; compact?: boolean; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-1">
      <p className={cx("mb-1 text-caption text-muted", compact ? "sr-only" : "px-3")}>{label}</p>
      <ul className={cx("flex flex-col gap-1", compact && "items-center")}>
        {entries.map((e) => (
          <li key={e.to}>
            <NavItem entry={e} compact={compact} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Need help?" slot from the reference, used as the data notice (design-system §6). */
export function DataNoticeCard({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="rounded-[16px] p-4" style={{ background: `linear-gradient(160deg, ${helpCardGradient.from}, ${helpCardGradient.to})` }}>
      <p className="text-body font-semibold text-ink-900">Data notice</p>
      <p className="mt-1 text-caption text-ink-700">
        Results may use synthetic development data. Check the data label on every estimate.
      </p>
      <Button
        fullWidth
        className="mt-3"
        onClick={() => {
          onNavigate?.();
          navigate("/research");
        }}
      >
        Data sources
      </Button>
    </div>
  );
}

export interface SidebarProps {
  variant: "full" | "rail" | "drawer";
  onClose?: () => void;
}

export function Sidebar({ variant, onClose }: SidebarProps) {
  const compact = variant === "rail";
  const navigate = useNavigate();
  return (
    <div
      className={cx(
        "flex h-full flex-col overflow-y-auto rounded-sidebar bg-surface shadow-card",
        compact ? "w-[72px] items-center px-3 py-5" : "w-60 px-4 py-6",
      )}
    >
      <div className={cx("mb-6 flex items-center", compact ? "justify-center" : "justify-between gap-2 px-2")}>
        <NavLink to="/styleguide" className="flex items-center gap-2.5 rounded-[10px] focus-visible:shadow-[var(--shadow-focus)]" aria-label="ProteinIQ home">
          <LogoTile />
          {!compact && <span className="text-[18px] font-semibold text-ink-900">ProteinIQ</span>}
        </NavLink>
        {variant === "drawer" && <IconButton icon={X} label="Close navigation" onClick={onClose} tone="canvas" />}
      </div>
      <nav aria-label="Primary" className="flex flex-col gap-6">
        <NavGroup label="Main" entries={mainNav} compact={compact} onNavigate={onClose} />
        <NavGroup label="Other" entries={otherNav} compact={compact} onNavigate={onClose} />
      </nav>
      <div className="mt-auto pt-6">
        {compact ? (
          <IconButton icon={Info} label="Data notice: results may use synthetic data. Open data sources." tone="canvas" size={40} onClick={() => navigate("/research")} />
        ) : (
          <DataNoticeCard onNavigate={onClose} />
        )}
      </div>
    </div>
  );
}
