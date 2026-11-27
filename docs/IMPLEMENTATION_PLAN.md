# Implementation plan

Status: **draft for approval**. No task is started.

Effort: S under half a day, M about a day, L more than a day. Estimates are rough.

## Phase 0: foundations

| ID | Task | Depends on | Size | Done when |
|---|---|---|---|---|
| F-1 | Add design files to `docs/design/` | (user) | S | Both files present |
| F-2 | Python 3.12 venv, Django project, DRF, PostgreSQL, `.env.example`, pytest | none | S | `pytest` runs, `/health/` returns ok |
| F-3 | Vite React TS project, Tailwind, ESLint, Vitest | none | S | `npm run build` and `npm test` pass |

## Phase 1: backend and ML (Prompt 2)

| ID | Task | Depends on | Size |
|---|---|---|---|
| B-1 | Models and migrations for products, research, analysis | F-2 | M |
| B-2 | Product idea and concept CRUD with validation | B-1 | M |
| M-1 | `ml_engine` features and encoder | F-2 | S |
| M-2 | Conditional logit likelihood, gradient test, fit | M-1 | M |
| M-3 | Baselines, grouped split, metrics | M-2 | M |
| M-4 | Explainability: part-worths, importance, contributions, price curve | M-2 | M |
| M-5 | Synthetic generator and management command | M-1 | S |
| R-1 | CSV parser, validator, row-level errors | B-1 | M |
| R-2 | Import endpoint, preview and commit, summary, responses | R-1 | M |
| R-3 | Google Forms mapping and the design file | R-1 | M |
| A-1 | Train service and `ModelVersion` storage | M-3, M-4, B-1 | M |
| A-2 | Compare endpoint, `AnalysisRun`, history, recommendation rules | A-1, B-2 | M |
| A-3 | API contract tests against `API_CONTRACT.md` | A-2, R-2 | S |

Gate: backend tests and AI tests pass before the frontend integration begins.

## Phase 2: frontend (Prompt 3)

| ID | Task | Depends on | Size |
|---|---|---|---|
| U-1 | Tokens, Tailwind config, fonts | F-1, F-3 | S |
| U-2 | App shell: sidebar, header, data notice card | U-1 | M |
| U-3 | `/styleguide` route. **Stop for approval.** | U-2 | M |
| U-4 | Shared components and chart containers with table toggle | U-3 | M |
| U-5 | Typed API service layer | A-3 | S |
| U-6 | Product Studio | U-4, U-5 | L |
| U-7 | AI Insights | U-6 | L |
| U-8 | Consumer Research | U-4, U-5 | M |
| U-9 | Workspace and Product Ideas | U-4, U-5 | M |
| U-10 | Responsive and accessibility pass | U-6–U-9 | M |

U-5 can use mocked responses typed to the contract while the backend is being finished, but no hardcoded predictions ship.

## Phase 3: integration (Prompt 4)

| ID | Task | Depends on |
|---|---|---|
| I-1 | CORS, base URL, full workflow run | Phases 1 and 2 |
| I-2 | Playwright demo test and screenshots | I-1 |
| I-3 | Demo dataset, trained model, limitations notices checked | I-1 |
| I-4 | Run all test suites and record real results | I-2 |

## Phase 4: deployment (Prompt 5)

Plan, cost estimate and options first. No resources created without approval.

## Critical path

F-2 → M-1 → M-2 → M-3/M-4 → A-1 → A-2 → A-3 → U-5 → U-6 → U-7 → I-1 → I-2.

## Cut order if time runs short

1. Product image upload, duplicate concept, bootstrap intervals.
2. Price sensitivity chart (keep part-worths and importance).
3. Published dataset type.
4. History detail endpoint.

Never cut: data labels, held-out evaluation, limitations notices, table views of charts.

## Approval gates

1. This documentation set (now).
2. After backend and AI tests pass.
3. After `/styleguide`.
4. Before any AWS resource.
