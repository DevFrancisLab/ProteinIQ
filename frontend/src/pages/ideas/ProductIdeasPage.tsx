import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Lightbulb, Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { AppShell } from "../../components/layout/AppShell";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { SelectField, TextField } from "../../components/ui/Field";
import { CardSkeleton, EmptyState, ErrorMessage } from "../../components/ui/States";
import { ApiError, api } from "../../services/api";
import type { IdeaStatus, ProductIdea, ProductIdeaInput } from "../../types/api";

const statuses: Array<{ value: IdeaStatus | ""; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "idea", label: "Idea" },
  { value: "concept_testing", label: "Concept testing" },
  { value: "prototype", label: "Prototype" },
  { value: "pilot", label: "Pilot" },
  { value: "launched", label: "Launched" },
  { value: "archived", label: "Archived" },
];

const statusNames: Record<IdeaStatus, string> = {
  idea: "Idea",
  concept_testing: "Concept testing",
  prototype: "Prototype",
  pilot: "Pilot",
  launched: "Launched",
  archived: "Archived",
};

const emptyForm = {
  name: "",
  main_ingredient: "",
  intended_use: "",
  target_consumer: "",
};

export default function ProductIdeasPage() {
  const [products, setProducts] = useState<ProductIdea[] | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<IdeaStatus | "">("");
  const [form, setForm] = useState(emptyForm);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoadError(null);
      api.listProducts({ q: query.trim() || undefined, status: status || undefined })
        .then((response) => {
          if (active) setProducts(response.results);
        })
        .catch((reason: unknown) => {
          if (active) setLoadError(reason instanceof ApiError ? reason.message : "Could not load product ideas.");
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, status, reloadKey]);

  async function createIdea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const input: ProductIdeaInput = { ...form, category: "meat_alternative" };
      await api.createProduct(input);
      setForm(emptyForm);
      setReloadKey((key) => key + 1);
    } catch (reason) {
      setFormError(reason instanceof ApiError ? reason.message : "Could not save this product idea.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(product: ProductIdea, next: IdeaStatus) {
    setUpdating(product.id);
    setFormError(null);
    try {
      await api.updateProduct(product.id, { status: next });
      setReloadKey((key) => key + 1);
    } catch (reason) {
      setFormError(reason instanceof ApiError ? reason.message : "Could not update the product status.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <AppShell title="Product ideas" subtitle="Create and organise product opportunities before testing concepts.">
      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader title="Add a product idea" subtitle="Start with the product opportunity; add and compare concepts in Product Studio." />
          <form onSubmit={createIdea} className="flex flex-col gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Product idea name"
                required
                maxLength={120}
                value={form.name}
                onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))}
                placeholder="e.g. Soy mince classic"
              />
              <TextField
                label="Main ingredient"
                required
                maxLength={120}
                value={form.main_ingredient}
                onChange={(event) => setForm((value) => ({ ...value, main_ingredient: event.target.value }))}
                placeholder="e.g. Soy protein"
              />
              <TextField
                label="Intended use"
                maxLength={200}
                value={form.intended_use}
                onChange={(event) => setForm((value) => ({ ...value, intended_use: event.target.value }))}
                placeholder="e.g. Stew, pilau, sukuma mix"
              />
              <TextField
                label="Target consumer"
                maxLength={200}
                value={form.target_consumer}
                onChange={(event) => setForm((value) => ({ ...value, target_consumer: event.target.value }))}
                placeholder="e.g. Urban households"
              />
            </div>
            {formError && <ErrorMessage title="Product idea action failed" message={formError} />}
            <div className="flex justify-end">
              <Button type="submit" icon={Plus} loading={saving} disabled={!form.name.trim() || !form.main_ingredient.trim()}>
                Create product idea
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader
            title="Your product ideas"
            subtitle="Search and update the status of saved ideas."
            actions={
              <SelectField
                label="Filter by status"
                value={status}
                onChange={(event) => setStatus(event.target.value as IdeaStatus | "")}
                options={statuses}
                className="min-w-40"
              />
            }
          />
          <TextField
            label="Search product ideas"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, ingredient, or intended use"
          />
          {loadError ? (
            <div className="mt-4"><ErrorMessage title="Product ideas are unavailable" message={loadError} onRetry={() => setReloadKey((key) => key + 1)} /></div>
          ) : !products ? (
            <div className="mt-4"><CardSkeleton label="Loading product ideas" /></div>
          ) : products.length ? (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {products.map((product) => (
                <li key={product.id} className="min-w-0 rounded-[12px] border border-line p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-body font-semibold text-ink-900">{product.name}</h3>
                      <p className="mt-1 text-caption text-muted">{product.main_ingredient}</p>
                    </div>
                    <Badge icon={Lightbulb}>{product.concept_count} concept{product.concept_count === 1 ? "" : "s"}</Badge>
                  </div>
                  {(product.intended_use || product.target_consumer) && (
                    <p className="mt-3 text-caption text-ink-700">
                      {[product.intended_use, product.target_consumer].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <SelectField
                      label={`Status for ${product.name}`}
                      value={product.status}
                      disabled={updating === product.id}
                      onChange={(event) => void changeStatus(product, event.target.value as IdeaStatus)}
                      options={statuses.filter((option) => option.value !== "")}
                    />
                    <Link
                      to={`/studio?idea=${product.id}`}
                      className="inline-flex h-10 items-center gap-2 rounded-button px-3 text-body font-medium text-brand-700 hover:bg-canvas focus-visible:shadow-[var(--shadow-focus)]"
                    >
                      Open in studio <ArrowUpRight aria-hidden size={16} />
                    </Link>
                  </div>
                  <p className="mt-2 text-caption text-muted">Stage: {statusNames[product.status]}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No product ideas match this search. Create an idea above to begin." />
          )}
        </Card>
      </div>
    </AppShell>
  );
}
