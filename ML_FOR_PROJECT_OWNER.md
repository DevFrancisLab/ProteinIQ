# ML for the Project Owner

This guide explains the project twice: first for a high-school graduate and then for a junior data scientist.

## 1. Protein secondary structure

**High-school level:** A protein is a chain of amino-acid beads that folds. Secondary structure describes common local shapes: helix, strand and coil.

**Junior data scientist:** Secondary structure is usually a sequence-to-sequence classification task. Each residue gets a label. The current ProteinIQ repository has no protein sequences or structure labels, so it cannot perform this task.

**Why we chose it:** Not chosen in the actual implementation.
**Example:** Sequence `MKT...` → residue labels `HHHCC...`
**Advantages:** Useful for protein engineering, domain understanding and downstream analysis.
**Limitations:** Requires labelled biological data and good sequence-family splits.
**Judge question:** “Is this protein secondary structure?” **Answer:** “No. The cloned repository is a consumer-choice model.”

## 2. Conditional logit

**High-school:** It scores each presented product and converts scores into probabilities that add to 100%.

**Junior:** For task t and alternatives j, utility is x_jβ plus the none constant. Softmax gives choice probabilities. The model minimises negative log likelihood plus L2.

**Why we chose it:** It matches one respondent choosing among a choice set.
**Example:** Two concepts plus none; predicted shares 40%, 35% and 25%.
**Advantages:** Valid choice-set model, explainable coefficients, interpretable.
**Limitations:** Shared preference vector and IIA restrictions.
**Judge question:** “Why not ordinary logistic regression?” **Answer:** Ordinary pooled logistic regression does not preserve task choice structure.

## 3. KNN

**High-school:** Finds similar tasks/respondents and predicts the option used by neighbours.

**Junior:** A distance-based classifier in feature space, using neighbour votes or distances.

**Why:** Simple benchmark.
**Example:** A similar 500 g tomato flavour profile is compared to past choices.
**Advantages:** Intuitive, no parametric assumptions.
**Limitations:** Sensitive to scaling, slow inference and poor interpretation.
**Judge question:** “Why KNN?” **Answer:** It is an educational baseline, not the production choice model.

## 4. Random Forest

**High-school:** Many decision trees vote together.

**Junior:** Bootstrap samples produce diverse trees; split impurity and ensemble averaging reduce variance.

**Why:** Nonlinear interactions and feature importance.
**Example:** Price and flavour may jointly influence choice.
**Advantages:** Robust, fast, explainable.
**Limitations:** Correlated features and extrapolation concerns.
**Judge question:** “Does feature importance prove causality?” **Answer:** No.

## 5. XGBoost

**High-school:** Builds small improvements onto earlier mistake-correcting trees.

**Junior:** Gradient boosting adds trees to minimise loss; regularisation and subsampling control complexity.

**Why:** Strong nonlinear tabular baseline.
**Example:** Learns price/flavour regions missed by linear models.
**Advantages:** Accuracy and speed.
**Limitations:** Tuning and overfitting risk.
**Judge question:** “Why might XGBoost win?” **Answer:** Its nonlinear interactions fit structured synthetic relationships.

## 6. LightGBM

**High-school:** Similar to XGBoost but uses efficient leaf-growing.

**Junior:** Histogram-based boosting with leaf-wise growth.

**Why:** Fast benchmark.
**Advantages:** Efficient on large data.
**Limitations:** Can overfit small or noisy sets.

## 7. Logistic Regression

**High-school:** A straight-line probability model for yes/no choices.

**Junior:** Linear logits passed through a sigmoid or softmax.

**Why:** Simple, calibrated interpretable baseline.
**Limitations:** Cannot enforce choice-set structure unless designed specially.

## 8. Gradient Boosting

**High-school:** A series of experts correcting the last expert's mistakes.

**Junior:** Sequentially fitted weak regressors reduce a differentiable loss.

**Why:** Strong nonlinear alternative.
**Limitation:** Slower and may overfit.

## 9. MLP

**High-school:** Layers of tiny “neurons” learn patterns.

**Junior:** Feed-forward nonlinear approximation using ReLU and Adam.

**Why:** Tests whether a neural network helps.
**Example:** Hidden features combine price and flavour.
**Advantages:** Learns nonlinear patterns.
**Limitations:** Small synthetic data, less interpretable, overfit risk.

## 10. ProtBERT

**High-school:** A language model trained on many protein sequences, so it understands residue context.

**Junior:** A transformer encoder trained with masked protein-language objectives.

