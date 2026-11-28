# Feature Engineering Report

## Backward compatibility

The original `EncoderSpec` and `encode_alternatives` remain unchanged. A new [feature_engineering.py](backend/ml_engine/feature_engineering.py) module adds optional benchmark representations without changing the production API.

## Original features

| Feature | Meaning | Why it is useful |
|---|---|---|
| Tomato/onion flavour | one-hot relative to plain | captures a tested non-price preference |
| Pilau-spice flavour | one-hot relative to plain | captures flavour heterogeneity |
| Coarse texture | dummy relative to fine | tests texture preference |
| 500 g pack | dummy relative to 250 g | captures quantity preference |
| Price per 100 g | centred and scaled numeric | estimates willingness to trade price for utility |

## Enhanced product features

The new encoder adds:

- price × pilau-spice interaction,
- price × coarse-texture interaction,
- 500 g × tomato/onion interaction,
- premium-price indicator.

Interactions detect whether price sensitivity differs by product type.

## Physicochemical residue support

Since no amino-acid data exists, `feature_engineering.py` includes a clearly labelled, future-ready residue table. It covers hydrophobicity, charge, polarity, molecular weight and flexibility. These features describe residue chemistry:

- hydrophobicity relates to burial and membrane propensity,
- charge affects salt bridges and solvent interactions,
- polarity relates to hydrogen bonding,
- molecular weight distinguishes residue size,
- flexibility is associated with turns and disordered regions.

These values are not used to train the current consumer-choice model. They must be validated against a documented source before any protein implementation.

## Position features

For a future protein pipeline, implement relative sequence position, distance from termini and local complexity. Relative position and terminal distance detect structural bias; complexity distinguishes repetitive sequence from diverse local chemistry.

## AAIndex

No AAIndex dataset is bundled. Offline integration should store provenance and licenses, scale each table on training data and fit handling within cross-validation.
