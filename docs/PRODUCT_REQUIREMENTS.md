# Product requirements

Status: **draft for approval**. Nothing here is implemented.

Requirement IDs: `WS` Workspace, `PI` Product Ideas, `PS` Product Studio, `AI` AI Insights, `CR` Consumer Research, `DH` Data honesty, `NF` Non-functional. Priority: **Core** (must ship for the demo) or **Optional**.

## 1. Users

- **Founder / product lead** at a small alternative-protein business. Not a statistician. Needs plain-language results.
- **Researcher** who runs the survey and imports responses.

Both roles share one workspace in the MVP.

## 2. Functional requirements

### Workspace

| ID | Requirement | Acceptance criterion | Priority |
|---|---|---|---|
| WS-1 | Show counts of product ideas, concepts, imported responses and completed analyses. | Counts equal the database counts after creating one idea, one concept and one analysis. | Core |
| WS-2 | Show consumer research coverage: respondents, choice tasks, data type per dataset. | Coverage panel lists each dataset with its type label (real, synthetic, published) and record count. | Core |
| WS-3 | List the five most recent analyses with date, concepts compared and data source. | After running an analysis, it appears first in the list. | Core |
| WS-4 | Show development progress as the number of ideas per status. | Changing an idea's status updates the progress counts on reload. | Core |
| WS-5 | Show one "next action" chosen by rule: no dataset → import research; no concept → create concept; no analysis → analyze; otherwise the AI recommendation. | Each of the four states, set up in a test database, yields the matching message. | Core |

### Product Ideas

| ID | Requirement | Acceptance criterion | Priority |
|---|---|---|---|
| PI-1 | Create an idea with name, category, main ingredient, intended use, target consumer, status. | POST with all fields returns 201 and the idea appears in the list. | Core |
| PI-2 | Reject invalid ideas (empty name, unknown status). | POST with an empty name returns 400 with a field-level error shown in the form. | Core |
| PI-3 | Edit and delete an idea. Deleting asks for confirmation and states how many concepts will be removed. | PATCH changes persist. DELETE removes the idea and its concepts only after the user confirms. | Core |
| PI-4 | Show a placeholder image when none is set. Image upload is not required. | Card renders a placeholder with alt text when `image_url` is empty. | Core |
| PI-5 | Statuses: `idea`, `concept_testing`, `prototype`, `pilot`, `launched`, `archived`. | API rejects any other value. | Core |
| PI-6 | Upload a product image. | Image stored and displayed. | Optional |

### Product Studio

| ID | Requirement | Acceptance criterion | Priority |
|---|---|---|---|
| PS-1 | Configure a concept: flavour, texture, pack size, price in KES, preparation time. | Each field has a visible label, a default and validation. Values outside the allowed ranges show an inline error and block saving. | Core |
| PS-2 | Select the parent product idea. | A concept cannot be saved without an idea. | Core |
| PS-3 | Hold up to three concepts side by side. | The "Add concept" control is disabled at three, with an explanatory tooltip. | Core |
| PS-4 | Save and retrieve concepts. | A saved concept reloads with identical field values after a page refresh. | Core |
| PS-5 | `Analyze concepts` sends the selected concepts to the API and shows loading, success and error states. | Network failure shows an error with a retry. Success navigates to AI Insights with the result. | Core |
| PS-6 | Require at least two concepts to analyze. | With one concept the button is disabled and says why. | Core |
| PS-7 | Flag attributes the model has not been trained on (preparation time in v1) as "not tested in the survey". | The field shows the notice and the analysis response lists it under `untested_attributes`. | Core |
| PS-8 | Duplicate a concept. | Duplicate has the same values and a new id. | Optional |

### AI Insights

| ID | Requirement | Acceptance criterion | Priority |
|---|---|---|---|
| AI-1 | Show the estimated choice probability for each concept, plus the "none of these" share when the model includes it. | Probabilities for concepts and none sum to 1 within 1e-6. | Core |
| AI-2 | Show attribute importance from the trained model. | Importance values come from `GET /analysis/model/`. No hardcoded values exist in frontend code. | Core |
| AI-3 | Show per-concept attribute contributions to its utility. | Contributions plus the model constant equal the concept's utility within 1e-6 (tested in the backend). | Core |
| AI-4 | Show price sensitivity when the model has price levels. Otherwise show "not available" with the reason. | A dataset with one price level shows the unavailable state. | Core |
| AI-5 | Show held-out evaluation: metric values, baseline values, respondent counts in train and test. | Values equal those stored with the model version. | Core |
| AI-6 | Recommend the next experiment by rule from model output (see ML_DESIGN §8). No LLM generates it. | Same input yields the same recommendation. Each recommendation cites the numbers it used. | Core |
| AI-7 | Always show the data-source label and the limitations notice beside any estimate. | Notice is present on every results view, verified by a Playwright check. | Core |
| AI-8 | Every chart has a table view and a text summary. | Toggle shows a table with the same values. | Core |
| AI-9 | Bootstrap confidence intervals on probabilities. | Intervals shown with sample size caveat. | Optional |

### Consumer Research

