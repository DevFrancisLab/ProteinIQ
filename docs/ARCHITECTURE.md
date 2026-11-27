# Architecture

Status: **proposal for approval**. Nothing is implemented.

## 1. Overview

```
Browser (React + Vite SPA)
   │  HTTPS/JSON, /api/v1
   ▼
Django REST API ──────────► PostgreSQL
   │   apps: accounts, products, research, analysis
   │
   └─ imports ─► ml_engine/  (pure Python: pandas, NumPy, SciPy, scikit-learn)
                    │
                    └─ model artifacts on local disk (MODEL_DIR)
```

Three rules keep the system simple:

1. `ml_engine` has no Django imports. It takes DataFrames and returns plain Python objects. Django code adapts between the two.
2. The frontend talks only to `/api/v1`, through one typed service layer.
3. Training is synchronous in the MVP (seconds on a small dataset). No Celery or queue.

## 2. Components

| Component | Responsibility |
|---|---|
| `frontend/` | Five pages, design system, typed API client, charts |
| `backend/accounts` | User model. Auth is optional (open decision 3) |
| `backend/products` | `ProductIdea`, `ProductConcept`, CRUD |
| `backend/research` | `ResearchDataset`, `ConsumerResponse`, `ChoiceTask`, CSV import and validation, synthetic dataset command |
| `backend/analysis` | `AnalysisRun`, `ModelVersion`, train and compare endpoints, recommendation rules |
| `backend/ml_engine` | Feature encoding, conditional logit, baselines, evaluation, explanation |

`ModelVersion` is not in the Prompt 2 model list. It is proposed because the API must expose version and training dataset, and `AnalysisRun` needs a stable reference. It holds version id, dataset FK, metrics JSON, coefficients JSON, artifact path, trained-at, and an `is_active` flag.

## 3. Data flow

**Import.** Upload CSV → `research.importer` parses with pandas → validator returns row-level errors → on commit, rows become `ConsumerResponse` and `ChoiceTask` records inside one transaction (all or nothing).

**Train.** User picks a dataset → `analysis.services.train` builds a DataFrame from `ChoiceTask` rows → `ml_engine.train()` splits by respondent, fits, evaluates → artifact saved → `ModelVersion` row created and marked active.

**Compare.** Frontend posts 2–3 concepts → API validates levels against the active model's supported levels → `ml_engine.predict()` returns probabilities and contributions → `AnalysisRun` stored → response includes data source and caveats → recommendation rules run on the output.

## 4. Repository layout

```
backend/
  manage.py
  config/            settings (base, dev, prod), urls
  accounts/  products/  research/  analysis/
  ml_engine/
    features.py      attribute levels, encoding
    clogit.py        conditional logit likelihood and fit
    baselines.py
    evaluate.py
    explain.py
    synthetic.py     labelled synthetic generator
  tests/
frontend/
  src/{app,components,pages,services,types,styles}
docs/
```

## 5. Key decisions

| Decision | Choice | Reason | Alternative |
|---|---|---|---|
| Model | Conditional logit via SciPy L-BFGS | Matches choice-task structure | scikit-learn binary logistic regression: wrong likelihood for choice sets |
| Training | Synchronous request | Small data, simpler | Celery: unneeded complexity |
| Model storage | JSON coefficients in DB plus joblib-free artifact | Coefficients are the whole model, inspectable | Pickle: opaque and a security risk |
| API types | Hand-written TypeScript types mirroring API_CONTRACT | Fewer tools | OpenAPI generation (add later if time) |
| Charts | Recharts with a shared theme | Specified | |
| Deployment | Out of scope for phase 1 | Per brief | |

Storing the model as JSON coefficients and level lists avoids pickle entirely. Prediction needs only the coefficients and the encoder spec.

## 6. Configuration

Environment variables, all listed in `.env.example`: `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DATABASE_URL`, `CORS_ALLOWED_ORIGINS`, `MODEL_DIR`, `VITE_API_BASE_URL`.

## 7. Security notes

- CSV upload size cap (2 MB) and row cap (20,000).
- Importer drops or rejects personal-identifier columns.
- Parameterised ORM queries only.
- CORS restricted to the configured frontend origin.
- No pickle loading.

## 8. Risks

See PRODUCT_REQUIREMENTS §4.

## 9. Implementation notes (Prompt 2)

- **Python 3.14.10, not 3.12.** Python 3.12 is not installed, and PyPI downloads ran at about 8 KB/s, so the venv uses Kali's system packages. Every test passes on 3.14. Pinning 3.12 in Docker is deferred to deployment.
- **No `MODEL_DIR`.** A model is stored entirely as JSON in `ModelVersion.artifact`. There are no model files.
- **Local PostgreSQL** is a user-owned 18.6 cluster on port 5433, because the system cluster needs sudo.
