import { useEffect, useState } from "react";
import { ArrowRight, Beaker, Database, Lightbulb, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { AppShell } from "../../components/layout/AppShell";
import { DataTypeBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { CardSkeleton, EmptyState, ErrorMessage } from "../../components/ui/States";
import { pct } from "../../lib/format";
import { ApiError, api } from "../../services/api";
import type { AnalysisHistoryItem, DashboardSummary, ProductIdea, ResearchSummary } from "../../types/api";

interface WorkspaceData {
  dashboard: DashboardSummary;
  research: ResearchSummary;
  products: ProductIdea[];
  analyses: AnalysisHistoryItem[];
}

const links = [
  { to: "/ideas", label: "Manage product ideas", icon: Lightbulb },
  { to: "/research", label: "Review consumer research", icon: Users },
  { to: "/studio", label: "Compare product concepts", icon: Beaker },
];

export default function WorkspacePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setError(null);
    Promise.all([api.dashboard(), api.researchSummary(), api.listProducts(), api.history()])
      .then(([dashboard, research, products, history]) => {
        if (active) setData({ dashboard, research, products: products.results, analyses: history.results });
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof ApiError ? reason.message : "Could not load the workspace.");
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <AppShell title="Workspace" subtitle="Your product concepts, research coverage, and next steps in one place.">
      {error ? (
        <ErrorMessage title="Workspace data is unavailable" message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : !data ? (
        <CardSkeleton label="Loading workspace" />
      ) : (
        <div className="flex flex-col gap-5">
          <section aria-label="Workspace overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Product ideas", value: data.products.length, caption: "Saved in your workspace", to: "/ideas", icon: Lightbulb },
              { label: "Research datasets", value: data.dashboard.datasets, caption: `${data.dashboard.choice_tasks.toLocaleString()} choice tasks`, to: "/research", icon: Database },
              { label: "Respondents", value: data.dashboard.respondents.toLocaleString(), caption: "Across available datasets", to: "/research", icon: Users },
              { label: "Analyses", value: data.dashboard.analysis_runs, caption: "Saved concept comparisons", to: "/insights", icon: Beaker },
            ].map(({ label, value, caption, to, icon: Icon }) => (
              <Link key={label} to={to} className="rounded-card bg-surface p-5 shadow-card focus-visible:shadow-[var(--shadow-focus)]">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-caption font-medium text-muted">{label}</p>
                  <Icon aria-hidden size={18} className="text-brand-700" />
                </div>
                <p className="mt-3 text-[28px] font-semibold leading-none text-ink-900">{value}</p>
                <p className="mt-2 text-caption text-muted">{caption}</p>
              </Link>
            ))}
          </section>

          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <CardHeader title="Research readiness" subtitle="Check the current dataset and active model." />
              {data.research.active_model ? (
                <div className="flex flex-col gap-3">
                  <p className="text-body text-ink-700">
                    Active model: <strong className="font-semibold text-ink-900">{data.research.active_model.version}</strong>
                  </p>
                  <DataTypeBadge kind={data.research.active_model.data_type} />
                  <p className="text-caption text-muted">
                    {data.research.coverage.respondents_all_datasets.toLocaleString()} respondents across{" "}
                    {data.research.datasets.length} dataset{data.research.datasets.length === 1 ? "" : "s"}.
                  </p>
                </div>
              ) : (
                <EmptyState message="Import a consumer research dataset and check its training readiness." actionLabel="Open consumer research" onAction={() => navigate("/research")} />
              )}
              {data.research.training_readiness.checks.length > 0 && (
                <ul className="mt-4 flex flex-col gap-2">
                  {data.research.training_readiness.checks.map((check) => (
                    <li key={check.name} className="flex items-start gap-2 text-caption text-ink-700">
                      <span aria-hidden className={check.passed ? "text-chip-ink" : "text-accent-red"}>{check.passed ? "✓" : "!"}</span>
                      {check.message}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Quick actions" subtitle="Continue with a common workspace task." />
              <div className="flex flex-col gap-2">
                {links.map(({ to, label, icon: Icon }) => (
                  <Link key={to} to={to} className="flex items-center justify-between gap-3 rounded-[12px] bg-canvas px-4 py-3 text-body font-medium text-ink-900 hover:bg-line focus-visible:shadow-[var(--shadow-focus)]">
                    <span className="flex items-center gap-3"><Icon aria-hidden size={18} />{label}</span>
                    <ArrowRight aria-hidden size={16} />
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Recent analyses"
              subtitle="Latest saved comparisons from the choice model."
              actions={<Link to="/insights" className="text-caption font-medium text-brand-700 hover:underline">Open AI insights</Link>}
            />
            {data.analyses.length ? (
              <ul className="divide-y divide-line">
                {data.analyses.map((analysis) => (
                  <li key={analysis.analysis_id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-body font-medium text-ink-900">
                        {analysis.top_concept} · {pct(analysis.top_probability)} estimated choice
                      </p>
                      <p className="mt-1 text-caption text-muted">
                        {analysis.concept_names.join(" vs ")} · {new Date(analysis.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <DataTypeBadge kind={analysis.data_type} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState message="No comparisons yet. Create concepts in the product studio to see results here." actionLabel="Open product studio" onAction={() => navigate("/studio")} />
            )}
          </Card>

          <div className="flex justify-end">
            <Button variant="secondary" icon={ArrowRight} onClick={() => setReloadKey((key) => key + 1)}>Refresh workspace</Button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
