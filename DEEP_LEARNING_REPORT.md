# Deep Learning Report

## Status

No protein sequences or secondary-structure targets exist, so a protein BiLSTM, CNN-BiLSTM or Transformer cannot be trained honestly on this repository.

## Implemented neural comparison

A Simple MLP was benchmarked on enhanced binary option rows:

- 32-unit hidden layer, 16-unit hidden layer
- ReLU activation
- Adam optimiser
- 300 maximum epochs
- seed 42
- output: chosen/not-chosen probability

It achieved 68.5764% binary accuracy and 53.6325% macro-F1 on synthetic held-out option rows.

## Planned protein architectures

| Model | Strength | Limitation |
|---|---|---|
| BiLSTM | captures residue context in both directions | slower and limited by sequence length |
| CNN + BiLSTM | local motifs plus long context | needs tuning |
| Lightweight Transformer | contextual global interactions | compute and overfitting risk |

Any implementation must use residue-level train/validation/test splits grouped by protein family or cluster, avoid duplicate sequences and report per-class metrics.
