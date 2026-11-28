# Dataset Analysis

## Dataset identity

The repository contains one generated development dataset: 120 synthetic respondents, 960 choice tasks. It is produced from fixed assumed coefficients plus respondent-level taste variation and Gumbel noise.

## Summary

| Property | Result |
|---|---:|
| Respondents | 120 |
| Tasks | 960 |
| Choices A | 439 |
| Choices B | 361 |
| None | 160 |
| None rate | 16.67% |
| Missing answers | 0 |
| Duplicate respondent codes | 0 |
| Data leakage | none by respondent in holdout split |

## Class distribution

![Choice distribution](dataset_assets/choice_distribution.png)

## Attribute exposure

![Attribute distribution](dataset_assets/attribute_distribution.png)

## Data quality

- The responses are synthetic and not real consumer measurements.
- Duplicate respondent codes are rejected.
- Required answer values are restricted to A, B or none.
- The split is grouped by respondent, preventing task leakage.
- The design is fixed, and no external real-world labels exist.
- No amino-acid sequences or secondary-structure labels exist.

## Requested protein-specific analyses

**Not applicable to this repository:** sequence length distribution, residue frequencies and secondary-structure frequencies cannot be measured without inventing a protein dataset. The repository should not label product alternatives as protein structures. Future protein work requires documented FASTA/PDB/CASP data, label provenance and residue-level grouped splits.
