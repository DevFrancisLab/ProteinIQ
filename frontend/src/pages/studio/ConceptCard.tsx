import { AlertTriangle, Copy, Info, Save, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button, IconButton } from "../../components/ui/Button";
import { SelectField, TextField } from "../../components/ui/Field";
import { cx } from "../../lib/cx";
import { kes, pricePer100g, priceInTestedRange } from "../../lib/format";
import type { FieldErrors } from "../../services/api";
import type { ConceptInput, ConceptMetadata, SupportedLevels } from "../../types/api";

export type Draft = Omit<ConceptInput, "product_idea">;

export interface ConceptCardProps {
  draft: Draft;
  meta: ConceptMetadata;
  levels?: SupportedLevels;
  untested: string[];
  saved: boolean;
  dirty: boolean;
  saving: boolean;
  errors: FieldErrors;
  selected: boolean;
  selectDisabledReason?: string;
  onChange: (d: Draft) => void;
  onSave: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onToggleSelect: (v: boolean) => void;
}

export function ConceptCard(p: ConceptCardProps) {
  const { draft, meta, levels } = p;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => p.onChange({ ...draft, [k]: v });
  const per100 = pricePer100g(draft.price_kes, draft.pack_size_g);
  const inRange = priceInTestedRange(per100, levels);
  const [confirming, setConfirming] = useState(false);
  const id = `concept-${draft.name}`;

  return (
    <section
      aria-label={`Concept ${draft.name || "(unnamed)"}`}
      className={cx("flex min-w-0 flex-col gap-4 rounded-card bg-surface p-5 shadow-card ring-2", p.selected ? "ring-brand-600" : "ring-transparent")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 text-body font-medium text-ink-900" title={p.selectDisabledReason}>
          <input
            type="checkbox"
            className="size-4 accent-[var(--color-primary)]"
            checked={p.selected}
            disabled={!p.selected && !!p.selectDisabledReason}
            onChange={(e) => p.onToggleSelect(e.target.checked)}
            aria-describedby={p.selectDisabledReason ? `${id}-sel` : undefined}
          />
          Compare
        </label>
        {!p.selected && p.selectDisabledReason && (
          <span id={`${id}-sel`} className="text-caption text-muted">
            {p.selectDisabledReason}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {p.saved && <IconButton icon={Copy} label={`Duplicate ${draft.name}`} onClick={p.onDuplicate} tone="canvas" />}
          <IconButton icon={Trash2} label={`Delete ${draft.name}`} onClick={() => setConfirming(true)} tone="canvas" />
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-label="Confirm delete" className="flex flex-wrap items-center gap-3 rounded-[12px] bg-accent-red-bg p-3">
          <p className="flex-1 text-body text-ink-900">Delete this concept? Past analyses keep their copy.</p>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Keep
          </Button>
          <Button
            className="bg-accent-red hover:bg-accent-red"
            onClick={() => {
              setConfirming(false);
              p.onDelete();
            }}
          >
            Delete
          </Button>
        </div>
      )}

      <TextField label="Concept name" value={draft.name} maxLength={120} onChange={(e) => set("name", e.target.value)} error={p.errors.name?.[0]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Flavour"
          value={draft.flavour}
          onChange={(e) => set("flavour", e.target.value as Draft["flavour"])}
          options={meta.flavour.map((c) => ({ value: String(c.value), label: c.display_name }))}
          error={p.errors.flavour?.[0]}
        />
        <SelectField
          label="Texture"
          value={draft.texture}
          onChange={(e) => set("texture", e.target.value as Draft["texture"])}
          options={meta.texture.map((c) => ({ value: String(c.value), label: c.display_name }))}
          error={p.errors.texture?.[0]}
        />
        <SelectField
          label="Pack size"
          value={String(draft.pack_size_g)}
          onChange={(e) => set("pack_size_g", Number(e.target.value) as Draft["pack_size_g"])}
          options={meta.pack_size_g.map((c) => ({ value: String(c.value), label: c.display_name }))}
          error={p.errors.pack_size_g?.[0]}
        />
        <TextField
          label="Pack price"
          type="number"
          inputMode="numeric"
          prefix="KES"
          min={meta.price_kes.min}
          max={meta.price_kes.max}
          value={Number.isFinite(draft.price_kes) ? draft.price_kes : ""}
          onChange={(e) => set("price_kes", e.target.value === "" ? NaN : Number(e.target.value))}
          error={p.errors.price_kes?.[0]}
          hint={Number.isFinite(per100) ? `${kes(per100)} per 100 g` : undefined}
        />
      </div>
      {levels && Number.isFinite(per100) && !inRange && (
        <p className="flex items-start gap-2 rounded-[12px] bg-canvas p-3 text-caption text-warning-ink">
          <AlertTriangle aria-hidden size={16} className="mt-px shrink-0" />
          <span>
            {kes(per100)} per 100 g is outside the tested range ({kes(levels.price_per_100g_kes.min)}–{kes(levels.price_per_100g_kes.max)} per 100 g). You can save
            it, but it can't be analysed.
          </span>
        </p>
      )}
      <TextField
        label="Preparation time"
        type="number"
        inputMode="numeric"
        suffix="min"
        min={meta.prep_time_min.min}
        max={meta.prep_time_min.max}
        value={Number.isFinite(draft.prep_time_min) ? draft.prep_time_min : ""}
        onChange={(e) => set("prep_time_min", e.target.value === "" ? NaN : Number(e.target.value))}
        error={p.errors.prep_time_min?.[0]}
        hint={
          p.untested.includes("prep_time_min") ? (
            <span className="inline-flex items-center gap-1">
              <Info aria-hidden size={12} /> Not tested in the survey, so it doesn't change the estimate.
            </span>
          ) : undefined
        }
      />
      {p.errors.non_field && <p className="text-caption font-medium text-accent-red">{p.errors.non_field[0]}</p>}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {p.saved && !p.dirty && <span className="text-caption text-muted">Saved</span>}
        {p.dirty && <span className="text-caption text-warning-ink">Unsaved changes</span>}
        <Button icon={Save} variant={p.saved && !p.dirty ? "secondary" : "primary"} loading={p.saving} disabled={p.saved && !p.dirty} onClick={p.onSave}>
          {p.saved ? "Save changes" : "Save concept"}
        </Button>
      </div>
    </section>
  );
}
