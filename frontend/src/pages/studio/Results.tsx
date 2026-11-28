import { ArrowDownRight, ArrowUpRight, CircleHelp, Lightbulb, Minus } from "lucide-react";

import { ChartCard } from "../../components/charts/ChartCard";
import { HatchedBars } from "../../components/charts/HatchedBars";
import { DataTypeBadge } from "../../components/ui/Badge";
import { Card, CardHeader } from "../../components/ui/Card";
import { DataTable } from "../../components/ui/DataTable";
import { ATTRIBUTE_LABELS, kes, levelLabel, pct } from "../../lib/format";
import type { CompareResponse, ConceptMetadata, Evaluation, FieldChoice } from "../../types/api";
import { SyntheticBanner } from "./SyntheticBanner";

const MODEL_LABELS: Record<string, string> = {
  clogit: "ProteinIQ choice model",
  binary_logistic_comparison: "Simple logistic regression (comparison)",
  baseline_frequency: "Baseline: past answer frequency",
  baseline_uniform: "Baseline: equal chance",
};

function choiceMap(meta: ConceptMetadata): Record<string, FieldChoice[]> {
  return { flavour: meta.flavour, texture: meta.texture, pack_size_g: meta.pack_size_g };
}

function ChoiceShares({ result }: { result: CompareResponse }) {
  const rows = [
    ...result.results.map((r) => ({ label: r.name, value: r.choice_probability })),
    { label: "None of these", value: result.none_probability },
  ];
  const leader = [...result.results].sort((a, b) => b.choice_probability - a.choice_probability)[0];
  const summary =
    `Estimated choice shares in the survey task: ` +
    rows.map((r) => `${r.label} ${pct(r.value)}`).join(", ") +
    `. ${leader.name} has the highest estimated share.`;
  return (
    <ChartCard
      title="Estimated choice share"
      subtitle="Share of survey choices each option would win against the others. Not a sales forecast."
      summary={summary}
      table={{
        columns: [
          { key: "label", header: "Option" },
          { key: "value", header: "Estimated share", align: "right", render: (r) => pct(r.value) },
        ],
        rows,
        rowKey: (r) => r.label,
      }}
    >
      <HatchedBars data={rows.map((r) => ({ label: r.label, value: r.value * 100 }))} />
      <p className="mt-3 text-caption text-muted">Rounded to whole percentages, so the total may differ from 100% by a point.</p>
    </ChartCard>
  );
}

