/** Types mirroring docs/API_CONTRACT.md (hand-written; keep in sync with the backend). */

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Health {
  status: "ok" | "error";
  database: "ok" | "error";
  active_model: string | null;
  version: string;
}

export type IdeaStatus = "idea" | "concept_testing" | "prototype" | "pilot" | "launched" | "archived";

export interface ProductIdea {
  id: number;
  name: string;
  category: string;
  main_ingredient: string;
  intended_use: string;
  target_consumer: string;
  status: IdeaStatus;
  image_url: string;
  concept_count: number;
  created_at: string;
  updated_at: string;
}

export type ProductIdeaInput = Pick<ProductIdea, "name" | "main_ingredient"> &
  Partial<Pick<ProductIdea, "category" | "intended_use" | "target_consumer" | "status">>;

export type Flavour = "plain" | "tomato_onion" | "pilau_spice";
export type Texture = "fine" | "coarse";
export type PackSize = 250 | 500;

export interface Concept {
  id: number;
  product_idea: number;
  name: string;
  flavour: Flavour;
  texture: Texture;
  pack_size_g: PackSize;
  price_kes: number;
  prep_time_min: number;
  price_per_100g_kes: number;
  created_at: string;
}

export type ConceptInput = Omit<Concept, "id" | "created_at" | "price_per_100g_kes">;

export interface FieldChoice {
  value: string | number;
  display_name: string;
}

export interface ConceptMetadata {
  flavour: FieldChoice[];
  texture: FieldChoice[];
  pack_size_g: FieldChoice[];
  price_kes: { min: number; max: number };
  prep_time_min: { min: number; max: number };
}

export type DataType = "real" | "synthetic" | "published";

export interface DataSource {
  data_type: DataType;
  dataset_id: number;
  dataset_name: string;
  n_respondents: number;
  source?: string;
  collection_method?: string;
}

export interface ResearchDataset {
  id: number;
  name: string;
  data_type: DataType;
  source: string;
  source_citation: string;
  design_version: string;
  collection_method: string;
  imported_at: string;
  n_respondents: number;
  n_tasks: number;
  validation_status: "valid" | "valid_with_warnings" | "partial";
  metadata: Record<string, unknown>;
}

export interface ResearchSummary {
  datasets: ResearchDataset[];
  respondents_by_type: Record<DataType, number>;
  coverage: {
    respondents_all_datasets: number;
    tasks_all_datasets: number;
    dataset_id?: number;
    respondents?: number;
    tasks?: number;
    none_rate?: number | null;
    levels?: Record<string, Record<string, number>>;
  };
  training_readiness: {
    ready: boolean;
    checks: Array<{ name: string; passed: boolean; message: string; required?: number; actual?: number }>;
  };
  active_model: { version: string; dataset_id: number; data_type: DataType; trained_at: string } | null;
}

export interface ResearchImportResult {
  committed: boolean;
  dataset_id: number | null;
  rows_read: number;
  valid: number;
  rejected: number;
  data_type: DataType;
  errors: Array<{ row: number; column: string | null; message: string }>;
  warnings: Array<{ row: number; column: string | null; message: string }>;
  dropped_columns: string[];
  ignored_columns: string[];
  coverage: { respondents: number; tasks?: number; none_rate?: number | null };
  preview: Array<{
    row: number;
    status: "valid" | "warning" | "rejected";
    values: Record<string, string>;
    messages: string[];
  }>;
}

export interface DashboardSummary {
  datasets: number;
  respondents: number;
  choice_tasks: number;
  analysis_runs: number;
  active_model: string | null;
  synthetic_runs: number;
  real_runs: number;
}

export interface MetricSet {
  log_loss: number;
  top1_accuracy: number;
  pseudo_r2?: number;
  log_loss_sd?: number;
  top1_accuracy_sd?: number;
}

