import {
  Beaker,
  ChevronRight,
  ClipboardList,
  FileUp,
  FlaskConical,
  Lightbulb,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { ChartCard } from "../../components/charts/ChartCard";
import { ColumnChart } from "../../components/charts/ColumnChart";
import { DonutChart } from "../../components/charts/DonutChart";
import { HatchedBars } from "../../components/charts/HatchedBars";
import { TrendAreaChart } from "../../components/charts/TrendAreaChart";
import { AppShell } from "../../components/layout/AppShell";
import { mainNav } from "../../components/layout/navigation";
import { LogoTile, Sidebar } from "../../components/layout/Sidebar";
import { navItemClass } from "../../components/layout/navItemClass";
import { Badge, DataTypeBadge, FitLabel, TrendChip } from "../../components/ui/Badge";
import { Button, IconButton } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { DataTable } from "../../components/ui/DataTable";
import { PillSelect, SelectField, Slider, TextField, Toggle } from "../../components/ui/Field";
import { KpiCard } from "../../components/ui/KpiCard";
import { CardSkeleton, EmptyState, ErrorMessage, SyntheticDataNotice } from "../../components/ui/States";
import { cx } from "../../lib/cx";
import { useLayoutMode } from "../../lib/hooks";
import { colourTokens, focusRing, radii, semanticTokens, shadows, typeScale } from "../../styles/tokens";
import { audit, contrastPairs } from "./contrastAudit";
import {
  SAMPLE_NOTICE,
  sampleAgeBands,
  sampleChoicesByOption,
  sampleMealUse,
  sampleResponsesByWeek,
  sampleTableRows,
} from "./sampleData";

const sections = [
  ["colours", "Colour"],
  ["typography", "Typography"],
  ["shape", "Shape and depth"],
  ["buttons", "Buttons"],
  ["inputs", "Inputs"],
  ["badges", "Badges"],
  ["cards", "Cards"],
  ["navigation", "Navigation"],
  ["tables", "Tables"],
  ["charts", "Charts"],
  ["states", "States"],
  ["accessibility", "Accessibility"],
  ["responsive", "Responsive"],
] as const;

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-6">
      <h2 id={`${id}-h`} className="text-[20px] font-semibold text-ink-900">
        {title}
      </h2>
      {intro && <p className="mt-1 max-w-3xl text-body text-ink-700">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Static preview: `inert` removes it from tab order and the accessibility tree (React 18 has no inert prop). */
function InertPreview({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.setAttribute("inert", "");
  }, []);
  return (
    <div ref={ref} className={className} aria-hidden>
      {children}
    </div>
  );
}

function Spec({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-caption text-muted">{children}</p>;
}

/** Preview switch. The AA-adjusted colours are the application default; "Original specification" is for comparison only. */
function ContrastModeSwitch() {
  const [mode, setMode] = useState<"aa" | "spec">("aa");
  useEffect(() => {
    if (mode === "spec") document.documentElement.dataset.contrast = "spec";
    else delete document.documentElement.dataset.contrast;
    return () => {
      delete document.documentElement.dataset.contrast;
    };
  }, [mode]);
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">Colour preview</legend>
      {(
        [
          ["aa", "Approved (default)"],
          ["spec", "Original specification"],
        ] as const
      ).map(([value, label]) => (
        <label
          key={value}
          className={cx(
            "inline-flex h-9 cursor-pointer items-center rounded-full border px-4 text-body font-medium motion-fade has-[:focus-visible]:shadow-[var(--shadow-focus)]",
            mode === value ? "border-brand-600 bg-brand-50 text-nav-active" : "border-line bg-surface text-ink-700 hover:bg-canvas",
          )}
        >
          <input type="radio" name="contrast-mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="sr-only" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

function Swatch({ token, hex, use }: { token: string; hex: string; use: string }) {
  return (
    <li className="flex min-w-0 items-center gap-3 rounded-[12px] bg-surface p-3 shadow-card">
      <span aria-hidden className="size-12 shrink-0 rounded-[10px] ring-1 ring-inset ring-line" style={{ background: hex }} />
      <div className="min-w-0">
        <p className="text-body font-semibold text-ink-900">--{token}</p>
        <p className="font-mono text-caption text-ink-700">{hex}</p>
        <p className="truncate text-caption text-muted" title={use}>
          {use}
        </p>
      </div>
    </li>
  );
}

function SemanticRolesTable() {
  const hexCell = (hex: string) => (
    <span className="inline-flex items-center gap-2 font-mono text-caption">
      <span aria-hidden className="size-4 rounded-[4px] ring-1 ring-inset ring-line" style={{ background: hex }} />
      {hex}
    </span>
  );
  return (
    <Card className="mt-6">
      <CardHeader title="Semantic roles" subtitle="Components use these for text and interactive states. Palette tokens are unchanged." />
      <DataTable
        caption="Semantic colour roles with original and adopted values"
        columns={[
          { key: "token", header: "Role token", render: (r) => <code className="text-body">--color-{r.token}</code> },
          { key: "role", header: "Used for" },
          { key: "original", header: "Original", render: (r) => hexCell(r.original) },
          { key: "adopted", header: "Adopted (default)", render: (r) => hexCell(r.adopted) },
        ]}
        rows={semanticTokens}
        rowKey={(r) => r.token}
      />
      <Spec>
        Focus ring: originally <code>{focusRing.original}</code>; adopted <code>{focusRing.adopted}</code>.
      </Spec>
    </Card>
  );
}

function InputsDemo() {
  const [price, setPrice] = useState(600);
  const [prep, setPrep] = useState(15);
  const [claim, setClaim] = useState(true);
  const priceError = price < 50 ? "Price must be at least KES 50." : undefined;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title="Text, number and select" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Concept name" placeholder="e.g. Tomato fine 500 g" defaultValue="Tomato fine 500 g" />
          <SelectField
            label="Flavour"
            defaultValue="tomato_onion"
            options={[
              { value: "plain", label: "Plain" },
              { value: "tomato_onion", label: "Tomato and onion" },
              { value: "pilau_spice", label: "Pilau spice" },
            ]}
          />
          <TextField
            label="Pack price"
            type="number"
            inputMode="numeric"
            prefix="KES"
            value={price}
            min={50}
            max={2000}
            onChange={(e) => setPrice(Number(e.target.value))}
            hint="Price for the whole pack."
            error={priceError}
          />
          <TextField label="Target consumer" error="Enter a target consumer." defaultValue="" placeholder="Who is this for?" />
          <TextField label="Main ingredient" disabled defaultValue="Soy protein" hint="Disabled state." />
        </div>
      </Card>
      <Card>
        <CardHeader title="Slider and toggle" />
        <div className="flex flex-col gap-6">
          <Slider label="Preparation time" min={1} max={60} value={prep} onChange={setPrep} format={(v) => `${v} min`} hint="Not tested in the survey, so it does not change estimates." />
          <Toggle label="Show assumption flags" description="Highlight values that are planning inputs." checked={claim} onChange={setClaim} />
          <PillSelectDemo />
        </div>
      </Card>
    </div>
  );
}

function PillSelectDemo() {
  const [v, setV] = useState("weekly");
  return (
    <div>
      <p className="mb-1.5 text-body font-medium text-ink-900">Period pill (card header)</p>
      <PillSelect label="Period" value={v} onChange={setV} options={[{ value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }]} />
    </div>
  );
}

function ChartsGrid() {
  const [period, setPeriod] = useState("weekly");
  const total = sampleAgeBands.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col gap-6">
      <p role="note" className="rounded-[12px] border border-dashed border-frame bg-surface px-4 py-3 text-body text-ink-700">
        <strong className="font-semibold text-ink-900">Sample data. </strong>
        {SAMPLE_NOTICE}
      </p>

      {/* Row 1: four KPI cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Product ideas" value="3" icon={Lightbulb} tone="brand" trend={{ direction: "up", value: "1" }} caption="vs last week" to="/ideas" />
        <KpiCard label="Consumer responses" value="154" icon={Users} tone="teal" trend={{ direction: "up", value: "12%" }} caption="vs last import" to="/research" />
        <KpiCard label="Analyses completed" value="12" icon={Sparkles} tone="purple" trend={{ direction: "flat", value: "0" }} caption="vs last week" to="/insights" />
        <KpiCard label="Rejected rows" value="3" icon={ClipboardList} tone="red" trend={{ direction: "down", value: "2" }} caption="vs last import" to="/research" />
      </div>

      {/* Row 2: 8 + 4 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-8"
          title="Survey responses collected"
          subtitle="Sample values"
          summary="Sample area chart. Collected responses rise from 12 in week 1 to 118 in week 8, against a target that rises from 15 to 120."
          actions={<PillSelect label="Period" value={period} onChange={setPeriod} options={[{ value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }]} />}
          table={{
            columns: [
              { key: "label", header: "Week" },
              { key: "primary", header: "Collected", align: "right" },
              { key: "secondary", header: "Target", align: "right" },
            ],
            rows: sampleResponsesByWeek,
            rowKey: (r) => r.label,
          }}
        >
          <TrendAreaChart data={sampleResponsesByWeek} primaryName="Collected" secondaryName="Target" />
        </ChartCard>
        <ChartCard
          className="lg:col-span-4"
          title="Choices by option"
          subtitle="Sample values"
          summary="Sample column chart. Option A was chosen 412 times, option B 396 times and none 152 times."
          menu={[{ label: "Copy summary", onSelect: () => navigator.clipboard?.writeText("Choices by option (sample)") }]}
          table={{
            columns: [
              { key: "label", header: "Option" },
              { key: "value", header: "Choices", align: "right" },
            ],
            rows: sampleChoicesByOption,
            rowKey: (r) => r.label,
          }}
        >
          <ColumnChart data={sampleChoicesByOption} />
        </ChartCard>
      </div>

      {/* Row 3: 5 + 7 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-5"
          title="Respondents by age band"
          subtitle="Sample values"
          summary={`Sample donut chart of ${total} respondents: ${sampleAgeBands.map((d) => `${d.label} ${d.value}`).join(", ")}.`}
          table={{
            columns: [
              { key: "label", header: "Age band" },
              { key: "value", header: "Respondents", align: "right" },
            ],
            rows: sampleAgeBands,
            rowKey: (r) => r.label,
          }}
        >
          <DonutChart data={sampleAgeBands} centreLabel="Respondents" centreValue={String(total)} />
        </ChartCard>
        <ChartCard
          className="lg:col-span-7"
          title="Planned meal use"
          subtitle="Sample values"
          summary={`Sample bar chart: ${sampleMealUse.map((d) => `${d.label} ${d.value}%`).join(", ")}.`}
          table={{
            columns: [
              { key: "label", header: "Meal" },
              { key: "value", header: "Share", align: "right", render: (r) => `${r.value}%` },
            ],
            rows: sampleMealUse,
            rowKey: (r) => r.label,
          }}
        >
          <HatchedBars data={sampleMealUse} />
        </ChartCard>
      </div>
    </div>
  );
}

function ContrastTable() {
  const rows = contrastPairs.map((p) => ({ ...p, ...audit(p) }));
  const verdict = (ok: boolean, ratio: number) => (
    <span className={cx("inline-flex items-center gap-1 font-medium", ok ? "text-chip-ink" : "text-accent-red")}>
      {ok ? "✓ Pass" : "✕ Fail"} {ratio.toFixed(2)}:1
    </span>
  );
  return (
    <DataTable
      caption="WCAG 2.1 AA contrast: original design-system pairs and the adopted defaults"
      captionVisible
      columns={[
        { key: "use", header: "Pair" },
        {
          key: "sample",
          header: "Sample",
          render: (r) => (
            // Deliberately renders the original (possibly failing) pair; excluded from the axe check for that reason.
            <span className="inline-flex gap-1.5" data-contrast-sample aria-hidden>
              <span className="rounded-[6px] px-2 py-0.5 text-caption font-semibold" style={{ color: r.fg, background: r.bg, boxShadow: "inset 0 0 0 1px #E6E9F0" }}>
                Aa
              </span>
              {r.adopted && (
                <span className="rounded-[6px] px-2 py-0.5 text-caption font-semibold" style={{ color: r.adopted.fg, background: r.adopted.bg, boxShadow: "inset 0 0 0 1px #E6E9F0" }}>
                  Aa
                </span>
              )}
            </span>
          ),
        },
        { key: "threshold", header: "Needs", align: "right", render: (r) => `${r.threshold}:1` },
        { key: "original", header: "Original", render: (r) => verdict(r.originalPasses, r.originalRatio) },
        { key: "adopted", header: "Adopted (default)", render: (r) => verdict(r.adoptedPasses, r.adoptedRatio) },
        { key: "note", header: "Change", render: (r) => r.adopted?.note ?? "None needed" },
      ]}
      rows={rows}
      rowKey={(r) => r.use}
    />
  );
}

function ResponsiveDemo() {
  const mode = useLayoutMode();
  const label = { full: "Full sidebar (≥ 1280 px)", rail: "Icon rail (768–1279 px)", drawer: "Drawer (< 768 px)" }[mode];
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader title="Breakpoints" subtitle={<span aria-live="polite">Current layout: {label}</span>} />
        <DataTable
          caption="Layout at each tested width"
          columns={[
            { key: "width", header: "Width", align: "right" },
            { key: "nav", header: "Navigation" },
            { key: "grid", header: "Content grid" },
          ]}
          rows={[
            { width: "1440 px", nav: "Full sidebar, 240 px", grid: "12 columns: 4 KPIs · 8 + 4 · 5 + 7" },
            { width: "1280 px", nav: "Full sidebar, 240 px", grid: "12 columns: 4 KPIs · 8 + 4 · 5 + 7" },
            { width: "1024 px", nav: "Icon rail, 72 px", grid: "KPIs 2 × 2 · 8 + 4 · 5 + 7" },
            { width: "768 px", nav: "Icon rail, 72 px", grid: "KPIs 2 × 2 · cards stacked" },
            { width: "375 px", nav: "Drawer from menu button", grid: "Single column, no horizontal scroll" },
          ]}
          rowKey={(r) => r.width}
        />
      </Card>
      <Card className="lg:col-span-5">
        <CardHeader title="Grid" subtitle="24 px gaps on a 4 px spacing grid" />
        <div className="grid grid-cols-12 gap-2" aria-hidden>
          {[4, 4, 4, 4].map((_, i) => (
            <div key={`k${i}`} className="col-span-3 h-8 rounded-[6px] bg-brand-100" />
          ))}
          <div className="col-span-8 h-14 rounded-[6px] bg-brand-200" />
          <div className="col-span-4 h-14 rounded-[6px] bg-brand-200" />
          <div className="col-span-5 h-14 rounded-[6px] bg-brand-300" />
          <div className="col-span-7 h-14 rounded-[6px] bg-brand-300" />
        </div>
        <p className="mt-3 text-caption text-muted">Rows: 4 KPI cards (3 columns each) · 8 + 4 · 5 + 7.</p>
      </Card>
    </div>
  );
}

export default function Styleguide() {
  const navId = useId();
  return (
    <AppShell title="Style guide" subtitle="ProteinIQ design tokens and components, built from docs/design/design-system.md.">
      <div className="flex flex-col gap-12 pb-16">
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-card-title text-ink-900">How to review</h2>
              <p className="mt-1 text-body text-ink-700">
                Components use the approved AA-adjusted colours. They replace nine original pairs that fell below the WCAG 2.1 AA
                contrast that §7 requires; the brand palette itself is unchanged. Preview the original specification to compare. See{" "}
                <a href="#accessibility" className="font-medium text-ink-900 underline underline-offset-2">
                  Accessibility
                </a>{" "}
                for the numbers.
              </p>
            </div>
            <ContrastModeSwitch />
          </div>
          <nav aria-labelledby={navId}>
            <h2 id={navId} className="sr-only">
              Style guide sections
            </h2>
            <ul className="flex flex-wrap gap-2">
              {sections.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="inline-flex h-8 items-center rounded-full bg-canvas px-3 text-caption font-medium text-ink-700 hover:bg-brand-50 focus-visible:shadow-[var(--shadow-focus)]">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Card>

        <Section id="colours" title="Colour" intro="Green is the only brand hue. Red, purple and teal appear only as small icon chips or status labels.">
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {colourTokens.map((t) => (
              <Swatch key={t.token} {...t} />
            ))}
          </ul>
          <Spec>Chart segment colours: #0EA766, #0B8A54, #72C8A5, #B9E4D1 (with #0B8A54 labels), #878A8F.</Spec>
          <SemanticRolesTable />
        </Section>

        <Section id="typography" title="Typography" intro="Plus Jakarta Sans 400/500/600/700, falling back to Inter and system-ui. Sentence case everywhere.">
          <Card>
            <ul className="flex flex-col divide-y divide-line">
              {typeScale.map((t) => (
                <li key={t.name} className="grid gap-1 py-4 first:pt-0 last:pb-0 md:grid-cols-[200px_1fr] md:items-baseline">
                  <div>
                    <p className="text-body font-medium text-ink-900">{t.name}</p>
                    <p className="text-caption text-muted">{t.spec}</p>
                  </div>
                  <p className={t.className}>{t.sample}</p>
                </li>
              ))}
            </ul>
          </Card>
        </Section>

        <Section id="shape" title="Shape and depth" intro="Cards rely on white against the canvas, not heavy shadows.">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Radii" />
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {radii.map((r) => (
                  <li key={r.name} className="flex flex-col items-start gap-2">
                    <span aria-hidden className={cx("h-14 w-20 border-2 border-brand-400 bg-brand-50", r.className)} />
                    <span className="text-body font-medium text-ink-900">{r.name}</span>
                    <span className="text-caption text-muted">{r.value}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardHeader title="Depth and spacing" />
              <ul className="grid gap-4 sm:grid-cols-2">
                {shadows.map((s) => (
                  <li key={s.name} className="rounded-[12px] bg-canvas p-4">
                    <div className={cx("h-16 rounded-card bg-surface", s.className)} aria-hidden />
                    <p className="mt-2 text-body font-medium text-ink-900">{s.name}</p>
                    <p className="font-mono text-caption text-ink-700">{s.value}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-end gap-2" aria-hidden>
                {[4, 8, 12, 16, 20, 24].map((n) => (
                  <span key={n} className="flex flex-col items-center gap-1">
                    <span className="block bg-brand-400" style={{ width: n, height: n }} />
                    <span className="text-caption text-muted">{n}</span>
                  </span>
                ))}
              </div>
              <Spec>Spacing steps in px on the 4 px grid. Card gaps 24 px, card padding 20–24 px. Icons: lucide-react, 18 px, 1.75 stroke.</Spec>
            </Card>
          </div>
        </Section>

        <Section id="buttons" title="Buttons" intro="Every button shows a visible focus ring. Tab through this row to check.">
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <Button icon={Sparkles}>Analyze concepts</Button>
              <Button icon={Save} variant="secondary">
                Save concept
              </Button>
              <Button loading>Analyzing…</Button>
              <Button disabled>Disabled</Button>
              <Button variant="secondary" icon={Plus} disabled>
                Add concept
              </Button>
              <IconButton icon={Trash2} label="Delete concept" tone="canvas" />
              <IconButton icon={ChevronRight} label="Open detail" size={28} />
            </div>
            <Spec>Primary 40 px tall, 10 px radius, --color-primary fill (#00844B), hover --color-primary-hover (#006B3D). Secondary white with line border. Ghost: round, icon only.</Spec>
          </Card>
        </Section>

        <Section id="inputs" title="Inputs" intro="Labels are always visible above the field. Errors are written out, not shown by colour alone.">
          <InputsDemo />
        </Section>

        <Section id="badges" title="Badges" intro="Each badge pairs colour with a word and an icon.">
          <Card className="flex flex-col gap-5">
            <div>
              <p className="mb-2 text-body font-medium text-ink-900">Data labels</p>
              <div className="flex flex-wrap gap-2">
                <DataTypeBadge kind="real" />
                <DataTypeBadge kind="published" />
                <DataTypeBadge kind="assumption" />
                <DataTypeBadge kind="synthetic" />
                <DataTypeBadge kind="estimate" />
              </div>
            </div>
            <div>
              <p className="mb-2 text-body font-medium text-ink-900">Trend chips</p>
              <div className="flex flex-wrap gap-2">
                <TrendChip direction="up" value="15%" context="vs last scenario" />
                <TrendChip direction="down" value="4%" context="vs last scenario" />
                <TrendChip direction="flat" value="0%" context="vs last scenario" />
              </div>
            </div>
            <div>
              <p className="mb-2 text-body font-medium text-ink-900">Fit and status</p>
              <div className="flex flex-wrap gap-2">
                <FitLabel fit="strong" />
                <FitLabel fit="weak" />
                <FitLabel fit="poor" />
                <Badge icon={Beaker}>Concept testing</Badge>
                <Badge>Idea</Badge>
              </div>
            </div>
          </Card>
        </Section>

        <Section id="cards" title="Cards" intro="Title on the left, a 32 px round overflow button on the right. KPI cards appear in the chart grid below.">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Soy mince classic"
                subtitle="Updated today"
                menu={[
                  { label: "Rename", onSelect: () => undefined },
                  { label: "Duplicate", onSelect: () => undefined },
                ]}
              />
              <p className="text-body text-ink-700">Card body text at 14 px. Padding is 20 px on small screens and 24 px from 640 px up.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge icon={Beaker}>Concept testing</Badge>
                <DataTypeBadge kind="estimate" />
              </div>
            </Card>
            <KpiCard label="Consumer responses" value="154" icon={Users} tone="teal" trend={{ direction: "up", value: "12%" }} caption="vs last import (sample)" to="/research" />
          </div>
        </Section>

        <Section id="navigation" title="Navigation" intro="The live sidebar is on this page. Resize the window to see the rail and drawer.">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader title="Nav item states" />
              <ul className="flex max-w-60 flex-col gap-1">
                {mainNav.slice(0, 3).map((e, i) => {
                  const Icon = e.icon;
                  return (
                    <li key={e.to}>
                      <span className={navItemClass(i === 2)}>
                        <Icon aria-hidden size={18} strokeWidth={1.75} className={i === 2 ? "text-brand-600" : undefined} />
                        {e.label}
                        {i === 2 && <span className="sr-only"> (active example)</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <Spec>40 px tall, 12 px radius. Active: brand-50 background, --color-nav-active label (#00844B), brand-600 icon. Group labels 12 px.</Spec>
              <div className="mt-4 flex items-center gap-2.5">
                <LogoTile />
                <span className="text-[18px] font-semibold text-ink-900">ProteinIQ</span>
              </div>
              <Spec>Logo tile: 32 px rounded square in brand-600 with a white glyph. Wordmark 18 / 600.</Spec>
            </Card>
            <Card className="lg:col-span-7">
              <CardHeader title="Icon rail (768–1279 px)" />
              <InertPreview className="h-[560px] w-fit rounded-sidebar bg-canvas p-3">
                <Sidebar variant="rail" />
              </InertPreview>
              <Spec>Preview only (not focusable). Labels become accessible names and tooltips.</Spec>
            </Card>
          </div>
        </Section>

        <Section id="tables" title="Tables" intro="Row headers, right-aligned tabular numbers, thin line dividers.">
          <Card>
            <CardHeader title="Research datasets" subtitle="Sample values" />
            <DataTable
              caption="Sample research datasets"
              columns={[
                { key: "dataset", header: "Dataset" },
                { key: "kind", header: "Data type", render: (r) => <DataTypeBadge kind={r.kind} /> },
                { key: "respondents", header: "Respondents", align: "right" },
                { key: "tasks", header: "Choice tasks", align: "right" },
                { key: "status", header: "Status" },
              ]}
              rows={sampleTableRows}
              rowKey={(r) => r.dataset}
            />
          </Card>
        </Section>

        <Section id="charts" title="Charts" intro="Laid out on the 12-column dashboard grid. Every chart has a table view and an accessible summary.">
          <ChartsGrid />
        </Section>

        <Section id="states" title="States" intro="Skeletons in canvas, one-line empty states with an action, written errors with retry.">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Loading" />
              <CardSkeleton label="Loading attribute importance" />
            </Card>
            <Card>
              <CardHeader title="Empty" />
              <EmptyState icon={FileUp} message="No research imported yet. Import a Google Forms CSV to start." actionLabel="Import CSV" onAction={() => undefined} />
            </Card>
            <Card>
              <CardHeader title="Error" />
              <ErrorMessage title="Analysis failed" message="The server could not be reached. Check your connection and try again." onRetry={() => undefined} />
            </Card>
            <Card>
              <CardHeader title="Data notice" />
              <SyntheticDataNotice />
              <div className="mt-3 flex items-center gap-2 text-caption text-muted">
                <FlaskConical aria-hidden size={14} /> Shown beside every estimate from a synthetic-trained model.
              </div>
            </Card>
          </div>
        </Section>

        <Section
          id="accessibility"
          title="Accessibility"
          intro="Ratios are computed from the hex values. The original column shows the first specification; the adopted column is what the application uses."
        >
          <Card>
            <ContrastTable />
          </Card>
          <Spec>Also built in: skip link, landmark regions, visible focus, keyboard menus and drawer (Esc closes), reduced-motion support, 150–250 ms ease-out on opacity and transform.</Spec>
        </Section>

        <Section id="responsive" title="Responsive" intro="Tested at 1440, 1280, 1024, 768 and 375 px.">
          <ResponsiveDemo />
        </Section>
      </div>
    </AppShell>
  );
}
