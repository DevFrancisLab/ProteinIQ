import { AlertCircle, FlaskConical, Inbox, RotateCw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cx } from "../../lib/cx";
import { Button } from "./Button";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded-[8px] bg-canvas", className)} />;
}

/** Card-shaped loading placeholder with an accessible status. */
export function CardSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-5 w-2/5" />
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export interface EmptyStateProps {
  icon?: LucideIcon;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** One line of guidance plus a primary action (design-system §5). */
export function EmptyState({ icon: Icon = Inbox, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <span aria-hidden className="inline-flex size-10 items-center justify-center rounded-full bg-canvas text-ink-600">
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <p className="max-w-sm text-body text-ink-700">{message}</p>
      {actionLabel && onAction && <Button onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}

export function ErrorMessage({ title, message, onRetry }: { title: string; message: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-[12px] bg-accent-red-bg p-4">
      <AlertCircle aria-hidden size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent-red" />
      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold text-accent-red">{title}</p>
        <div className="text-body text-ink-700">{message}</div>
      </div>
      {onRetry && (
        <Button variant="secondary" icon={RotateCw} onClick={onRetry} className="shrink-0">
          Retry
        </Button>
      )}
    </div>
  );
}

/** Persistent notice shown beside estimates trained on synthetic data. */
export function SyntheticDataNotice({ children }: { children?: ReactNode }) {
  return (
    <div role="note" className="flex items-start gap-3 rounded-[12px] border border-line bg-accent-purple-bg p-4">
      <FlaskConical aria-hidden size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent-purple" />
      <div className="text-body text-ink-700">
        <p className="font-semibold text-ink-900">Synthetic data</p>
        {children ?? "These results come from generated development data. They demonstrate the method and are not consumer findings."}
      </div>
    </div>
  );
}