export interface Evaluation {
  split:
    | { method: "grouped_holdout"; test_fraction: number; train_respondents: number; test_respondents: number; train_tasks: number; test_tasks: number }
    | { method: "grouped_kfold"; folds: number; respondents: number; tasks: number };
  metrics: Record<string, MetricSet>;
  final_model_fit?: string;
}

export interface PartWorth {
  attribute: string;
  level: string | number;
  utility: number;
  reference: boolean;
}

export interface AttributeImportance {
  attribute: string;
  utility_range: number;
  importance_pct: number;
}

export interface PricePoint {
  price_per_100g_kes: number;
  share: number;
}

export interface SupportedLevels {
  flavour: string[];
  texture: string[];
  pack_size_g: number[];
  price_per_100g_kes: { min: number; max: number; tested_levels: number[] };
}

export interface ModelInfo {
  model_version: string;
  model_type: string;
  trained_at: string;
  data_source: DataSource;
  evaluation: Evaluation;
  part_worths: PartWorth[];
  attribute_importance: AttributeImportance[];
  price_sensitivity: { available: boolean; description: string; points: PricePoint[] };
  supported_levels: SupportedLevels;
  untested_attributes: string[];
  caveats: string[];
}

export interface Contribution {
  attribute: string;
  level: string | number;
  utility: number;
}

export interface ConceptResult {
  name: string;
  concept_id: number | null;
  attributes: Pick<Concept, "flavour" | "texture" | "pack_size_g" | "price_kes" | "prep_time_min" | "price_per_100g_kes">;
  choice_probability: number;
  utility: number;
  constant: number;
  contributions: Contribution[];
  price_sensitivity: PricePoint[];
}

export interface Recommendation {
  rule: string;
  text: string;
  evidence: Record<string, unknown>;
}

export interface CompareRequest {
  product_idea?: number;
  concepts: Array<{ concept_id: number }>;
}

export interface CompareResponse {
  analysis_id: number;
  created_at: string;
  model_version: string;
  model_type: string;
  data_source: DataSource;
  evaluation: Evaluation;
  results: ConceptResult[];
  none_probability: number;
  attribute_importance: AttributeImportance[];
  part_worths: PartWorth[];
  untested_attributes: string[];
  recommendation: Recommendation;
  recommendations: Recommendation[];
  caveats: string[];
}

export interface AnalysisHistoryItem {
  analysis_id: number;
  created_at: string;
  product_idea: number | null;
  model_version: string;
  data_type: DataType;
  concept_names: string[];
  top_concept: string;
  top_probability: number;
}

export interface AgentEvidence {
  model: {
    version: string;
    type: string;
    data_source: DataSource;
    evaluation: Evaluation;
    coefficients: Record<string, number>;
    attribute_importance: AttributeImportance[];
    part_worths: PartWorth[];
    caveats: string[];
  } | null;
  latest_analysis: {
    analysis_id: number;
    created_at: string;
    concepts: Array<{ name: string; attributes: Record<string, string | number | null> }>;
    results: Array<{ name: string; choice_probability: number; contributions: Contribution[] }>;
    none_probability: number;
    recommendations: Recommendation[];
    caveats: string[];
  } | null;
  segments: {
    method: string;
    n_respondents: number;
    k: number;
    segments: Array<{ segment: number; n_respondents: number; share: number; mean_profile: Record<string, number> }>;
  } | null;
  digital_twin: {
    method: string;
    n_sims: number;
    shares: Array<{ name: string; median_share: number; lower_95: number; upper_95: number }>;
    caveat: string;
  } | null;
  respondent_bootstrap: {
    method: string;
    n_bootstrap: number;
    shares: Array<{ name: string; adoption_probability: number; lower_95: number; upper_95: number }>;
  } | null;
  caveats: string[];
}

export interface AgentInsight {
  provider: "openai" | "bedrock" | "local" | "local_fallback";
  model_id?: string;
  answer: string;
  evidence: AgentEvidence;
  sources: string[];
}
