import { Loader2, type LucideIcon } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { cx } from "../../lib/cx";

type Variant = "primary" | "secondary";

const base =
  "inline-flex h-10 items-center justify-center gap-2 rounded-button px-4 text-body font-medium " +
  "motion-fade disabled:cursor-not-allowed disabled:opacity-50 focus-visible:shadow-[var(--shadow-focus)]";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover active:bg-primary-hover",
  secondary: "border border-line bg-surface text-ink-900 hover:bg-canvas",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", icon: Icon, loading = false, fullWidth, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(base, variants[variant], fullWidth && "w-full", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <Loader2 aria-hidden size={18} strokeWidth={1.75} className="animate-spin" />
      ) : (
        Icon && <Icon aria-hidden size={18} strokeWidth={1.75} />
      )}
      {children}
    </button>
  );
});

type IconButtonSize = 28 | 32 | 40;

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  size?: IconButtonSize;
  tone?: "ghost" | "canvas" | "surface";
}

const sizeClass: Record<IconButtonSize, string> = { 28: "size-7", 32: "size-8", 40: "size-10" };
const toneClass = {
  ghost: "bg-transparent hover:bg-canvas",
  canvas: "bg-canvas hover:bg-line",
  surface: "bg-surface hover:bg-canvas",
};

/** Round icon-only button. ``label`` becomes the accessible name. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, size = 32, tone = "ghost", className, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full text-ink-600 motion-fade",
        "focus-visible:shadow-[var(--shadow-focus)] disabled:opacity-50",
        sizeClass[size],
        toneClass[tone],
        className,
      )}
      {...rest}
    >
      <Icon aria-hidden size={size === 28 ? 16 : 18} strokeWidth={1.75} />
    </button>
  );
});
