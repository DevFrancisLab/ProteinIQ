# Hackathon Q&A Guide

## Core answers

### Why KNN? Why not AlphaFold/ESMFold?
- The original model was not KNN or a protein structure predictor. It uses conditional logit because the task is consumer choice among alternatives.
- AlphaFold and ESMFold predict 3D structure, not survey choice. They do not answer which soy-mince concept a consumer prefers.
- A future protein feature pipeline could use ESM2 embeddings, but it requires protein sequences and labelled structures or secondary-structure targets.

### Why conditional logit instead of a simpler classifier?
Choice sets contain alternatives and “none.” Conditional logit models the probability that each alternative is selected while enforcing a sum of one per task.

### Where is the AI?
The conditional logit estimates preference parameters from data; the API predicts choice probabilities and explains them. Traditional ML counts as AI. It is not a generative chatbot.

### What is innovative?
The strongest innovation is an honest, reproducible choice-model workflow: grouped respondent validation, API-integrated coefficients, per-concept explanations and explicit real/synthetic provenance.

### How do you know it works?
The 65-test backend suite and 99-test frontend suite pass. Synthetic metrics beat uniform and frequency baselines. This proves pipeline validity, not real consumer value.

### Main limitations
Synthetic data, small sample, no heterogeneity, no real market evidence, no calibration, no uncertainty intervals and no external validation.

### Future improvements
Real survey collection, respondent covariates, mixed logit, calibration, bootstrap confidence intervals, A/B validation and optional protein-language-model modules only after the appropriate protein dataset is integrated.

## 50 difficult questions

1. What exact problem does ProteinIQ solve? It estimates survey choice shares for alternative-protein product concepts.
2. Does it predict protein structure? No.
3. Does it predict sales? No.
4. What is the unit of prediction? One alternative within a choice task.
5. Why include “none”? To represent respondents choosing neither concept.
6. What does accuracy mean? Highest-probability choice equals observed choice.
7. How does conditional logit differ from multinomial logistic regression? It uses alternative-specific features and preserves choice-set structure.
8. Why are respondents kept together? To prevent correlated tasks leaking across split sets.
9. What if fewer than 60 respondents exist? Five grouped folds are used.
10. Is the 50.52% synthetic accuracy good? It is 8.85 percentage points above uniform for this demo.
11. How do you calculate log loss? Negative log probability assigned to the observed choice.
12. What is pseudo-R²? Improvement over uniform probability log loss.
13. Why does the model use L2? It reduces coefficient overfit.
14. Which coefficient is unpenalised? The none-option constant.
15. Is the trained model refitted after evaluation? Yes, on all respondents.
16. Could that invalidate metrics? No, because evaluation coefficients differ and metrics remain held-out.
17. What is a part-worth? A coefficient contribution for an attribute level.
18. What is attribute importance? Relative utility range across tested levels.
19. Is importance causal? No.
20. Can price outside 90–150 be predicted? No.
21. Can untested preparation time be inferred? No.
22. Does texture=coarse imply preference? It means estimated utility relative to fine under the model.
23. What are the data labels? Synthetic, not consumer findings.
24. How many tasks are in the demo? 960.
25. What is the sample unit? Respondent.
26. What is the observation unit? Choice task.
27. What leakage exists? None demonstrated across respondent IDs in the holdout.
28. What leakage could still exist? Duplicate people without consistent identifiers or correlated survey designs.
29. How are duplicates detected? CSV importer rejects duplicate respondent codes.
30. How are missing values handled? Required fields cannot remain missing.
31. Is class balance perfect? No, A/B/none rates are 45.73%, 37.60%, 16.67%.
32. Why run KNN if it is not deployed? It provides a classical benchmark.
33. Is the KNN metric comparable to conditional logit? It is binary option-level, so it is a secondary comparison.
34. What is the best benchmark result? Gradient Boosting macro-F1 and LightGBM ROC-AUC in the option-level run.
35. Did any model beat the conditional logit in task-level real data? No real-data comparison exists.
36. How much runtime cost is acceptable? The demo training times are milliseconds to under one second.
37. What about XGBoost license or dependencies? It is optional and pinned in requirements.
38. Why might MLP overfit? It is data-hungry and has nonlinear capacity.
39. Why not random split? It would leak respondent preferences.
40. Is there respondent heterogeneity? Not modelled.
41. What model would improve it? Mixed logit or hierarchical partial-pooling model.
42. What is IIA? Independence from irrelevant alternatives.
43. Does conditional logit require IIA? It can exhibit IIA in standard form.
44. How should judges interpret probabilities? As estimates in a survey choice set.
45. Why must caveats appear in every API response? To prevent sales claims and unsupported extrapolation.
46. Why not store pickle artifacts? Pickles are unsafe and less transparent.
47. How is model provenance tracked? Dataset hash, version, coefficients and library versions.
48. What would a launch milestone be? Real, consented, representative survey data.
49. What is the biggest security concern? Public unauthenticated MVP API and PII exposure.
50. What is the honest conclusion? ProteinIQ is a strong educational choice-model platform in this repository, not a validated commercial predictor.

## Judge defence phrases

- “We demonstrate algorithmic validity on synthetic data.”
- “We do not claim sales or real consumer uptake.”
- “The benchmark result is option-level; the deployed model is choice-task conditional logit.”
- “Our strongest contribution is leakage-safe evaluation and transparent explanations.”
