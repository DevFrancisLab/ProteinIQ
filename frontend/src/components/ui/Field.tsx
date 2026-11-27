import { ChevronDown } from "lucide-react";
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

import { cx } from "../../lib/cx";

interface FieldShellProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}

/** Label above the control, hint and error below (design-system §5, Inputs). */
function FieldShell({ id, label, hint, error, children }: FieldShellProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-body font-medium text-ink-900">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="text-caption font-medium text-accent-red">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-msg`} className="text-caption text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

const controlBase =
  "h-11 w-full min-w-0 rounded-full border bg-surface px-4 text-body text-ink-900 placeholder:text-muted " +
  "motion-fade focus-visible:border-brand-600 focus-visible:shadow-[var(--shadow-focus)] " +
  "disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-400";

const borderFor = (error?: string) => (error ? "border-accent-red" : "border-line hover:border-brand-200");

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: string;
  hint?: ReactNode;
  error?: string;
  prefix?: string;
  suffix?: string;
}

export function TextField({ label, hint, error, prefix, suffix, className, ...rest }: TextFieldProps) {
  const id = useId();
  const describedBy = hint || error ? `${id}-msg` : undefined;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="relative">
        {prefix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-body text-ink-700">
            {prefix}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cx(controlBase, borderFor(error), prefix && "pl-14", suffix && "pr-16", className)}
          {...rest}
        />
        {suffix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-body text-ink-700">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> {
  label: string;
  options: SelectOption[];
  hint?: ReactNode;
  error?: string;
}

export function SelectField({ label, options, hint, error, className, ...rest }: SelectFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? `${id}-msg` : undefined}
          className={cx(controlBase, borderFor(error), "appearance-none pr-10", className)}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-600" />
      </div>
    </FieldShell>
  );
}

/** Small pill select for card headers ("Monthly ▾"). Needs an accessible label. */
export function PillSelect({ label, options, value, onChange }: { label: string; options: SelectOption[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 appearance-none rounded-full border border-line bg-surface pl-3 pr-7 text-caption font-medium text-ink-700 focus-visible:shadow-[var(--shadow-focus)]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-600" />
    </div>
  );
}

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  hint?: ReactNode;
}

export function Slider({ label, value, min, max, step = 1, onChange, format = String, hint }: SliderProps) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-body font-medium text-ink-900">
          {label}
        </label>
        <output htmlFor={id} className="text-body font-semibold tabular-nums text-ink-900">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        aria-describedby={hint ? `${id}-msg` : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full accent-[var(--color-primary)]"
        style={{ background: `linear-gradient(to right, var(--color-primary) ${pct}%, var(--color-line) ${pct}%)` }}
      />
      <div className="flex justify-between text-caption text-muted" aria-hidden>
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
      {hint && (
        <p id={`${id}-msg`} className="text-caption text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Toggle({ label, checked, onChange, description }: { label: string; checked: boolean; onChange: (v: boolean) => void; description?: string }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <span id={`${id}-label`} className="text-body font-medium text-ink-900">
          {label}
        </span>
        {description && (
          <p id={`${id}-desc`} className="text-caption text-muted">
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full motion-fade focus-visible:shadow-[var(--shadow-focus)]",
          checked ? "bg-primary" : "bg-frame",
        )}
      >
        <span
          aria-hidden
          className={cx("inline-block size-5 rounded-full bg-white shadow-card motion-fade", checked ? "translate-x-[22px]" : "translate-x-0.5")}
        />
      </button>
    </div>
  );
}
