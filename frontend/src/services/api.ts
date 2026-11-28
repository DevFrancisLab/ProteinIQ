/**
 * Typed client for the Django REST API (docs/API_CONTRACT.md).
 * Dev: requests go to /api/v1 and Vite proxies them to Django. Prod: set VITE_API_BASE_URL
 * (e.g. https://api.example.com). Never put secrets in VITE_* variables; they ship to the browser.
 */
import type {
  AnalysisHistoryItem,
  AgentInsight,
  CompareRequest,
  CompareResponse,
  Concept,
  ConceptInput,
  ConceptMetadata,
  DashboardSummary,
  FieldChoice,
  Health,
  ModelInfo,
  Paginated,
  ProductIdea,
  ProductIdeaInput,
  ResearchImportResult,
  ResearchSummary,
} from "../types/api";

const BASE = `${(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "")}/api/v1`;

export type FieldErrors = Record<string, string[]>;

export const NOT_API_MESSAGE =
  "Can't reach the ProteinIQ API: the server returned a web page instead of data. The demo server may be misconfigured or still starting.";

/** The API origin this build talks to ("" = same origin). Exposed for diagnostics. */
export const API_BASE = BASE;

/** One error shape for every failure: network, DRF validation (`errors`) or `detail`. */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldErrors;
  readonly body: unknown;

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}, body: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.body = body;
  }

  get isNetwork() {
    return this.status === 0;
  }
}

function flattenErrors(value: unknown, prefix = ""): FieldErrors {
  const out: FieldErrors = {};
  if (Array.isArray(value)) {
    if (value.every((v) => typeof v === "string")) out[prefix || "non_field"] = value as string[];
    return out;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) Object.assign(out, flattenErrors(v, prefix ? `${prefix}.${k}` : k));
  } else if (typeof value === "string") {
    out[prefix || "non_field"] = [value];
  }
  return out;
}

export function errorMessage(status: number, body: unknown): string {
  const b = body as { detail?: string; errors?: unknown } | null;
  if (b?.detail) return b.detail;
  if (b?.errors) {
    const first = Object.values(flattenErrors(b.errors))[0];
    if (first?.[0]) return first[0];
  }
  if (status >= 500) return "The server had a problem. Try again in a moment.";
  if (status === 429) return "Too many requests. Wait a minute and try again.";
  return `Request failed (${status}).`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, "Can't reach the ProteinIQ server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const isJson = (res.headers.get("content-type") ?? "").includes("application/json");
  let body: unknown = null;
  let parsed = false;
  try {
    body = text ? JSON.parse(text) : null;
    parsed = true;
  } catch {
    body = text;
  }
  // A 2xx that isn't JSON means we reached something other than the API (e.g. the frontend host's
  // index.html when VITE_API_BASE_URL is missing, or a proxy page). Never treat that as data.
  if (res.ok && (!isJson || !parsed)) {
    throw new ApiError(0, NOT_API_MESSAGE, {}, null);
  }
  if (!res.ok && !isJson && res.status >= 500) {
    throw new ApiError(res.status, "The ProteinIQ server is unavailable or starting up. Try again in a moment.", {}, null);
  }
  if (!res.ok) {
    const errors = (body as { errors?: unknown } | null)?.errors;
    throw new ApiError(res.status, errorMessage(res.status, body), errors ? flattenErrors(errors) : {}, body);
  }
  return body as T;
}

const json = (method: string, data: unknown): RequestInit => ({ method, body: JSON.stringify(data) });

function choices(meta: Record<string, { choices?: FieldChoice[]; min_value?: number; max_value?: number }>, key: string) {
  return meta[key]?.choices ?? [];
}

export const api = {
  health: () => request<Health>("/health/"),

  listProducts: (filters: { q?: string; status?: ProductIdea["status"] } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.status) params.set("status", filters.status);
    const query = params.size ? `?${params.toString()}` : "";
    return request<Paginated<ProductIdea>>(`/products/${query}`);
  },
  createProduct: (data: ProductIdeaInput) => request<ProductIdea>("/products/", json("POST", data)),
  updateProduct: (id: number, data: Partial<ProductIdeaInput>) =>
    request<ProductIdea>(`/products/${id}/`, json("PATCH", data)),

  listConcepts: (productIdea: number) => request<Paginated<Concept>>(`/concepts/?product_idea=${productIdea}`),
  createConcept: (data: ConceptInput) => request<Concept>("/concepts/", json("POST", data)),
  updateConcept: (id: number, data: Partial<ConceptInput>) => request<Concept>(`/concepts/${id}/`, json("PATCH", data)),
  deleteConcept: (id: number) => request<void>(`/concepts/${id}/`, { method: "DELETE" }),

  /** Field choices, labels and limits from DRF's OPTIONS metadata, so nothing is hard-coded. */
  async conceptMetadata(): Promise<ConceptMetadata> {
    const res = await request<{ actions?: { POST?: Record<string, { choices?: FieldChoice[]; min_value?: number; max_value?: number }> } }>(
      "/concepts/",
      { method: "OPTIONS" },
    );
    const post = res?.actions?.POST;
    if (!post) throw new ApiError(0, "The server did not return concept options. Check the API connection and try again.");
    return {
      flavour: choices(post, "flavour"),
      texture: choices(post, "texture"),
      pack_size_g: choices(post, "pack_size_g"),
      price_kes: { min: post.price_kes?.min_value ?? 50, max: post.price_kes?.max_value ?? 2000 },
      prep_time_min: { min: post.prep_time_min?.min_value ?? 1, max: post.prep_time_min?.max_value ?? 120 },
    };
  },

  model: () => request<ModelInfo>("/analysis/model/"),
  dashboard: () => request<DashboardSummary>("/analysis/dashboard/"),
  agent: (query: string) => request<AgentInsight>("/analysis/agent/", json("POST", { query })),
  compare: (data: CompareRequest) => request<CompareResponse>("/analysis/compare/", json("POST", data)),
  history: (productIdea?: number) =>
    request<Paginated<AnalysisHistoryItem>>(`/analysis/history/${productIdea ? `?product_idea=${productIdea}` : ""}`),
  researchSummary: () => request<ResearchSummary>("/research/summary/"),
  importResearch: (data: {
    file: File;
    name: string;
    data_type: ResearchSummary["datasets"][number]["data_type"];
    source: string;
    source_citation?: string;
    commit?: boolean;
    allow_partial?: boolean;
  }) => {
    const body = new FormData();
    body.append("file", data.file);
    body.append("name", data.name);
    body.append("data_type", data.data_type);
    body.append("source", data.source);
    if (data.source_citation) body.append("source_citation", data.source_citation);
    body.append("commit", String(data.commit ?? false));
    body.append("allow_partial", String(data.allow_partial ?? false));
    return request<ResearchImportResult>("/research/import/", { method: "POST", body });
  },
};
