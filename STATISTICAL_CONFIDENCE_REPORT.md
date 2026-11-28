# Statistical Confidence Report

## Confidence upgrade

The original "Product A wins" result is not enough. The report now states:

| Concept | Median/bootstrap adoption | 95% interval |
|---|---:|---:|
| Product A | 67.72% | 60.67%–74.28% |
| Product B | 15.22% | 11.15%–20.60% |
| None | 16.84% | 13.95%–20.16% |

These values came from 200 respondent-bootstrap refits of the conditional logit on synthetic tasks.

## Method

1. Identify unique respondents.
2. Resample complete respondent IDs with replacement.
3. Refit conditional logit for each bootstrap sample.
4. Predict the same product concepts.
5. Take the 2.5%, 50% and 97.5% percentiles.

This preserves respondent groups and avoids task-level leakage inside resamples.

## API

`POST /api/v1/analysis/bootstrap/`

Accepted parameters:

- `concepts`
- `n_bootstrap`, minimum 100
- `seed`

The endpoint returns median adoption plus lower and upper 95% bounds.

## Market simulation

Coefficient-perturbation simulation remains available at `/analysis/simulate/`; it is explicitly labelled as sensitivity, not a Bayesian posterior.

## Limitations

- 200 resamples are a demo scale; production should use at least 1,000.
- The bootstrap distribution inherits dataset bias.
- Synthetic data intervals do not represent Kenyan consumer uncertainty.
- Intervals describe model/resampling uncertainty, not causal treatment effects.
