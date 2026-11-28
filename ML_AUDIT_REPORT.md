# ML Audit Report

**Audit scope:** cloned repository, original code, synthetic data, tests, API and frontend.  
**Important finding:** the repository is a consumer-choice model for soy-mince products, not a protein amino-acid secondary-structure predictor. No protein sequence, structure, PDB, FASTA or secondary-structure dataset exists. Therefore protein-specific assumptions, metrics and models cannot be honestly reproduced from this repository.

## Executive architecture

```text
CSV respondent answers
  -> Django research importer
  -> choice-task records
  -> dummy/standardised alternative features
  -> L2 conditional logit
  -> choice probabilities + explainability
  -> REST API + React UI
```

## Components

| Area | Current implementation |
|---|---|
| Application | Django REST Framework backend, React/TypeScript/Vite frontend |
| ML package | `backend/ml_engine` with NumPy/SciPy |
| Primary model | L2-regularised conditional logit |
| Baselines | Uniform probability, frequency, pooled binary logistic |
| Features | flavour, texture, 250/500 g pack, price per 100 g |
| Dataset | Generated respondent simulations only |
| Training | respondent-grouped holdout or 5-fold grouped CV |
| Storage | Django JSON artifact, SQLite/PostgreSQL compatible |
| Explainability | coefficients, part-worths, attribute importance, price sensitivity |

## Pipeline in beginner language

Each respondent sees two product alternatives plus “none of these.” The model learns how attributes affect the appeal of an alternative and converts relative appeal into probabilities. It never compares absolute product prices without a survey context.

## Data and preprocessing

The synthetic generator creates 120 respondents by default and eight tasks per respondent. CSV import rejects duplicate respondent codes and invalid answers. Missing values are not accepted in required fields. The design has 48 profile slots and task assignments in `soy_mince_v1_design.csv`. Price is converted to KES per 100 g and scaled around 120 with scale 30.

## Training

The conditional logit maximises the likelihood that the observed choice is selected, with L2 regularisation. It uses SciPy L-BFGS-B and an analytic gradient. β for the “none” alternative is unpenalised. The final coefficients are refitted on all respondents after evaluation.

## Evaluation

When at least 60 respondents exist, a random 20% respondent holdout is used. For smaller datasets, 5-fold respondent-grouped cross-validation is used. The split prevents respondent tasks from appearing in both train and test. Metrics: log loss, top-1 accuracy and McFadden pseudo-R².

## Strengths

- Honest respondent-grouped split
- Analytic conditional-choice likelihood
- Validation and unsupported-level rejection
- Deterministic synthetic-data workflow
- JSON model artifact rather than pickle
- Explicit synthetic-data caveats
- API/model tests and frontend tests

## Weaknesses

1. `README.md` says the repository previously had no application code, contrary to the implemented codebase.
2. Synthetic data cannot establish real consumer accuracy.
3. A shared preference vector assumes no respondent heterogeneity.
4. Conditional logit does not model random utility taste variation between respondents.
5. No confidence intervals or bootstrap uncertainty are currently reported.
6. Precision, recall and F1 are not reported for choice outcomes.
7. No duplicate alternative/task leakage audit is persisted.
8. No real sampling or external validation dataset.
9. No authentication in the MVP API.
10. The project name “ProteinIQ” implies protein biology while the implemented domain is alternative-protein consumer choice.

## Biological assumptions

None are made in the current implementation. Any reference to secondary structure, amino-acid residues or protein language models would be unsupported. The actual domain assumption is that four product attributes explain consumer choice for soy mince.
