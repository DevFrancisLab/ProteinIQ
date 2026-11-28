# Evaluation Report

## Evaluation modules

[evaluation.py](backend/ml_engine/evaluation.py) provides:

- accuracy,
- macro precision,
- macro recall,
- macro F1,
- confusion matrix,
- binary ROC-AUC,
- fit time,
- prediction time.

The existing grouped evaluation in [evaluate.py](backend/ml_engine/evaluate.py) remains responsible for respondent leakage-safe choice-task log loss and top-1 accuracy.

## Cross-validation

With fewer than 60 respondents, five grouped folds are used. With at least 60, the primary evaluation is an 20% respondent holdout. These splits keep all tasks from a respondent together.

## Stratification

The current implementation randomly assigns respondents and does not stratify on demographic or response groups. A stronger implementation should stratify at the respondent level while preserving disjoint sets.

## Known omissions

- no bootstrap confidence intervals,
- no class-weighted or weighted-by-task precision/recall baseline,
- no real external test set,
- no Brier score or calibration curve,
- no repeated split seeds,
- no protein-level or sequence-level clustered split.
