# Hackathon ROI Plan

## Constraint-first strategy

The hackathon solution will run on CPU infrastructure. Large-model training, GPU-dependent protein transformers and LLM fine-tuning are excluded. The highest-value path is:

1. improve classical choice prediction,
2. explain predictions,
3. turn the model into a consumer digital twin,
4. run CPU market simulations,
5. cluster synthetic/real choice profiles,
6. use Bedrock as an optional recommendation agent,
7. retrieve evidence from a local or managed knowledge base,
8. expose concise BI dashboard metrics.

## Scoring units

- **Development effort:** engineer-hours.
- **Computational cost:** CPU, memory and inference cost.
- **Business value:** usefulness to product teams.
- **Scientific value:** methodological rigor.
- **Likelihood:** probability this enhancement materially improves the hackathon result.

## Ranked backlog

| Rank | Enhancement | Effort | CPU cost | Business value | Scientific value | Likelihood | Recommendation |
|---|---|---:|---|---|---|---:|---|
| 1 | Real-data-ready grouped evaluation and leakage tests | 2 h | Low | High | Very high | Very high | Ship |
| 2 | Random Forest / XGBoost / Gradient Boosting comparison | 4 h | Low–medium | High | High | High | Ship |
| 3 | Attribute interaction and price-position features | 3 h | Low | High | High | High | Ship |
| 4 | SHAP-style / coefficient explainability | 4 h | Low | Very high | High | Very high | Ship |
| 5 | Market-simulation API with uncertainty bands | 5 h | Medium | Very high | Medium–high | Very high | Ship |
| 6 | Consumer digital twin | 6 h | Medium | Very high | Medium | Very high | Ship |
| 7 | Choice-profile KMeans segmentation | 4 h | Low | High | Medium | High | Ship |
| 8 | Bedrock agent using model evidence and retrieval | 6 h | API inference | Very high | Medium | High | Ship as optional |
| 9 | Local/Titan/Cohere retrieval comparison | 5 h | API/CPU | High | Medium | Medium–high | Add if time |
| 10 | BI dashboard endpoints and UI | 6 h | Low | Very high | Low–medium | Very high | Ship endpoints first |
| 11 | Mixed logit with CPU optimizer | 8 h | Medium | High | High | Medium | Next iteration |
| 12 | Bootstrap respondent intervals | 6 h | Medium | High | High | High | Next iteration |
| 13 | MLP small neural benchmark | 3 h | Low | Medium | Medium | Medium | Benchmark only |
| 14 | ProtBERT/ESM embedding API | 10 h+ | GPU or heavy CPU | Unknown | High | Low | Defer |
| 15 | Protein transformer fine-tuning | 30 h+ | GPU | Unknown | High | Low | Reject |
| 16 | Alphafold/ESMFold deployment | 40 h+ | GPU/storage | Low for this product | High | Low | Reject |

## Implementation priority

### Phase A: completed/high-ROI

- classical model benchmark,
- enhanced interactions,
- grouped split,
- explainability,
- KMeans choice-profile segments,
- Monte Carlo coefficient-perturbation sensitivity,
- Bedrock adapter with local fallback,
- local Markdown retrieval,
- BI summary endpoint.

### Phase B: short follow-up

- actual respondent bootstrap covariance,
- repeated nested cross-validation,
- price-product interaction effects,
- mixed-logit hierarchical preferences,
- dashboard UI using existing API shapes,
- Bedrock knowledge base rather than local Markdown retrieval.

### Not implemented intentionally

- GPU training,
- model fine-tuning,
- protein transformer architecture,
- causal or sales claims.

## Hackathon pitch

> “ProteinIQ is a CPU-deployable decision platform that converts survey evidence into choice shares, segment simulations and cited recommendations. Classical ML provides predictions and explainability; AWS Bedrock adds a guarded recommendation layer; no unvalidated protein or sales claims are made.”
