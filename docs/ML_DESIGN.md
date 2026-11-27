# ML design

Status: **draft for approval**.

## 1. Task

Given a choice set of two or three product concepts (plus "none"), estimate the probability that a respondent from the training population picks each option. This is a discrete choice problem.

## 2. Features

Per alternative, with reference levels dropped:

| Feature | Encoding |
|---|---|
| `flavour` | dummies for `tomato_onion`, `pilau_spice` (reference `plain`) |
| `texture` | dummy for `coarse` (reference `fine`) |
| `pack_size_g` | dummy for `500` (reference `250`) |
| `price_per_100g_kes` | numeric, centred at 120 and divided by 30 (so one unit = KES 30 per 100 g) |

Six parameters. The "none" option has utility fixed by one alternative-specific constant `β_none`, with all product features zero.

The encoder is a small JSON spec (levels and order). Training and prediction use the same function `encode(alternatives) → matrix`, and a test asserts column order matches the stored spec.

Preparation time is not modelled in v1.

## 3. Model: conditional logit

For task *t* with options *j*, utility `U_tj = x_tj·β` (and `β_none` for none). Choice probability is the softmax over the options in the task:

`P(j | t) = exp(U_tj) / Σ_k exp(U_tk)`

Fit by minimising the negative log-likelihood plus an L2 penalty `λ‖β‖²` (λ = 0.1 default, `β_none` unpenalised) with SciPy L-BFGS and an analytic gradient. This is a real conditional logit likelihood. It is implemented in `ml_engine/clogit.py` with NumPy and SciPy because scikit-learn does not offer it.

The penalty is a regularised (maximum a posteriori) variant, which I will call "L2-regularised conditional logit" in the UI and docs. It is not unpenalised maximum likelihood.

**Comparison model.** scikit-learn `LogisticRegression` fitted on one binary row per alternative (chosen or not) with the same features. It does not enforce one choice per task. It is reported as "pooled binary logistic regression (comparison)", never as a conditional logit. Probabilities for a task are renormalised for evaluation.

The brief recommends scikit-learn logistic regression as a starting point. I propose it as the secondary model and the conditional logit as primary because the data has a choice-set structure. Approve or change.

## 4. Baselines

1. **Uniform**: equal probability across options in each task.
2. **Option-frequency**: probabilities equal to training-set share of A, B and none. This catches position and "none" bias.

## 5. Evaluation

- **Split by respondent**, never by task. Use `GroupShuffleSplit` or an equivalent on `respondent_code`, 80/20, seeded. Tasks of one respondent land entirely in train or entirely in test. A test asserts the respondent sets are disjoint.
- With fewer than 60 respondents, use 5-fold grouped cross-validation instead and report the mean and spread.
- Metrics on held-out tasks: log-loss, top-1 accuracy (picked option equals highest-probability option), and McFadden pseudo-R² against the uniform baseline.
- Report each metric next to both baselines, with train and test respondent and task counts.
- No hyperparameter tuning on the test set. λ is fixed in v1.
- Metrics are stored with the `ModelVersion` and displayed as stored. They are never recomputed or edited in the frontend.

Synthetic-data metrics are labelled synthetic and not presented as evidence of real performance.

## 6. Explainability

- **Part-worths**: coefficients per level, with the reference level at zero. Shown as utility, with a plain-language reading ("coarse texture raises the appeal score by X versus fine, other things equal").
- **Attribute importance**: for each attribute, the range of part-worths across its levels divided by the sum of ranges, expressed as a percentage. Price range uses the tested price span.
- **Per-concept contributions**: for each concept, `x_j·β` split by attribute. Contributions plus the constant sum to utility (tested).
- **Price sensitivity**: predicted share of a reference concept as price moves across the tested levels, others fixed. Only the tested range is shown.
- **Uncertainty (optional)**: bootstrap over respondents, 200 resamples, 90% intervals.

## 7. Prediction rules

- A concept with an attribute level outside the model's supported levels returns a validation error naming the attribute and the supported levels. There is no extrapolation. Price must lie within the tested per-100 g range (90–150). Pack price is converted to per-100 g.
- Predictions are shares among the presented concepts and "none", for a respondent like those in the training data.
- The response states: "Estimated choice share in a survey task. It is not a sales forecast."

## 8. Recommendation rules (no LLM)

Rules run on model output and return a recommendation with the numbers cited.

| Condition | Recommendation |
|---|---|
| Training data is synthetic | "Collect real responses before acting on these results." (always first) |
| Top-two concepts' probability gap under 0.05 | "These concepts are close. Test them head to head with more respondents." |
| An attribute has importance above 40% | "Test more levels of {attribute}. It drives most of the choice." |
| A coefficient's bootstrap interval includes zero (when intervals exist) | "The effect of {level} is unclear at this sample size." |
| Price coefficient is positive or not significant | "Price effect is not clearly measured. Widen the price range in the next survey." |
| Otherwise | "Run a validation survey on the leading concept with a larger, more varied sample." |

## 9. Reproducibility and storage

- Fixed seeds for split and bootstrap. Same data and seed give the same coefficients (tested to 1e-8).
- A model is stored as JSON: encoder spec, coefficients, λ, metrics, training dataset id, data hash, trained-at, library versions. No pickle.
- Version string: `clogit-YYYYMMDD-<8-char data hash>`.

## 10. Tests required

Gradient check against finite differences. Probabilities sum to 1. Training recovers known coefficients on a large noise-free simulated set (code test only). Respondent leakage test. Encoder order test. Out-of-range level rejection. Contribution sum equals utility. Determinism.

## 11. Known limits

Assumes independence from irrelevant alternatives and one shared preference vector across respondents. No heterogeneity, interactions or segments in v1. Small samples give wide uncertainty.

## 12. Implementation notes (Prompt 2)

Where the build differs from or adds to the plan above:

- **Final model fit.** Metrics come from the respondent-grouped split (or grouped 5-fold CV under 60 respondents). The deployed coefficients are then refitted on all respondents. The API states this in `evaluation.final_model_fit`.
- **Price recommendation rule.** Without bootstrap intervals (optional, not built), the rule only checks whether the price coefficient is zero or positive. It does not test significance.
- **Interval rule** (row 4 of §8) is not active, because bootstrap intervals are not built.
- **Frequency baseline** uses Laplace smoothing (+1 per option) to avoid zero probabilities.
- **Synthetic generator** adds respondent-level taste variation (SD 0.3) on top of the assumed coefficients, plus Gumbel noise. Assumed values are stored in the dataset `metadata`.
- **Design.** `ml_engine/data/soy_mince_v1_design.csv` is generated by `python -m ml_engine.design` (seed 2026). Level counts across the 48 profile slots: flavour 15–17, texture 24/24, pack size 24/24, price 15–17. Largest cross-attribute correlation is 0.10.