function Drivers({ result, meta }: { result: CompareResponse; meta: ConceptMetadata }) {
  const choices = choiceMap(meta);
  const refs = result.part_worths.filter((p) => p.reference);
  const refText = refs
    .filter((p) => p.attribute !== "price_per_100g_kes")
    .map((p) => levelLabel(p.attribute, p.level, choices))
    .concat(refs.filter((p) => p.attribute === "price_per_100g_kes").map((p) => `${kes(Number(p.level))} per 100 g`))
    .join(", ");
  return (
    <Card>
      <CardHeader
        title="What drives each estimate"
        subtitle={`Effect of each attribute on the appeal score, compared with a reference product (${refText}). Positive raises the share; negative lowers it.`}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        {result.results.map((r) => (
          <div key={r.name} className="min-w-0">
            <h4 className="mb-2 text-body font-semibold text-ink-900">
              {r.name} <span className="font-normal text-muted">· {pct(r.choice_probability)}</span>
            </h4>
            <DataTable
              caption={`Drivers for ${r.name}`}
              columns={[
                { key: "attribute", header: "Attribute", render: (c) => ATTRIBUTE_LABELS[c.attribute] ?? c.attribute },
                { key: "level", header: "Level", render: (c) => levelLabel(c.attribute, c.level, choices) },
                {
                  key: "utility",
                  header: "Effect",
                  align: "right",
                  render: (c) => {
                    const v = c.utility;
                    const Icon = Math.abs(v) < 0.005 ? Minus : v > 0 ? ArrowUpRight : ArrowDownRight;
                    const word = Math.abs(v) < 0.005 ? "None" : v > 0 ? "Raises" : "Lowers";
                    return (
                      <span className={v > 0.005 ? "text-chip-ink" : v < -0.005 ? "text-accent-red" : "text-muted"}>
                        <Icon aria-hidden size={12} className="mr-0.5 inline" />
                        {word} {v > 0 ? "+" : ""}
                        {v.toFixed(2)}
                      </span>
                    );
                  },
                },
              ]}
              rows={r.contributions}
              rowKey={(c) => c.attribute}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

function Importance({ result }: { result: CompareResponse }) {
  const rows = [...result.attribute_importance]
    .sort((a, b) => b.importance_pct - a.importance_pct)
    .map((a) => ({ label: ATTRIBUTE_LABELS[a.attribute] ?? a.attribute, value: a.importance_pct }));
  return (
    <ChartCard
      title="Attribute importance"
      subtitle="How much each attribute can move choices across the levels tested."
      summary={`Attribute importance: ${rows.map((r) => `${r.label} ${Math.round(r.value)}%`).join(", ")}.`}
      table={{
        columns: [
          { key: "label", header: "Attribute" },
          { key: "value", header: "Importance", align: "right", render: (r) => `${Math.round(r.value)}%` },
        ],
        rows,
        rowKey: (r) => r.label,
      }}
    >
      <HatchedBars data={rows} />
    </ChartCard>
  );
}

function splitText(e: Evaluation): string {
  const s = e.split;
  return s.method === "grouped_holdout"
    ? `Tested on ${s.test_respondents} respondents the model never saw (${s.test_tasks} choices); trained on ${s.train_respondents}.`
    : `${s.folds}-fold cross-validation by respondent across ${s.respondents} respondents.`;
}

function EvaluationCard({ result }: { result: CompareResponse }) {
  const order = ["clogit", "binary_logistic_comparison", "baseline_frequency", "baseline_uniform"];
  const rows = order.filter((k) => result.evaluation.metrics[k]).map((k) => ({ key: k, ...result.evaluation.metrics[k] }));
  return (
    <Card>
      <CardHeader title="How well the model predicts" subtitle={splitText(result.evaluation)} />
      <DataTable
        caption="Held-out evaluation against baselines"
        columns={[
          { key: "key", header: "Model", render: (r) => MODEL_LABELS[r.key] ?? r.key },
          { key: "top1_accuracy", header: "Picks the actual choice", align: "right", render: (r) => pct(r.top1_accuracy) },
          { key: "log_loss", header: "Log-loss (lower is better)", align: "right", render: (r) => r.log_loss.toFixed(3) },
        ]}
        rows={rows}
        rowKey={(r) => r.key}
      />
      <p className="mt-3 text-caption text-muted">
        The baselines show what you get without a model; the choice model should beat them. Measured on{" "}
        {result.data_source.data_type === "synthetic" ? "synthetic" : "survey"} data, so it shows how well the method works, not how the market will behave.
      </p>
    </Card>
  );
}

function Uncertainty({ result }: { result: CompareResponse }) {
  const ranked = [...result.results].sort((a, b) => b.choice_probability - a.choice_probability);
  const gap = ranked.length > 1 ? ranked[0].choice_probability - ranked[1].choice_probability : 1;
  const n = result.data_source.n_respondents;
  return (
    <Card>
      <CardHeader title="How sure is this?" />
      <ul className="flex list-disc flex-col gap-2 pl-5 text-body text-ink-700">
        <li>
          These are estimates from {n} {result.data_source.data_type === "synthetic" ? "simulated" : "surveyed"} respondents. A different sample would give somewhat
          different numbers.
        </li>
        <li>
          {gap < 0.05
            ? `${ranked[0].name} and ${ranked[1].name} are within ${Math.round(gap * 100)} points of each other. Treat them as tied.`
            : `${ranked[0].name} leads by ${Math.round(gap * 100)} points. Small gaps can change with more respondents.`}
        </li>
        <li>Shares describe choices in a survey task. People may act differently in a shop, so this does not predict purchases or sales.</li>
        <li>Confidence intervals are not calculated yet.</li>
      </ul>
    </Card>
  );
}

function evidenceText(ev: Record<string, unknown>): string {
  return Object.entries(ev)
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "number" ? (Math.abs(v) < 1 ? v.toFixed(2) : v.toFixed(1)) : String(v)}`)
    .join(" · ");
}

function Recommendations({ result }: { result: CompareResponse }) {
  return (
    <Card>
      <CardHeader title="Suggested next experiment" subtitle="Rule-based, from the model output. No AI-written text." />
      <ol className="flex flex-col gap-3">
        {result.recommendations.map((r) => (
          <li key={r.rule} className="flex gap-3 rounded-[12px] bg-canvas p-3">
            <Lightbulb aria-hidden size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <div className="min-w-0">
              <p className="text-body text-ink-900">{r.text}</p>
              <p className="mt-1 text-caption text-muted">Based on {evidenceText(r.evidence)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Caveats({ result }: { result: CompareResponse }) {
  return (
    <Card>
      <CardHeader title="Limitations" subtitle={`Model ${result.model_version} · ${result.model_type}`} />
      <ul className="flex flex-col gap-2">
        {result.caveats.map((c) => (
          <li key={c} className="flex gap-2 text-body text-ink-700">
            <CircleHelp aria-hidden size={16} className="mt-0.5 shrink-0 text-ink-400" />
            {c}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Results({ result, meta }: { result: CompareResponse; meta: ConceptMetadata }) {
  return (
    <section aria-labelledby="results-title" className="flex flex-col gap-6" data-testid="results">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="results-title" className="text-[20px] font-semibold text-ink-900">
          Analysis results
        </h2>
        <DataTypeBadge kind="estimate" />
        <DataTypeBadge kind={result.data_source.data_type === "real" ? "real" : result.data_source.data_type === "published" ? "published" : "synthetic"} />
      </div>
      <SyntheticBanner source={result.data_source} />
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ChoiceShares result={result} />
        </div>
        <div className="xl:col-span-5">
          <Importance result={result} />
        </div>
      </div>
      <Drivers result={result} meta={meta} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Uncertainty result={result} />
        <Recommendations result={result} />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <EvaluationCard result={result} />
        <Caveats result={result} />
      </div>
    </section>
  );
}
