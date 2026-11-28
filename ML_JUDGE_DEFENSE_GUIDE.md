# ML Judge Defense Guide

## Why Random Forest?

Random Forest handles nonlinear interactions and gives a fast, understandable tabular benchmark. It provides native and SHAP-compatible feature importance.

## Why XGBoost?

XGBoost is fast and strong on structured tabular data. It can model nonlinear interactions and was used for SHAP explanations.

## Why not deep learning?

The dataset is small, synthetic and option-level. Deep networks are less sample efficient and harder to explain. CPU classical models are faster and more appropriate.

## Why not LLM fine-tuning?

Fine-tuning would require GPU, more labelled data and a narrower inference stack. AWS Bedrock is used for recommendation synthesis instead of training.

## Why clustering?

KMeans creates exploratory choice profiles for scenario storytelling. It is CPU-friendly and useful for segment-level what-if analysis.

## Why digital twins?

They turn fitted preference data into reproducible what-if scenarios without implying a real person has been recreated.

## How was leakage prevented?

Splits are grouped by respondent; all task rows for a respondent stay in one partition. Bootstrap also resamples complete respondents. No respondent appears in both train and test.

## How was uncertainty measured?

Two layers are used:

- 95% percentile intervals from respondent bootstrap and conditional-logit refits
- coefficient-perturbation market sensitivity

The latter is clearly not a Bayesian posterior.

## How do we know the model generalizes?

The only honest answer is that a synthetic held-out respondent set is used and real external validation is still required. A real, representative survey must validate accuracy.

## Why is this useful to alternative-protein companies?

Teams can compare concept tradeoffs, understand price sensitivity, segment choice patterns, run CPU market scenarios and generate evidence-grounded next experiments.

## Concise model answer

> ProteinIQ uses CPU classical models for transparent predictions, respondent-level evaluation to prevent leakage, SHAP for explanation, KMeans for exploration and respondent bootstrap for uncertainty. Bedrock can synthesize recommendations, but it does not replace the statistical model.
