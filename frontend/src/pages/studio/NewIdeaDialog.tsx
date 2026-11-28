import { useEffect, useRef, useState } from "react";

import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Field";
import { ErrorMessage } from "../../components/ui/States";
import { ApiError, api } from "../../services/api";
import type { ProductIdea } from "../../types/api";

/** Minimal "new product idea" form. Native <dialog> gives focus trapping and Esc to close. */
export function NewIdeaDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (idea: ProductIdea) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [ingredient, setIngredient] = useState("Soy protein");
  const [use, setUse] = useState("");
  const [consumer, setConsumer] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close?.();
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const idea = await api.createProduct({
        name,
        main_ingredient: ingredient,
        intended_use: use,
        target_consumer: consumer,
        category: "meat_alternative",
      });
      setName("");
      setUse("");
      setConsumer("");
      onCreated(idea);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Something went wrong."));
    } finally {
      setSaving(false);
    }
  };

  const fe = error?.fieldErrors ?? {};
  return (
    <dialog
      ref={ref}
      aria-labelledby="new-idea-title"
      onClose={onClose}
      onCancel={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-card bg-surface p-0 text-ink-700 shadow-overlay backdrop:bg-ink-900/30"
    >
      <form onSubmit={submit} className="flex flex-col gap-4 p-6" noValidate>
        <div>
          <h2 id="new-idea-title" className="text-card-title text-ink-900">
            New product idea
          </h2>
          <p className="text-caption text-muted">Concepts belong to a product idea.</p>
        </div>
        <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Soy mince classic" error={fe.name?.[0]} />
        <TextField label="Main ingredient" required value={ingredient} onChange={(e) => setIngredient(e.target.value)} error={fe.main_ingredient?.[0]} />
        <TextField label="Intended use" value={use} onChange={(e) => setUse(e.target.value)} placeholder="e.g. Stew, pilau, sukuma mix" error={fe.intended_use?.[0]} />
        <TextField label="Target consumer" value={consumer} onChange={(e) => setConsumer(e.target.value)} placeholder="e.g. Urban households cooking beef weekly" error={fe.target_consumer?.[0]} />
        {error && Object.keys(fe).length === 0 && <ErrorMessage title="Could not create the idea" message={error.message} />}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Create idea
          </Button>
        </div>
      </form>
    </dialog>
  );
}