| ID | Requirement | Acceptance criterion | Priority |
|---|---|---|---|
| CR-1 | Import a CSV in the documented format (DATA_STRATEGY §4). | A valid file creates one dataset, its respondents and choice tasks. | Core |
| CR-2 | Preview the first 20 rows before committing. | Preview shows parsed columns and per-row status without writing to the database. | Core |
| CR-3 | Validate the file: required columns, allowed values, missing values, duplicates, task structure. | Each error names the row, column and problem. A file with 3 bad rows reports exactly those rows. | Core |
| CR-4 | Detect duplicate respondents and duplicate tasks. | A file with a repeated respondent-task pair reports it and rejects the duplicate row. | Core |
| CR-5 | Report valid and rejected response counts and coverage (respondents, tasks per respondent, level counts per attribute). | Counts match the file in a fixture test. | Core |
| CR-6 | Require the user to declare the data type (real, published, synthetic) at import. | Import without a type fails. Declared type is stored and shown everywhere the dataset appears. | Core |
| CR-7 | Show training readiness: minimum respondents met, all levels observed, model trained or not. | Readiness lists each unmet condition. | Core |
| CR-8 | Train the model on a chosen dataset from the UI and show status. | Training completes and a new model version appears. | Core |
| CR-9 | Provide a labelled synthetic development dataset. | Dataset is flagged `synthetic`, and its name contains "SYNTHETIC". | Core |
| CR-10 | Never accept free-text personal identifiers. | Importer ignores or rejects name, phone and email columns and says so. | Core |
| CR-11 | Download a Google Form template and survey design. | Template file available. | Optional |

### Data honesty

| ID | Requirement | Acceptance criterion | Priority |
|---|---|---|---|
| DH-1 | Every API response that carries a model estimate includes `data_source` (type, dataset name, respondent count) and `caveats`. | Schema test fails if either is missing. | Core |
| DH-2 | A model trained on synthetic data is labelled synthetic in the API and UI. | Analysis on a synthetic-trained model shows a persistent "Synthetic data" banner. | Core |
| DH-3 | No wording claims purchases, sales or market share. Use "estimated choice share in the survey task". | Copy review checklist passes. A grep test blocks "will buy", "sales forecast" and "market share" in UI strings. | Core |
| DH-4 | No convenience sample is described as representative of Kenya. | Limitations text states sample size and sampling method from dataset metadata. | Core |
| DH-5 | Any published figure carries a citation and year. | A published-type dataset cannot be saved without a source. | Core |

### Non-functional

| ID | Requirement | Acceptance criterion | Priority |
|---|---|---|---|
| NF-1 | Prediction latency. | `compare` p95 under 500 ms locally with a trained model. | Core |
| NF-2 | Accessibility meets WCAG 2.1 AA for the five pages. | axe reports no serious or critical issues on each page. | Core |
| NF-3 | Responsive at 1440, 1280, 1024, 768 and 375 px with no horizontal scroll. | Playwright checks `scrollWidth <= clientWidth` at each width. | Core |
| NF-4 | Secrets only in environment variables. | `.env.example` lists variables. No secret in git. | Core |
| NF-5 | Reproducible training. | Same data and seed give identical coefficients. | Core |
| NF-6 | Authentication. | One demo login protects the API. | Optional (see open decisions) |

## 3. Scope for the hackathon

**Realistic:** the Core rows above, one soy-mince experiment with four attributes, a synthetic dataset to demonstrate the pipeline, and a real-data import path tested with a fixture.

**Not realistic without real respondents:** any claim of real findings. The demo must say the shown results are from synthetic data unless real responses have been collected and imported.

**Deferred:** AWS deployment (Prompt 5), multi-user roles, image upload, bootstrap intervals, market-size or revenue forecasting, LLM-written text.

## 4. Technical risks

| Risk | Impact | Mitigation |
|---|---|---|
| No real survey data by demo day | Demo shows synthetic results only | Label clearly. Ship the survey template so real data can be added. Treat the pipeline as the product. |
| Small sample (tens of respondents) | Wide uncertainty, unstable coefficients | L2 regularisation, report test-set size, avoid precise percentages in copy. |
| Synthetic data built from assumed coefficients makes the model "recover" them | Looks like validation, is circular | State the generating coefficients are assumptions. Never report synthetic accuracy as evidence. |
| Conditional logit not available in scikit-learn | Wrong model claim | Implement the likelihood directly (ML_DESIGN §3). |
| Python 3.14 is installed locally | Some wheels may lack support | Pin Python 3.12 in a virtualenv and Docker. Verify before Prompt 2. |
| Scope across four apps plus ML | Time overrun | Follow the dependency order in IMPLEMENTATION_PLAN. Cut optional rows first. |

## 5. Data limitations

- Convenience sample. Not representative of the Kenyan population.
- Stated choice differs from real purchase behaviour.
- Attributes and levels are limited to those in the survey. Predictions outside tested levels are blocked, not extrapolated.
- Price levels and pack sizes are assumptions until checked against Kenyan retail prices.
- Respondents are not segmented in v1. Segment effects are not estimated.

## 6. Open decisions for approval

1. **Model attributes.** Four modelled attributes: flavour, texture, pack size, price. Preparation time is stored on concepts but not modelled in v1 because it adds a fifth varying attribute to a small experiment. Approve or replace.
2. **Model family.** Conditional logit implemented with NumPy/SciPy as primary. scikit-learn logistic regression as a labelled comparison. See ML_DESIGN §3.
3. **Authentication.** Proposal: none for the local MVP and a single seeded demo user with token auth only if deployed. The `accounts` app then holds only the user model.
4. **Python version.** Pin 3.12.
5. **Design files.** `docs/design/design-system.md` and `house-style-reference.webp` are not yet in the repository.
