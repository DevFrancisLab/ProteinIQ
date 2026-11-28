import { FlaskConical } from "lucide-react";

import type { DataSource } from "../../types/api";

/**
 * Prominent, non-dismissible warning shown whenever estimates come from a model trained on synthetic data
 * (PRODUCT_REQUIREMENTS DH-2).
 */
export function SyntheticBanner({ source }: { source: DataSource }) {
  if (source.data_type !== "synthetic") return null;
  return (
    <div
      role="note"
      aria-label="Synthetic data warning"
      data-testid="synthetic-banner"
      className="flex items-start gap-3 rounded-card border-2 border-accent-purple bg-accent-purple-bg p-4 sm:p-5"
    >
      <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-purple text-white">
        <FlaskConical size={20} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="text-[16px] font-semibold text-ink-900">Synthetic data: these are not real consumer results</p>
        <p className="mt-1 text-body text-ink-700">
          The model was trained on <strong className="font-semibold text-ink-900">{source.dataset_name}</strong>, {source.n_respondents} simulated respondents
          generated from assumed preferences. Use it to see how ProteinIQ works, not to make product decisions. Import real survey responses to get
          evidence.
        </p>
      </div>
    </div>
  );
}
