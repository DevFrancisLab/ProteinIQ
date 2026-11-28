# ProteinIQ LLM + ML Insights Architecture

## Design principle

The trained ML models remain the source of quantitative predictions. The LLM is a grounded explanation layer: it translates verified model outputs into plain language, cites their sources, and explains limitations. It does not retrain models, calculate choice shares, or turn survey estimates into sales forecasts.

## Request and data flow

1. The AI Insights page sends a question to `POST /api/v1/analysis/agent/`.
2. The Django evidence assembler loads the active conditional-logit model and its dataset metadata, held-out evaluation, coefficients, part-worths, attribute importance, and caveats.
3. If an analysis exists for that model, it adds the latest persisted comparison, per-concept contributions and deterministic recommendations. It then derives descriptive respondent segments, a reproducible 250-run digital-twin sensitivity analysis, and 100 respondent-bootstrap intervals from the same model and concepts. The bootstrap refits the choice model on respondent resamples to quantify uncertainty; the deployed active model is not replaced.
4. The retrieval layer finds relevant passages in project documentation. The model evidence and retrieved passages are serialized separately from the question.
5. With `LLM_PROVIDER=openai`, the OpenAI Responses API receives the question, aggregate evidence, retrieved passages, and a system policy that restricts claims to supplied evidence and preserves synthetic-data, segment, and simulation caveats. Configure `OPENAI_API_KEY`; `OPENAI_MODEL` defaults to `gpt-5-nano`.
6. With `LLM_PROVIDER=bedrock`, the Bedrock Converse adapter applies the same system policy. In `auto` mode, a configured OpenAI key takes precedence, then configured Bedrock, otherwise a deterministic local explanation uses the active model's latest analysis or top feature-importance signal. The API returns the same evidence and provenance shape in every successful mode.
7. The UI displays the answer alongside the model results, provider, provenance, and a synthetic-data warning where applicable.

```text
React AI Insights
       │ question
       ▼
Django /analysis/agent/
       ├── Active conditional-logit model + evaluation
       ├── XAI: coefficients, part-worths, attribute importance
       ├── Latest comparison + rule-based recommendations
       ├── Respondent segments + digital-twin sensitivity + respondent bootstrap
       └── Local TF-IDF retrieval over project documentation
                 │ bounded evidence + question
                 ▼
       ├── OpenAI Responses API (optional, gpt-5-nano default)
       ├── Amazon Bedrock Converse (optional)
       └── Deterministic local explanation (auto-mode fallback)
                 ▼
       Answer + evidence + source provenance
```

## Model roles and boundaries

- **Serving choice model:** L2-regularised conditional logit predicts choice-task probabilities. It remains the quantitative decision-maker.
- **Explainability:** feature contributions, part-worths, attribute importance, and respondent-grouped evaluation expose how the fitted model behaves.
- **Consumer segments:** K-means groups observed selected-alternative profiles. These are descriptive clusters, not demographic identities.
- **Digital twin:** coefficient perturbations produce a sensitivity range around the latest comparison. These are not Bayesian intervals or real-market forecasts.
- **Bootstrap:** respondent-level resampling refits the conditional-logit model to estimate intervals for the latest comparison. These intervals reflect resampling uncertainty in the available dataset, not sampling bias or real-world market uncertainty.
- **Other benchmark models:** logistic regression, random forest, XGBoost/SHAP, and gradient boosting in `ml_engine.judge_benchmark` are offline synthetic-data benchmarking and explainability runs. They are not silently ensembled into production predictions; deploy one only after separate validation on suitable real data.
- **LLM:** summarizes the supplied evidence and limitations. It does not generate or modify model scores, user data, or model artifacts.

## Configuration and operations

- Set `LLM_PROVIDER=openai`, `OPENAI_API_KEY`, and optionally `OPENAI_MODEL` for live OpenAI insights. The default model, `gpt-5-nano`, is the lowest-priced listed standard text model at the time of writing; check [current pricing](https://developers.openai.com/api/docs/pricing/) before deployment.
- Set `LLM_PROVIDER=bedrock`, `BEDROCK_MODEL_ID`, `AWS_REGION` (or `AWS_DEFAULT_REGION`), and AWS credentials for Bedrock. Install the optional backend packages from `requirements-ml.txt` to provide `boto3`.
- `LLM_PROVIDER=auto` uses a configured OpenAI key first, then Bedrock, then deterministic local explanation. Explicit provider configuration never silently falls back; missing configuration returns a clear service error.
- Provider errors are not converted into fabricated successful answers. The endpoint remains write-free and subject to the existing simulation throttle.
- Evidence is assembled on demand and includes only aggregate model outputs and concept attributes; individual respondent records are not sent to the LLM.

## Limitations

Synthetic training data must be labelled as synthetic in both the UI and any generated answer. Real survey estimates inherit sample and survey-design limitations. Documentation retrieval provides context, not independent validation. Before using this feature for commercial decisions, validate the serving model and its calibration on representative, consented real survey data.
