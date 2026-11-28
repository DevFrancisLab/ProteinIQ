# ProteinIQ Local Launch Report

Checked on 2026-11-28.

## Repository Status

- Branch: `main`
- Current commit: `5242b2658ab455a3e8695c5fb0975c4cfeb27261`
- Latest commit: `Prepare backend for Render + Neon; harden public API; reject non-JSON API responses`
- Synced with `origin/main`; no commits ahead or behind.
- Local launch changes: SQLite files are ignored, and the backend test accepts Django's SQLite in-memory test database.

## Installed Dependencies

- Backend venv: Python 3.11.9. The repository's [.python-version](backend/.python-version) specifies Python 3.12; Python 3.12 is not installed here.
- `pip install -r backend/requirements.txt` completed successfully. It installed `gunicorn 23.0.0`; other required packages were already present.
- `pip check`: no broken requirements or version conflicts.
- Frontend dependencies were already installed; `npm ls --depth=0` passed, so `npm install` was not needed.
- Optional ML dependencies SHAP and XGBoost are installed. Optional `boto3` is not installed; live Bedrock calls are not configured.

## Database Status

- Settings require `DATABASE_URL`. The local PostgreSQL service listens on port 5432, but the repository example targets port 5433 and the available PostgreSQL connection rejected the attempted connection because no password was supplied.
- For this local launch, an ignored `backend/.env` selects SQLite at `backend/db.sqlite3`. The file exists and is ignored by Git.
- `python manage.py migrate --noinput`: all migrations completed successfully.
- `python manage.py bootstrap_demo`: created 1 synthetic dataset with 120 respondents and an active model (`clogit-20261128-f6ce52a1`). The data is explicitly synthetic, not consumer research.
- `manage.py check` reported no issues; `makemigrations --check --dry-run` reported no changes.

## Backend Status

- Running at `http://127.0.0.1:8000`; Django reported no startup warnings.
- Health: `GET /api/v1/health/` returned HTTP 200 with database status `ok`.
- API checks passed: dashboard (200), product list (200), comparison (201), segments (200), market simulation (200), bootstrap intervals (200, 100 iterations), and AI insights (200, local provider).
- `python -m pytest -q`: 93 tests passed. The test checking for a local test DB was adjusted to allow SQLite's shared in-memory database name.

## Frontend Status

- Running at `http://127.0.0.1:5173`.
- `npm run build`: passed.
- `npm run test -- --reporter=dot`: 119 tests passed. Existing React Router and Recharts warnings appeared in test output.
- The Vite `/api` proxy successfully reached the Django health and products endpoints.
- Playwright E2E: 14 of 18 passed. Both Product Studio workflows passed, including create/save/compare and the mobile accessibility/overflow check. Four styleguide viewport tests failed because the search placeholder text is wider than its field (at 1440, 1280, 1024, and 375 px); this does not block the Product Studio flow.
- The AI Insights page was verified in Chrome against the running backend, including source provenance, synthetic-data warning, and respondent-bootstrap intervals.
- Workspace metrics and recent analyses, product idea creation with direct Studio navigation, and the consumer research CSV validation preview were verified in Chrome. The browser test product was removed; CSV validation was preview-only and did not add a dataset.

## ML Module Status

- `python -m ml_engine.judge_benchmark` and `python -m ml_engine.judge_storytelling` both completed successfully.
- SHAP 0.51.0 and XGBoost 3.2.0 imported and ran in the benchmark. Generated benchmark JSON, dataset summaries, SHAP/feature-importance images, segmentation, digital-twin, and market-simulation assets exist.
- Consumer segmentation, digital-twin/market simulation, bootstrap confidence intervals, and product recommendations were exercised successfully through tests and API calls.
- The AI Insights flow assembles active-model evaluation and explainability, the latest saved comparison, respondent segments, 250-run digital-twin sensitivity, and 100 respondent-bootstrap intervals before calling the language-model adapter. It does not retrain the active model.
- The Bedrock adapter's offline/local fallback returned successfully. Live Bedrock was not tested because no model ID, AWS credentials, or region are configured; `boto3` remains an optional dependency.

## URLs

- Backend: `http://127.0.0.1:8000`
- Frontend: `http://127.0.0.1:5173`
- Health: `http://127.0.0.1:8000/api/v1/health/`

## Issues Found

- The active venv uses Python 3.11.9 instead of the repository's specified Python 3.12. The current build and tests pass on 3.11.9.
- PostgreSQL credentials for this machine were unavailable, so the local app uses SQLite. Production PostgreSQL/Neon connectivity was not tested.
- Four ancillary styleguide E2E viewport checks fail on search placeholder width. Product Studio E2E checks and the frontend build pass.
- Live Bedrock integration is unconfigured; the local fallback is working.

## Recommended Fixes

- Install Python 3.12 and recreate the venv if exact runtime parity with the repository is required.
- If PostgreSQL is preferred locally, set `DATABASE_URL` to a reachable database with valid credentials; otherwise keep the local SQLite configuration.
- Widen the styleguide search field or shorten its responsive placeholder to satisfy the failing viewport checks.
- To use live Bedrock, install the optional ML requirements and configure `BEDROCK_MODEL_ID`, `AWS_REGION`, and AWS credentials.
