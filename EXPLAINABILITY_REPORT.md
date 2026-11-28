# Explainability Report

## Conditional logit

The deployed model explains predictions through:

- coefficient signs,
- part-worth utility for each categorical level,
- attribute importance,
- per-alternative feature contributions,
- price-sensitivity curves.

Example: the tomato/onion coefficient is positive, indicating higher estimated appeal than plain flavour, other attributes held constant. The negative price coefficient indicates lower utility as price per 100 g rises.

## How to answer “why?”

The UI/API should say:

1. Compare the utility of the predicted option.
2. Name the largest positive and negative attribute contributions.
3. Mention uncertainty and sampling caveats.
4. State that the result is a survey choice share, not a sales forecast.

## Tree models

Random Forest, XGBoost and LightGBM support feature importance and, with real deployment, permutation importance or SHAP. The current comparison should not claim causal explanations.

## Neural models

The MLP has no applicable attention mechanism. Attention and transformer visualisations require an actual sequence-level architecture and are not present.

## Confidence

Choice probabilities are model scores. They do not become biological confidence or guarantee a real respondent. Calibration and bootstrapped uncertainty intervals should be added before deployment on real data.
