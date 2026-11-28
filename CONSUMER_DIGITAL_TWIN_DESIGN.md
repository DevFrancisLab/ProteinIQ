# Consumer Digital Twin and Market Simulation Design

## Purpose

A digital twin in this repository is a **statistical simulation entity** derived from respondent choice profiles. It is not a person and does not reproduce a real individual's private preferences.

## Architecture

```text
Choice survey CSV
  -> respondent/choice-task records
  -> conditional-logit coefficients
  -> KMeans choice-profile segments
  -> coefficient-perturbation market simulation
  -> 95% sensitivity intervals
  -> rule/Bedrock recommendation
  -> dashboard/API
```

## Segmenting

The implementation currently clusters each respondent by the mean feature profile of their selected alternatives. It uses KMeans on scaled, choice-derived vectors:

- flavour dummies,
- texture dummy,
- pack size dummy,
- price per 100 g,
- none represented as the zero feature vector.

It requires at least `k` respondents and reports segment size and mean profile. It does not infer immutable traits or make demographic claims.

## Market simulation

The current `/api/v1/analysis/simulate/` endpoint draws independent normal coefficient perturbations around fitted coefficients. The scale is controlled by `coefficient_uncertainty`; the default is 10%.

This is **not** a Bayesian posterior, covariance estimate or calibrated market forecast. It is useful for:

- demonstrating sensitivity,
- showing whether product rankings remain stable,
- giving an uncertainty story for hackathon demos.

Before commercial use, replace it with respondent bootstrap coefficients or a fitted mixed-logit covariance.

## CPU/AWS deployment

- SageMaker CPU endpoint or ECS/Django container can host inference.
- Random Forest/XGBoost/Gradient Boosting can run on SageMaker CPU.
- Bedrock can generate guarded summaries and is called only when configured.
- Retrieval can start with local Markdown TF-IDF and move to Bedrock Knowledge Bases.
- KMeans and simulations use NumPy/scikit-learn and need no GPU.

## API endpoints

| Endpoint | Purpose |
|---|---|
| `POST /analysis/simulate/` | coefficient sensitivity and share intervals |
| `POST /analysis/segments/` | choice-profile KMeans clusters |
| `GET /analysis/dashboard/` | dataset and analysis counts |
| `POST /analysis/agent/` | evidence-grounded recommendation |