**Why:** Optional future protein task.
**Limitations:** Resource heavy and no bundled protein labels.

## 11. ESM / ESM2

**High-school:** An AI that reads amino-acid sentences and gives each protein or residue a useful representation.

**Junior:** Evolutionary protein embedding model producing residue or pooled contextual representations.

**Why:** Could outperform manual features on real protein data.
**Limitations:** GPU/CPU cost, licensing/download, sequence limit and family leakage risk.

## 12. BiLSTM

**High-school:** Reads sequence left-to-right and right-to-left to understand surrounding residues.

**Junior:** Forward and reverse recurrent representations combined per residue.

**Why:** Models local context and is smaller than a transformer.
**Limitations:** Slow and limited by training length.

## 13. Transformer

**High-school:** Lets every residue compare itself with every other residue.

**Junior:** Self-attention combines contextual signals across positions.

**Why:** Captures global sequence relationships.
**Limitations:** Compute-heavy and prone to overfit.

## 14. Feature engineering

**High-school:** We translate raw facts into columns the model can understand.

**Junior:** Encoding and derived variables improve representation or enforce invariance.

**Why:** Current four features are interpretable and interactions may matter.
**Example:** `price_per_100g = product_price × 100 / pack_size`.
**Limitations:** New features can leak test-set statistics.

## 15. Overfitting

**High-school:** Memorising training examples instead of learning patterns.

**Junior:** Low train error and high generalisation error due to excess model complexity.

**Why control:** Synthetic demo alone can create false confidence.
**Example:** A tree learns unique respondent codes.
**Judge question:** “How did you prevent it?” **Answer:** Respondent-separated splits, regularisation and honest held-out reporting.

## 16. Evaluation metrics

**High-school:** Accuracy is how often a prediction matches. Precision and recall answer different kinds of mistakes.

**Junior:** Macro precision/recall/F1 average classes equally; confusion matrices show each error. Log loss penalises confident mistakes. ROC-AUC measures binary ranking.

**Judge question:** “Why both accuracy and F1?” **Answer:** Accuracy hides class imbalance and F1 exposes false positives/negatives.

## 17. Confidence scores

**High-school:** A score for how strongly the model prefers an option.

**Junior:** Predicted probability or softmax score; it is not automatically a calibrated real-world probability.

**Why:** Helps compare concepts.
**Limitations:** Requires calibration and uncertainty intervals.

## 18. Explainable AI

**High-school:** Tools that show which features supported a prediction.

**Junior:** Interpretable coefficients, feature importance or SHAP-like attribution.

**Why:** Hackathon judges and consumers deserve reasons.
**Limitations:** Explanations are not causal and can be unstable.

## 19. Consumer digital twin

**High-school level:** A digital twin is a simulated customer profile that helps test product choices without treating a real person like a replica.

**Junior data scientist:** It is a generated preference scenario or clustered choice profile. It should be population-level and governed by the fitted model; it must not infer sensitive traits.

**Why we chose it:** It turns trained probabilities into a testable market simulation.
**Example:** Perturb coefficients 1,000 times and report median share with 95% sensitivity bands.
**Advantages:** Fast what-if analysis and ranking stability.
**Limitations:** The current perturbation is not a Bayesian posterior.
**Judge question:** “Is this a real digital twin?” **Answer:** “No. It is an explicit statistical simulation, not a copy of an individual.”

## 20. Segment clustering

**High-school level:** Groups respondents who make similar choices.

**Junior data scientist:** KMeans clusters scaled choice-derived feature profiles. It is unsupervised and exploratory.

**Why we chose it:** It creates CPU-only segments without GPU training.
**Example:** Three clusters differ in flavour and price preference.
**Advantages:** Low cost and actionable for market experiments.
**Limitations:** Cluster labels are unstable and must not become demographic identities.
**Judge question:** “Are clusters real customer types?” **Answer:** “No. They describe choice patterns in this sample.”

## 21. Bedrock recommendation agent

**High-school level:** An AWS AI can write a recommendation, but it should only use evidence already checked.

**Junior data scientist:** Bedrock Converse receives retrieved context and structured model evidence, with a low temperature and conservative prompt.

**Why we chose it:** AWS Bedrock is available and avoids training or fine-tuning a model.
**Example:** “Validate the leading concept with 200 real respondents.”
**Advantages:** Natural-language synthesis and knowledge-base retrieval.
**Limitations:** API cost, hallucination risk and AWS credential configuration.
**Judge question:** “Can the agent see private data?” **Answer:** “Only explicit evidence supplied by the application, with local fallback and audit-friendly sources.”
