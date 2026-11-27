# ProteinIQ backend

Django REST API plus the standalone `ml_engine` package.

## Local setup

The environment this was built in had slow PyPI downloads, so the venv reuses Kali's system packages (Django, NumPy, SciPy, pandas, psycopg, pytest). On another machine, a plain venv with `pip install -r requirements.txt` works.

```bash
cd backend
python3 -m venv --system-site-packages .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env            # then set DJANGO_SECRET_KEY
```

### PostgreSQL without sudo (as used here)

```bash
PGBIN=/usr/lib/postgresql/18/bin; D=~/.local/share/proteiniq-pg
$PGBIN/initdb -D $D/data -U "$USER" --auth=trust      # first time only
$PGBIN/pg_ctl -D $D/data -o "-p 5433 -k $D -c listen_addresses=localhost" -l $D/pg.log start
createdb -h localhost -p 5433 proteiniq                # first time only
```

`--auth=trust` is for local development only.

## Commands

```bash
.venv/bin/python manage.py migrate
.venv/bin/python manage.py generate_synthetic_dataset --respondents 120 --seed 42
.venv/bin/python manage.py train_model <dataset_id>
.venv/bin/python manage.py runserver 127.0.0.1:8000
.venv/bin/python -m pytest
python -m ml_engine.design        # regenerate the survey design CSV (seed 2026)
```

## Layout

| Path | Contents |
|---|---|
| `config/` | settings (env-driven), URLs, health view, error format |
| `accounts/` | custom `User` (no login in the MVP) |
| `products/` | `ProductIdea`, `ProductConcept`, CRUD |
| `research/` | datasets, responses, choice tasks, CSV importer, synthetic command |
| `analysis/` | `ModelVersion`, `AnalysisRun`, train / compare / history, recommendation rules |
| `ml_engine/` | features, conditional logit, baselines, evaluation, explanations, design, synthetic generator (no Django imports) |
| `tests/` | pytest: `ml/` engine tests, plus model, CSV and API tests |
