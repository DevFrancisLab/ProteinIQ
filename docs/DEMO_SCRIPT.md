# Demo script

Status: **draft**. Steps depend on features that do not exist yet. Update after Prompt 4 with real outputs and screenshots.

**Length:** about 5 minutes.

## Before the demo

- Backend and frontend running. Database seeded with the synthetic dataset and a trained model.
- Open the Workspace page.
- If real responses have been collected, import them first and say so. Otherwise follow the synthetic path below.

## Flow

1. **Frame the problem (30 s).** "A food startup wants to launch soy mince in Kenya. Which flavour, texture, pack size and price should it test first?"
2. **Workspace (20 s).** Show the counts and the research coverage panel. Point to the data badge: this dataset is **Synthetic**. Say plainly that the numbers shown are from generated data used to demonstrate the pipeline.
3. **Create a product idea (30 s).** "Soy mince classic", intended use "Sukuma and stew".
4. **Product Studio (60 s).** Configure Concept A (tomato and onion, fine, 500 g, KES 600) and Concept B (plain, coarse, 250 g, KES 225). Note that preparation time is flagged as not tested in the survey.
5. **Analyze concepts (30 s).** Click the button. Show the loading state, then the result.
6. **AI Insights (90 s).** Read the estimated choice share for each concept and "none of these". Open attribute importance and the per-concept contributions. Open the table view of one chart. Show the evaluation panel with held-out respondents and baselines. Read the recommendation and the numbers behind it.
7. **Consumer Research (45 s).** Show the dataset source, respondent coverage, and the import validation preview with a file that has a deliberate error row. Explain that real Google Forms responses can replace the synthetic data.
8. **Limitations (15 s).** Read the notice: survey choice share, convenience sample, not a sales forecast.

## What to say if asked

- *Is this real consumer data?* Not in the synthetic demo. It shows the pipeline. With real survey responses the same pipeline gives measured results for that sample.
- *How accurate is it?* Show the held-out metrics and baselines on screen. Do not quote a number from memory.
- *Does it predict sales?* No. It estimates choice share in a survey task.
- *Why not an LLM?* The estimates come from a trained choice model. Recommendations come from rules over its output.

## Do not say

"Consumers will buy", "market share", "validated by Kenyan consumers" (unless real data was imported and the sample is described).
