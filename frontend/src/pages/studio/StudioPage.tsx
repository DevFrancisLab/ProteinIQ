import { Lightbulb, Plus, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { AppShell } from "../../components/layout/AppShell";
import { DataTypeBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { SelectField } from "../../components/ui/Field";
import { CardSkeleton, EmptyState, ErrorMessage } from "../../components/ui/States";
import { pricePer100g, priceInTestedRange } from "../../lib/format";
import { ApiError, api, type FieldErrors } from "../../services/api";
import type { CompareResponse, Concept, ConceptMetadata, ModelInfo, ProductIdea } from "../../types/api";
import { ConceptCard, type Draft } from "./ConceptCard";
import { NewIdeaDialog } from "./NewIdeaDialog";
import { Results } from "./Results";
import { SyntheticBanner } from "./SyntheticBanner";

const MAX_COMPARE = 3;

interface Item {
  key: string;
  id?: number;
  draft: Draft;
  saved?: Draft;
  errors: FieldErrors;
  saving: boolean;
}

const fromConcept = (c: Concept): Draft => ({
  name: c.name,
  flavour: c.flavour,
  texture: c.texture,
  pack_size_g: c.pack_size_g,
  price_kes: c.price_kes,
  prep_time_min: c.prep_time_min,
});

/** Starting values that sit inside the tested range (KES 90–150 per 100 g). */
const DEFAULTS: Draft[] = [
  { name: "Tomato fine 500 g", flavour: "tomato_onion", texture: "fine", pack_size_g: 500, price_kes: 600, prep_time_min: 15 },
  { name: "Plain coarse 250 g", flavour: "plain", texture: "coarse", pack_size_g: 250, price_kes: 250, prep_time_min: 10 },
  { name: "Pilau coarse 500 g", flavour: "pilau_spice", texture: "coarse", pack_size_g: 500, price_kes: 700, prep_time_min: 12 },
];

const same = (a?: Draft, b?: Draft) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
let keySeq = 0;
const newKey = () => `k${++keySeq}`;

export default function StudioPage() {
  const [params, setParams] = useSearchParams();
  const ideaId = Number(params.get("idea")) || undefined;
  const selected = useMemo(
    () => (params.get("compare") ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0),
    [params],
  );

  const [ideas, setIdeas] = useState<ProductIdea[] | null>(null);
  const [meta, setMeta] = useState<ConceptMetadata | null>(null);
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [noModel, setNoModel] = useState(false);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [conceptsError, setConceptsError] = useState<ApiError | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<ApiError | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [slow, setSlow] = useState(false);

  const setQuery = useCallback(
    (next: { idea?: number; compare?: number[] }) => {
      const p = new URLSearchParams(params);
      if (next.idea !== undefined) p.set("idea", String(next.idea));
      if (next.compare !== undefined) {
        if (next.compare.length) p.set("compare", next.compare.join(","));
        else p.delete("compare");
      }
      setParams(p, { replace: true });
    },
    [params, setParams],
  );

  const loadBase = useCallback(async () => {
    setLoadError(null);
    // All three in parallel; a missing model (404) is a normal state, not a load error.
    const modelReq = api.model().then(
      (m) => ({ m, missing: false }),
      (e: ApiError) => {
        if (e.status === 404) return { m: null, missing: true };
        throw e;
      },
    );
    try {
      const [ideaPage, m, modelRes] = await Promise.all([api.listProducts(), api.conceptMetadata(), modelReq]);
      setModel(modelRes.m);
      setNoModel(modelRes.missing);
      setIdeas(ideaPage.results);
      setMeta(m);
    } catch (e) {
      setLoadError(e as ApiError);
    }
  }, []);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  // The free demo server sleeps when idle; explain a slow first load instead of showing a silent skeleton.
  const loading = !loadError && (!ideas || !meta);
  useEffect(() => {
    if (!loading) return setSlow(false);
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [loading]);

  // Default to the first idea when none is chosen.
  useEffect(() => {
    if (ideas && ideas.length && !ideas.some((i) => i.id === ideaId)) setQuery({ idea: ideas[0].id, compare: [] });
  }, [ideas, ideaId, setQuery]);

  const loadConcepts = useCallback(async (id: number) => {
    setItems(null);
    setConceptsError(null);
    try {
      const page = await api.listConcepts(id);
      setItems(page.results.map((c) => ({ key: newKey(), id: c.id, draft: fromConcept(c), saved: fromConcept(c), errors: {}, saving: false })));
    } catch (e) {
      setConceptsError(e as ApiError);
    }
  }, []);

  useEffect(() => {
    if (ideaId) void loadConcepts(ideaId);
    setResult(null);
    setAnalyzeError(null);
  }, [ideaId, loadConcepts]);

  // Drop selections that no longer exist.
  useEffect(() => {
    if (!items) return;
    const ids = new Set(items.map((i) => i.id).filter(Boolean));
    const kept = selected.filter((id) => ids.has(id));
    if (kept.length !== selected.length) setQuery({ compare: kept });
  }, [items, selected, setQuery]);

  const update = (key: string, patch: Partial<Item>) => setItems((xs) => xs?.map((x) => (x.key === key ? { ...x, ...patch } : x)) ?? xs);

  const addConcept = (draft?: Draft) => {
    const n = items?.length ?? 0;
    const base = draft ?? DEFAULTS[n % DEFAULTS.length];
    const taken = new Set(items?.map((i) => i.draft.name));
    let name = draft ? `${draft.name} (copy)` : base.name;
    for (let i = 2; taken.has(name); i++) name = `${draft ? draft.name : base.name} (${i})`;
    setItems((xs) => [...(xs ?? []), { key: newKey(), draft: { ...base, name }, errors: {}, saving: false }]);
  };

  const save = async (item: Item) => {
    if (!ideaId) return;
    update(item.key, { saving: true, errors: {} });
    try {
      const c = item.id ? await api.updateConcept(item.id, item.draft) : await api.createConcept({ ...item.draft, product_idea: ideaId });
      const d = fromConcept(c);
      update(item.key, { id: c.id, draft: d, saved: d, saving: false });
      if (!item.id && selected.length < MAX_COMPARE) setQuery({ compare: [...selected, c.id] });
    } catch (e) {
      const err = e as ApiError;
      update(item.key, { saving: false, errors: Object.keys(err.fieldErrors).length ? err.fieldErrors : { non_field: [err.message] } });
    }
  };

  const remove = async (item: Item) => {
    if (item.id) {
      try {
        await api.deleteConcept(item.id);
      } catch (e) {
        update(item.key, { errors: { non_field: [(e as ApiError).message] } });
        return;
      }
      setQuery({ compare: selected.filter((s) => s !== item.id) });
    }
    setItems((xs) => xs?.filter((x) => x.key !== item.key) ?? xs);
  };

  const toggle = (item: Item, on: boolean) => {
    if (!item.id) return;
    setQuery({ compare: on ? [...selected, item.id].slice(0, MAX_COMPARE) : selected.filter((s) => s !== item.id) });
  };

  const chosen = (items ?? []).filter((i) => i.id && selected.includes(i.id));
  const levels = model?.supported_levels;
  const blockReason = noModel
    ? "No trained model yet. Train one in Consumer Research."
    : chosen.length < 2
      ? "Select at least 2 saved concepts to compare."
      : chosen.some((i) => !same(i.draft, i.saved))
        ? "Save your changes before analysing."
        : (() => {
            const bad = chosen.find((i) => !priceInTestedRange(pricePer100g(i.draft.price_kes, i.draft.pack_size_g), levels));
            return bad ? `${bad.draft.name} is outside the tested price range.` : undefined;
          })();

  const analyze = async () => {
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const r = await api.compare({ product_idea: ideaId, concepts: chosen.map((i) => ({ concept_id: i.id! })) });
      setResult(r);
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        resultsRef.current?.focus({ preventScroll: true });
      });
    } catch (e) {
      setAnalyzeError(e as ApiError);
    } finally {
      setAnalyzing(false);
    }
  };

  const idea = ideas?.find((i) => i.id === ideaId);

  let body: React.ReactNode;
  if (loadError) {
    body = <ErrorMessage title="Could not load Product Studio" message={loadError.message} onRetry={() => void loadBase()} />;
  } else if (!ideas || !meta) {
    body = (
      <Card>
        {slow && (
          <p role="status" className="mb-4 text-body text-ink-700">
            Waking up the demo server. The free hosting tier sleeps when idle, so the first load can take up to a minute.
          </p>
        )}
        <CardSkeleton label="Loading Product Studio" />
      </Card>
    );
  } else if (ideas.length === 0) {
    body = (
      <Card>
        <EmptyState icon={Lightbulb} message="Create a product idea to start designing concepts." actionLabel="New product idea" onAction={() => setDialogOpen(true)} />
      </Card>
    );
  } else {
    body = (
      <>
        <Card className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-[1_1_16rem]">
            <SelectField
              label="Product idea"
              value={String(ideaId ?? "")}
              onChange={(e) => setQuery({ idea: Number(e.target.value), compare: [] })}
              options={ideas.map((i) => ({ value: String(i.id), label: i.name }))}
              hint={idea ? [idea.main_ingredient, idea.intended_use, idea.target_consumer].filter(Boolean).join(" · ") : undefined}
            />
          </div>
          <Button variant="secondary" icon={Plus} onClick={() => setDialogOpen(true)}>
            New product idea
          </Button>
        </Card>

        <section aria-labelledby="concepts-title" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="concepts-title" className="text-[20px] font-semibold text-ink-900">
                Concepts
              </h2>
              <p className="text-body text-ink-700">
                Configure soy mince concepts, save them, and tick up to {MAX_COMPARE} to compare.
                {levels && ` The model was tested on prices between KES ${levels.price_per_100g_kes.min} and KES ${levels.price_per_100g_kes.max} per 100 g.`}
              </p>
            </div>
            <Button icon={Plus} variant="secondary" onClick={() => addConcept()} disabled={!items}>
              Add concept
            </Button>
          </div>

          {conceptsError ? (
            <ErrorMessage title="Could not load concepts" message={conceptsError.message} onRetry={() => ideaId && void loadConcepts(ideaId)} />
          ) : !items ? (
            <Card>
              <CardSkeleton label="Loading concepts" />
            </Card>
          ) : items.length === 0 ? (
            <Card>
              <EmptyState message="No concepts yet. Add at least two to compare." actionLabel="Add first concept" onAction={() => addConcept()} />
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
              {items.map((item) => {
                const isSel = !!item.id && selected.includes(item.id);
                const reason = !item.id ? "Save first" : !isSel && selected.length >= MAX_COMPARE ? `Up to ${MAX_COMPARE} at a time` : undefined;
                return (
                  <ConceptCard
                    key={item.key}
                    draft={item.draft}
                    meta={meta}
                    levels={levels}
                    untested={model?.untested_attributes ?? ["prep_time_min"]}
                    saved={!!item.id}
                    dirty={!!item.id && !same(item.draft, item.saved)}
                    saving={item.saving}
                    errors={item.errors}
                    selected={isSel}
                    selectDisabledReason={reason}
                    onChange={(d) => update(item.key, { draft: d })}
                    onSave={() => void save(item)}
                    onDelete={() => void remove(item)}
                    onDuplicate={() => addConcept(item.draft)}
                    onToggleSelect={(on) => toggle(item, on)}
                  />
                );
              })}
            </div>
          )}
        </section>

        <Card className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-[1_1_18rem]">
            <p className="text-body font-medium text-ink-900">
              {chosen.length} of {MAX_COMPARE} selected{chosen.length ? `: ${chosen.map((c) => c.draft.name).join(", ")}` : ""}
            </p>
            <p id="analyze-reason" className="text-caption text-muted" aria-live="polite">
              {blockReason ?? "Ready. The model estimates which option respondents would choose, including 'none of these'."}
            </p>
          </div>
          <Button icon={Sparkles} loading={analyzing} disabled={!!blockReason} aria-describedby="analyze-reason" onClick={() => void analyze()}>
            {analyzing ? "Analysing…" : "Analyze concepts"}
          </Button>
        </Card>
        {analyzeError && (
          <ErrorMessage
            title="Analysis failed"
            message={analyzeError.fieldErrors && Object.keys(analyzeError.fieldErrors).length
              ? Object.values(analyzeError.fieldErrors).flat().join(" ")
              : analyzeError.message}
            onRetry={() => void analyze()}
          />
        )}

        <div ref={resultsRef} tabIndex={-1} className="scroll-mt-6 focus:outline-none" aria-live="polite">
          {result && <Results result={result} meta={meta} />}
        </div>
      </>
    );
  }

  return (
    <AppShell title="Product studio" subtitle="Configure soy mince concepts and estimate which one consumers would choose.">
      <div className="flex flex-col gap-6 pb-16">
        {model && (
          <div className="flex flex-wrap items-center gap-2 text-caption text-muted">
            <span>Active model {model.model_version}</span>
            <DataTypeBadge kind={model.data_source.data_type === "real" ? "real" : model.data_source.data_type === "published" ? "published" : "synthetic"} />
          </div>
        )}
        {model && !result && <SyntheticBanner source={model.data_source} />}
        {noModel && (
          <ErrorMessage title="No trained model" message="Concepts can be saved, but analysis needs a trained model. Import research and train one first." />
        )}
        {body}
      </div>
      <NewIdeaDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={(i) => {
          setDialogOpen(false);
          setIdeas((xs) => [i, ...(xs ?? [])]);
          setQuery({ idea: i.id, compare: [] });
        }}
      />
    </AppShell>
  );
}
