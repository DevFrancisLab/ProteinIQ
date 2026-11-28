# API contract

Status: **draft for approval**. Base path `/api/v1/`. JSON in and out. Dates are ISO 8601 UTC. Authentication is an open decision (PRODUCT_REQUIREMENTS §6); the contract assumes none for the local MVP.

## Conventions

- List responses: `{"count": n, "results": [...]}`. Default page size 50.
- Validation error (400): `{"errors": {"field": ["message"]}}`. Non-field errors use the key `non_field`.
- Other errors: `{"detail": "message"}` with 404, 409, 413 or 500.
- Every response containing a model estimate includes `data_source` and `caveats`.

### Shared objects

```json
"data_source": {
  "data_type": "synthetic",
  "dataset_id": 3,
  "dataset_name": "SYNTHETIC soy mince v1 (seed 42)",
  "n_respondents": 120
}
```

`caveats` is an array of strings. It always includes the "survey choice share, not a sales forecast" line, and the synthetic or sample-size line that applies.

Concept object:

```json
{
  "id": 7, "product_idea": 2, "name": "Tomato fine 500g",
  "flavour": "tomato_onion", "texture": "fine",
  "pack_size_g": 500, "price_kes": 600, "prep_time_min": 15,
  "created_at": "2026-11-27T10:00:00Z"
}
```

Allowed values: `flavour` ∈ plain, tomato_onion, pilau_spice. `texture` ∈ fine, coarse. `pack_size_g` ∈ 250, 500. `price_kes` is pack price, integer 50–2000. `prep_time_min` integer 1–120. After conversion, price per 100 g must lie in 90–150 for analysis. Concepts outside that range can be saved but not analysed.

## Endpoints

### `GET /health/`
200: `{"status":"ok","database":"ok","active_model":"clogit-20261127-ab12cd34"|null,"version":"0.1.0"}`. Returns 503 with `"database":"error"` when the DB is unreachable.

### Products

| Method | Path | Notes |
|---|---|---|
| GET | `/products/` | Query `status`, `q`. Each item includes `concept_count` |
| POST | `/products/` | 201 with the object |
| GET | `/products/{id}/` | Includes `concepts` |
| PATCH | `/products/{id}/` | Partial update |
| DELETE | `/products/{id}/` | 204. Cascades to concepts. Analysis runs are kept with their stored concept snapshots |

Product object:

```json
{
  "id": 2, "name": "Soy mince classic", "category": "meat_alternative",
  "main_ingredient": "soy protein", "intended_use": "Sukuma and stew",
  "target_consumer": "Urban households that cook beef stew weekly",
  "status": "idea", "image_url": "", "concept_count": 2,
  "created_at": "...", "updated_at": "..."
}
```

`status` ∈ idea, concept_testing, prototype, pilot, launched, archived.

### Concepts

| Method | Path | Notes |
|---|---|---|
| GET | `/concepts/` | Query `product_idea` |
| POST | `/concepts/` | 201. Maximum 3 concepts per request group is enforced in the UI, not the API |
| GET, PATCH, DELETE | `/concepts/{id}/` | Proposed addition, needed to edit and remove concepts |

### Research

`GET /research/summary/` returns:

```json
{
  "datasets": [{
    "id": 3, "name": "SYNTHETIC soy mince v1 (seed 42)", "data_type": "synthetic",
    "source": "ml_engine.synthetic seed 42", "imported_at": "...",
    "n_respondents": 120, "n_tasks": 960, "validation_status": "valid"
  }],
  "coverage": {"respondents": 120, "tasks": 960, "none_rate": 0.14,
    "levels": {"flavour": {"plain": 640, "tomato_onion": 640, "pilau_spice": 640}}},
  "training_readiness": {
    "ready": true,
    "checks": [{"name": "min_respondents", "required": 30, "actual": 120, "passed": true}]
  },
  "active_model": {"version": "...", "data_type": "synthetic", "trained_at": "..."}
}
```

`POST /research/import/` multipart: `file` (CSV), `name`, `data_type` (real, synthetic, published), `source`, optional `source_citation` (required for published), `design_version` (default `soy_mince_v1`), `commit` (`true`/`false`, default false).

200 response (preview or commit):

```json
{
  "committed": false, "dataset_id": null,
  "rows_read": 40, "valid": 37, "rejected": 3,
  "errors": [{"row": 12, "column": "task_4", "message": "Missing value"}],
  "warnings": [{"row": 5, "column": "age_band", "message": "Unrecognised value, set to null"}],
  "dropped_columns": ["email"],
  "coverage": {"respondents": 37, "levels": {}},
  "preview": [{"row": 2, "status": "valid", "values": {"respondent_code": "R001", "block": 1}}]
}
```

400 for file-level errors (missing required columns, bad type). 413 above the size cap. When `commit=true` and `rejected > 0`, the valid rows are imported only if `allow_partial=true`; otherwise the response is 400 with the same body and `committed=false`.

`GET /research/responses/`: query `dataset`, `page`. Items: `respondent_code`, `block`, `age_band`, `region`, `meat_frequency`, `n_tasks`, `dataset_id`, `data_type`.

Proposed additions: `GET /research/datasets/` and `DELETE /research/datasets/{id}/` (requires `?confirm=true`, and the UI states the consequence first).

### Analysis

`POST /analysis/train/` (proposed addition) body `{"dataset_id": 3}`. 201:

