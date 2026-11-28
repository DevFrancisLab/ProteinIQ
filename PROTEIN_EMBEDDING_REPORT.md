# Protein Embedding Report

## Status

No protein embedding pipeline was applied because the repository contains no protein sequences or structural labels. The requested upgrade is not applicable to the actual codebase.

## What embeddings are

A protein language model maps a sequence into contextual numeric vectors. Unlike one-hot residues, a trained embedding can encode evolutionarily similar amino acids, local motifs and broader sequence context.

## ProtBERT and ESM2 tradeoffs

ProtBERT and ESM2 can improve residue- or protein-level tasks when labelled data is sufficient. They require substantially more RAM/GPU, model downloads and careful sequence-length handling. Their predictions also need protein-family-aware splits and calibrated uncertainty.

## Safe integration design

```text
Protein sequence
  -> tokenization
  -> frozen or fine-tuned ProtBERT/ESM2
  -> mean/pool or per-residue embedding
  -> calibrated classifier
  -> helix / strand / coil
```

Before implementation, a real, licensed protein dataset and a dependency-pinned environment are required. The current consumer-choice benchmark must remain separate from protein secondary-structure claims.
