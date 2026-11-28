# Model Comparison

The benchmark is an honest option-level binary comparison on synthetic respondent-held-out rows. It predicts whether an alternative is chosen versus not chosen. It does not replace the conditional logit, because that model uses task-level probabilities.

## Results

| Model | Accuracy | Macro precision | Macro recall | Macro F1 | ROC-AUC | Train s | Inference s |
|---|---:|---:|---:|---:|---:|---:|---:|
| Random Forest | 70.1389% | 65.8867% | 61.1979% | 61.5690% | 0.677958 | 0.361 | 0.095 |
| XGBoost | 70.1389% | 65.8867% | 61.1979% | 61.5690% | 0.678501 | 0.043 | 0.003 |
| LightGBM | 70.1389% | 65.8867% | 61.1979% | 61.5690% | 0.679342 | 0.061 | 0.006 |
| Gradient Boosting | 69.6181% | 64.9858% | 61.8489% | 62.3553% | 0.673306 | 0.137 | 0.002 |
| Simple MLP | 68.5764% | 64.6030% | 55.8594% | 53.6325% | 0.649815 | 0.974 | 0.001 |
| KNN | 67.7083% | 62.1905% | 59.3750% | 59.6036% | 0.651279 | 0.009 | 0.011 |
| Logistic Regression | 64.0625% | 54.8728% | 52.8645% | 51.2844% | 0.591532 | 0.020 | 0.001 |

## Confusion matrix

All top tied models: `[[338, 46], [126, 66]]` for not-chosen/chosen option rows. Gradient Boosting has the highest macro F1 in this run: 62.3553%. Therefore:

- **Best option-level macro-F1 model:** Gradient Boosting
- **Best ROC-AUC:** LightGBM
- **Fastest overall low-cost champion:** XGBoost

This benchmark is synthetic and uses a binary conversion, so the deployed production choice model remains the conditional logit until real choice-set validation proves another model superior.