```json
{
  "model_version": "clogit-20261127-ab12cd34",
  "data_source": {},
  "evaluation": {
    "split": {"method": "grouped_holdout", "train_respondents": 96, "test_respondents": 24,
              "train_tasks": 768, "test_tasks": 192},
    "metrics": {
      "clogit": {"log_loss": 0.0, "top1_accuracy": 0.0, "pseudo_r2": 0.0},
      "binary_logistic_comparison": {"log_loss": 0.0, "top1_accuracy": 0.0},
      "baseline_uniform": {"log_loss": 1.0986, "top1_accuracy": 0.0},
      "baseline_frequency": {"log_loss": 0.0, "top1_accuracy": 0.0}
    }
  },
  "caveats": []
}
```

Numbers above are placeholders for shape only. Real values come from training. 400 when readiness checks fail, with the failing checks listed.

`GET /analysis/model/` returns the active model or 404 `{"detail":"No trained model"}`:

```json
{
  "model_version": "...", "model_type": "L2-regularised conditional logit",
  "trained_at": "...", "data_source": {}, "evaluation": {},
  "part_worths": [{"attribute": "flavour", "level": "pilau_spice", "utility": 0.0,
                   "reference": false}],
  "attribute_importance": [{"attribute": "price_per_100g_kes", "importance_pct": 0.0}],
  "price_sensitivity": {"available": true, "points": [{"price_per_100g_kes": 90, "share": 0.0}]},
  "supported_levels": {"flavour": ["plain","tomato_onion","pilau_spice"], "price_per_100g_kes": {"min": 90, "max": 150}},
  "untested_attributes": ["prep_time_min"],
  "caveats": []
}
```

`POST /analysis/compare/` body:

```json
{ "product_idea": 2, "concepts": [ {"concept_id": 7}, {"name":"Unsaved","flavour":"plain","texture":"coarse","pack_size_g":250,"price_kes":225,"prep_time_min":10} ] }
```

2 or 3 concepts. Each is either a saved `concept_id` or inline attributes. 201:

```json
{
  "analysis_id": 15, "model_version": "...", "created_at": "...",
  "data_source": {}, "evaluation": {},
  "results": [{
    "name": "Tomato fine 500g", "concept_id": 7,
    "choice_probability": 0.0, "utility": 0.0,
    "contributions": [{"attribute": "flavour", "level": "tomato_onion", "utility": 0.0}],
    "constant": 0.0
  }],
  "none_probability": 0.0,
  "attribute_importance": [],
  "price_sensitivity": {},
  "untested_attributes": ["prep_time_min"],
  "recommendation": {"rule": "synthetic_data", "text": "...", "evidence": {}},
  "caveats": []
}
```

Invariant: `sum(results[].choice_probability) + none_probability = 1 ± 1e-6`. Errors: 400 with per-concept field errors for unsupported levels or fewer than 2 concepts; 409 when no model is trained.

`GET /analysis/history/`: query `product_idea`. Items: `analysis_id`, `created_at`, `model_version`, `data_type`, `concept_names`, `top_concept`, `top_probability`. `GET /analysis/history/{id}/` (proposed) returns the stored compare response.

## Frontend types

`frontend/src/types/api.ts` mirrors this document by hand. A contract test in the backend asserts the field names in this document.

## Implementation notes (Prompt 2)

Fields added during implementation, on top of the shapes above:

- List responses also carry DRF's `next` and `previous`.
- `research/summary/` adds `respondents_by_type` and `coverage.respondents_all_datasets` / `tasks_all_datasets`.
- `research/import/` adds `ignored_columns` (for example the Google Forms `Timestamp`) and `data_type`. Each preview row has `messages`. When `commit=true` succeeds, the status is **201**.
- `analysis/model/` and `analysis/train/` add `coefficients`, `fit_info`, `part_worths` and `price_sensitivity.reference_concept`.
- `analysis/compare/` adds `model_type`, `none_utility`, `part_worths`, `recommendations` (every rule that fired; `recommendation` is the first), and per result `attributes` and `price_sensitivity` (the concept's share across KES 90–150 per 100 g in steps of 10).
- Compare validation errors are keyed by concept index: `{"errors": {"concepts": {"1": {"price_kes": ["..."]}}}}`.
- `DELETE /research/datasets/{id}/?confirm=true` returns 409 when a trained model uses the dataset.

## Hackathon extensions

### `POST /analysis/simulate/`

Runs a CPU-only coefficient-sensitivity market simulation.

```json
{
  "concepts": [
    {"name":"A","flavour":"plain","texture":"fine","pack_size_g":250,"price_kes":225,"prep_time_min":10},
    {"name":"B","flavour":"tomato_onion","texture":"coarse","pack_size_g":500,"price_kes":600,"prep_time_min":15}
  ],
  "n_sims": 1000,
  "coefficient_uncertainty": 0.10,
  "seed": 42
}
```

The response contains median, 2.5% and 97.5% share sensitivity bands and explicitly states that these are not a Bayesian posterior or market forecast.

### `POST /analysis/segments/`

Returns KMeans clusters based on selected-alternative choice profiles. It is not demographic segmentation and does not infer identity.

### `GET /analysis/dashboard/`

Returns dataset, respondent, choice-task, analysis-run and active-model counts.

### `POST /analysis/agent/`

Accepts `{"query":"..."}`. It retrieves local project evidence and, when `BEDROCK_MODEL_ID` and AWS credentials are configured, calls Bedrock using AWS Bedrock Converse. Otherwise it returns a clearly labelled local fallback.

### `POST /analysis/bootstrap/`

Resamples complete respondents and refits the conditional logit. Accepted parameters are `concepts`, `n_bootstrap` (100–500) and `seed`. The response contains each concept's median adoption probability and 2.5%/97.5% bounds. Synthetic or real survey provenance is returned in `data_source`, and all intervals include the caveat that they inherit dataset bias.
