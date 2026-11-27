# ProteinIQ

ProteinIQ is a web platform that helps alternative-protein food businesses test product configurations with a consumer choice model before investing in development and production. The first demonstration category is **soy-based mince for the Kenyan market**.

> **Status: planning.** This repository contains documentation only. No application code, trained model, database or test results exist yet. Nothing described as a feature below has been built or verified.

## What it will do

1. Collect consumer preference data from choice-based surveys (CSV import from Google Forms).
2. Let a user define product ideas and up to three comparison concepts.
3. Estimate the share of choices each concept would win, using a trained choice model.
4. Explain which attributes (flavour, texture, pack size, price) drive the estimate.
5. Suggest the next consumer experiment, derived from model output and data gaps.

ProteinIQ predicts **stated choices in a survey**. It does not predict sales and must not be presented as doing so.

## Data honesty

Every number in the product carries one of five labels:

| Label | Meaning |
|---|---|
| Measured | Imported responses from real respondents |
| Published | Taken from cited published research |
| Assumption | A planning input chosen by the team |
| Synthetic | Generated for development and demos. Never shown as consumer findings |
| Model estimate | Output of the trained model, with caveats |

## Planned stack

React + TypeScript + Vite, Tailwind CSS, Recharts, lucide-react / Django REST Framework / PostgreSQL / a separate `ml_engine` Python package (pandas, NumPy, SciPy, scikit-learn) / pytest, Vitest, Playwright.

## Documentation

| Document | Purpose |
|---|---|
| [PRODUCT_REQUIREMENTS](docs/PRODUCT_REQUIREMENTS.md) | Requirements with acceptance criteria, scope, risks |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Components, data flow, repository layout |
| [DATA_STRATEGY](docs/DATA_STRATEGY.md) | Survey design, CSV format, validation, data labels |
| [ML_DESIGN](docs/ML_DESIGN.md) | Choice model, evaluation, explainability |
| [API_CONTRACT](docs/API_CONTRACT.md) | REST endpoints and payloads |
| [DEMO_SCRIPT](docs/DEMO_SCRIPT.md) | Judge demonstration flow |
| [IMPLEMENTATION_PLAN](docs/IMPLEMENTATION_PLAN.md) | Ordered tasks and dependencies |

## Design authority

`docs/design/design-system.md` and `docs/design/house-style-reference.webp` define the visual language. **These two files are not yet in the repository.** They must be added before frontend work starts.
