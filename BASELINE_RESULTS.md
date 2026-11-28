# Baseline Results

**Reproduction date:** 2026-11-28  
**Dataset:** synthetic soy-mince choice survey, seed 42, 120 respondents, 960 tasks  
**Environment:** Windows, Python 3.11.9, NumPy 2.4.6, SciPy 1.17.1, scikit-learn 1.9.1

## Reproduction

| Check | Result |
|---|---|
| Backend tests | 65 passed |
| Frontend tests | 99 passed |
| Frontend build | passed |
| API health | passed |
| API model endpoint | passed |
| Synthetic generation | 120 respondents / 960 tasks |
| Split | 96 train respondents / 24 test respondents |

## Choice-task metrics

| Model | Log loss | Top-1 accuracy | Pseudo-R² |
|---|---:|---:|---:|
| L2 conditional logit | 1.008633 | 50.5208% | 0.081903 |
| Binary logistic comparison | 1.001383 | 50.5208% | — |
| Frequency baseline | 1.046647 | 41.6667% | — |
| Uniform baseline | 1.098612 | 41.6667% | 0.000000 |

## Precision, recall and F1

The original choice-task pipeline does not emit class-level precision/recall/F1. It reports top-1 accuracy over A, B and “none.” The enhanced option-level comparison is reported in `MODEL_COMPARISON.md`.

The confusion matrix for the original 960-task outcome was not emitted by the baseline code. It is now considered a required evaluation enhancement rather than an original published result.

**Correct interpretation:** These metrics are evidence that the training code works on a generated dataset, not evidence of real-world consumer prediction accuracy.
