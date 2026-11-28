import { useEffect, useRef, useState } from "react";
import { Database, FileUp, FlaskConical, Users } from "lucide-react";

import { AppShell } from "../../components/layout/AppShell";
import { Badge, DataTypeBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { SelectField, TextField } from "../../components/ui/Field";
import { CardSkeleton, EmptyState, ErrorMessage } from "../../components/ui/States";
import { ApiError, api } from "../../services/api";
import type { DataType, ResearchImportResult, ResearchSummary } from "../../types/api";

const typeOptions = [
  { value: "real", label: "Measured consumer responses" },
  { value: "published", label: "Published research" },
  { value: "synthetic", label: "Synthetic development data" },
];

const validationNames: Record<ResearchImportResult["preview"][number]["status"], string> = {
  valid: "Valid",
  warning: "Warning",
  rejected: "Rejected",
};

function percentage(value: number | null | undefined) {
  return value == null ? "—" : `${Math.round(value * 100)}%`;
}

export default function ConsumerResearchPage() {
  const [summary, setSummary] = useState<ResearchSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [source, setSource] = useState("");
  const [dataType, setDataType] = useState<DataType>("real");
  const [citation, setCitation] = useState("");
  const [allowPartial, setAllowPartial] = useState(false);
  const [preview, setPreview] = useState<ResearchImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setLoadError(null);
    api.researchSummary()
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((reason: unknown) => {
        if (active) setLoadError(reason instanceof ApiError ? reason.message : "Could not load consumer research.");
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function invalidatePreview() {
    setPreview(null);
    setSuccess(null);
  }

  async function submitImport(commit: boolean) {
    setImportError(null);
    setSuccess(null);
    if (!file) {
      setImportError("Choose a CSV file first.");
      return;
    }
    if (commit && !preview) {
      setImportError("Preview the CSV before importing it.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.importResearch({
        file,
        name: name.trim(),
        source: source.trim(),
        data_type: dataType,
        source_citation: citation.trim(),
        commit,
        allow_partial: allowPartial,
      });
      if (result.committed) {
        setPreview(null);
        setSuccess(`Imported ${result.valid} respondents as dataset ${result.dataset_id}.`);
        setFile(null);
        if (fileInput.current) fileInput.current.value = "";
        setName("");
        setSource("");
        setCitation("");
        setAllowPartial(false);
        setReloadKey((key) => key + 1);
      } else {
        setPreview(result);
      }
    } catch (reason) {
      setImportError(reason instanceof ApiError ? reason.message : "Could not validate or import this CSV.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title="Consumer research" subtitle="Review survey coverage and safely validate response data before import.">
      <div className="flex flex-col gap-5">
        {loadError ? (
          <ErrorMessage title="Research summary is unavailable" message={loadError} onRetry={() => setReloadKey((key) => key + 1)} />
        ) : !summary ? (
          <CardSkeleton label="Loading consumer research" />
        ) : (
          <>
            <section aria-label="Research coverage" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Datasets", value: summary.datasets.length, icon: Database },
                { label: "Respondents", value: summary.coverage.respondents_all_datasets.toLocaleString(), icon: Users },
                { label: "Choice tasks", value: summary.coverage.tasks_all_datasets.toLocaleString(), icon: FileUp },
                { label: "None of these", value: percentage(summary.coverage.none_rate), icon: FlaskConical },
              ].map(({ label, value, icon: Icon }) => (
                <Card key={label} className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-caption font-medium text-muted">{label}</p>
                    <Icon aria-hidden size={18} className="text-brand-700" />
                  </div>
                  <p className="mt-3 text-[26px] font-semibold leading-none text-ink-900">{value}</p>
                </Card>
              ))}
            </section>

            <Card>
              <CardHeader
                title="Training readiness"
                subtitle={summary.active_model
                  ? `Active model ${summary.active_model.version} · based on dataset ${summary.active_model.dataset_id}`
                  : "Import a measured dataset to assess whether it is ready for model training."}
                actions={<Badge>{summary.training_readiness.ready ? "Ready" : "Needs attention"}</Badge>}
              />
              <ul className="flex flex-col gap-2">
                {summary.training_readiness.checks.map((check) => (
                  <li key={check.name} className="flex items-start gap-2 text-body text-ink-700">
                    <span aria-hidden className={check.passed ? "text-chip-ink" : "text-accent-red"}>{check.passed ? "✓" : "!"}</span>
                    {check.message}
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )}

        <Card>
          <CardHeader
            title="Import survey responses"
            subtitle="Upload a UTF-8 CSV. The file is validated first; nothing is stored until you confirm the import."
          />
          <form onSubmit={(event) => { event.preventDefault(); void submitImport(false); }} className="flex flex-col gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Dataset name"
                required
                maxLength={160}
                value={name}
                onChange={(event) => { setName(event.target.value); invalidatePreview(); }}
                placeholder="e.g. Nairobi soy mince survey, Nov 2026"
              />
              <TextField
                label="Source"
                required
                maxLength={300}
                value={source}
                onChange={(event) => { setSource(event.target.value); invalidatePreview(); }}
                placeholder="e.g. Consumer panel, Nairobi"
              />
              <SelectField
                label="Data type"
                value={dataType}
                onChange={(event) => { setDataType(event.target.value as DataType); invalidatePreview(); }}
                options={typeOptions}
              />
              {dataType === "published" && (
                <TextField
                  label="Source citation"
                  required
                  maxLength={500}
                  value={citation}
                  onChange={(event) => { setCitation(event.target.value); invalidatePreview(); }}
                  placeholder="Author, title, publication, year"
                />
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="research-csv" className="text-body font-medium text-ink-900">Survey CSV</label>
              <input
                ref={fileInput}
                id="research-csv"
                type="file"
                accept=".csv,text/csv"
                aria-describedby="csv-format-hint"
                onChange={(event) => { setFile(event.target.files?.[0] ?? null); invalidatePreview(); }}
                className="block w-full rounded-[12px] border border-line bg-surface px-3 py-2 text-body text-ink-700 file:mr-3 file:rounded-full file:border-0 file:bg-canvas file:px-3 file:py-1.5 file:text-caption file:font-medium file:text-ink-900"
              />
              <p id="csv-format-hint" className="text-caption text-muted">
                Required columns: respondent_code, block, task_1 through task_8. Maximum 2 MB; up to 20,000 rows.
              </p>
            </div>
            <p className="rounded-[12px] bg-canvas p-3 text-caption text-ink-700">
              Do not upload names, email addresses, or phone numbers. Identifier-like columns are dropped during validation.
            </p>
            {importError && <ErrorMessage title="Import could not continue" message={importError} />}
            {success && <p role="status" className="rounded-[12px] bg-brand-50 p-3 text-body text-ink-900">{success}</p>}
            <div className="flex flex-wrap justify-end gap-3">
              <Button
                type="submit"
                icon={FileUp}
                loading={busy && !preview}
                disabled={busy || !file || !name.trim() || !source.trim() || (dataType === "published" && !citation.trim())}
              >
                Preview CSV
              </Button>
            </div>
          </form>

          {preview && (
            <section aria-label="CSV validation preview" className="mt-6 border-t border-line pt-5">
              <CardHeader
                title="Validation preview"
                subtitle={`${preview.rows_read} rows read · ${preview.valid} valid · ${preview.rejected} rejected`}
                actions={<DataTypeBadge kind={preview.data_type} />}
              />
              {preview.dropped_columns.length > 0 && (
                <p className="mb-3 text-caption text-ink-700">
                  Identifier columns dropped: {preview.dropped_columns.join(", ")}
                </p>
              )}
              {preview.warnings.length > 0 && (
                <p className="mb-3 text-caption text-ink-700">{preview.warnings.length} validation warning(s) need review.</p>
              )}
              {preview.rejected > 0 && (
                <label className="mb-4 flex items-start gap-2 text-body text-ink-700">
                  <input
                    type="checkbox"
                    checked={allowPartial}
                    onChange={(event) => setAllowPartial(event.target.checked)}
                    className="mt-1 accent-[var(--color-primary)]"
                  />
                  Import the {preview.valid} valid rows only and exclude {preview.rejected} rejected rows.
                </label>
              )}
              <div className="max-h-80 overflow-auto rounded-[12px] border border-line">
                <table className="w-full min-w-[36rem] border-collapse text-left text-caption">
                  <thead className="sticky top-0 bg-canvas text-ink-700">
                    <tr>
                      <th scope="col" className="px-3 py-2">CSV row</th>
                      <th scope="col" className="px-3 py-2">Status</th>
                      <th scope="col" className="px-3 py-2">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {preview.preview.map((row) => (
                      <tr key={row.row}>
                        <th scope="row" className="px-3 py-2 font-medium text-ink-900">{row.row}</th>
                        <td className="px-3 py-2">{validationNames[row.status]}</td>
                        <td className="px-3 py-2 text-ink-700">{row.messages.join("; ") || "Ready to import"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-caption text-muted">Previewing the first {preview.preview.length} response rows.</p>
                <Button
                  icon={Database}
                  loading={busy && !!preview}
                  disabled={busy || preview.valid === 0 || (preview.rejected > 0 && !allowPartial)}
                  onClick={() => void submitImport(true)}
                >
                  Import validated responses
                </Button>
              </div>
            </section>
          )}
        </Card>

        <Card>
          <CardHeader title="Research datasets" subtitle="Data provenance and coverage for every imported dataset." />
          {summary?.datasets.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {summary.datasets.map((dataset) => (
                <li key={dataset.id} className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-body font-semibold text-ink-900">{dataset.name}</h3>
                      <DataTypeBadge kind={dataset.data_type} />
                      <Badge>{dataset.validation_status.replaceAll("_", " ")}</Badge>
                    </div>
                    <p className="mt-1 text-caption text-muted">
                      {dataset.source} · {dataset.n_respondents.toLocaleString()} respondents · {dataset.n_tasks.toLocaleString()} choice tasks
                    </p>
                    {dataset.collection_method && <p className="mt-1 text-caption text-ink-700">{dataset.collection_method}</p>}
                    {dataset.source_citation && <p className="mt-1 text-caption text-ink-700">{dataset.source_citation}</p>}
                  </div>
                  <p className="shrink-0 text-caption text-muted">{new Date(dataset.imported_at).toLocaleDateString()}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No datasets are available yet. Upload and validate a survey CSV above." />
          )}
        </Card>
      </div>
    </AppShell>
  );
}
