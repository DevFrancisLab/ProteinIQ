# Model Benchmark Report

## Method

All four CPU models used the same five feature columns and the same respondent-held-out split:

- 96 train respondents / 768? Option rows: 2,304 rows
- 24 test respondents / 576 option rows
- seed 42
- preprocessing: StandardScaler fitted only on train rows
- task leakage prevention: every row for a respondent was assigned together

Feature space:

1. tomato/onion flavour dummy
2. pilau-spice flavour dummy
3. coarse texture dummy
4. 500 g pack dummy
5. price per 100 g

## Ranked results

| Rank | Model | Accuracy | Precision | Recall | F1 | ROC-AUC | Training | Prediction |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | Gradient Boosting | 69.62% | 56.49% | 38.54% | 45.82% | 66.66% | 0.184 s | 0.002 s |
| 2 | Random Forest | 70.14% | 58.93% | 34.38% | 43.42% | 67.84% | 0.512 s | 0.130 s |
| 3 | XGBoost | 70.14% | 58.93% | 34.38% | 43.42% | 67.82% | 0.080 s | 0.003 s |
| 4 | Logistic Regression | 64.06% | 41.57% | 19.27% | 26.33% | 59.15% | 0.005 s | 0.001 s |

Winner selection used F1 first, because the chosen/not-chosen task has asymmetric error costs, then ROC-AUC as a tie-breaker. Gradient Boosting won.

![Model comparison](docs/images/model_comparison.png)

## Confusion matrices

- Logistic Regression: `[[332, 52], [155, 37]]`
- Random Forest: `[[338, 46], [126, 66]]`
- XGBoost: `[[338, 46], [126, 66]]`
- Gradient Boosting: `[[327, 57], [118, 74]]`

## Why the winner?

Gradient Boosting produced the highest F1 and substantially higher recall than Random Forest/XGBoost on the binary chosen-alternative task. XGBoost was slightly faster and nearly tied in accuracy and F1. Random Forest is retained for interpretability and SHAP support. All results are synthetic and do not establish real consumer lift.
