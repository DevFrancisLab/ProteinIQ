# Feature Importance Report

## Random Forest ranking

| Rank | Variable | Importance |
|---:|---|---:|
| 1 | Price per 100 g | 59.24% |
| 2 | Tomato/onion flavour | 17.11% |
| 3 | 500 g pack | 8.92% |
| 4 | Coarse texture | 8.67% |
| 5 | Pilau-spice flavour | 6.07% |

## XGBoost ranking

| Rank | Variable | Importance |
|---:|---|---:|
| 1 | Price per 100 g | 50.96% |
| 2 | Tomato/onion flavour | 23.14% |
| 3 | Pilau-spice flavour | 9.86% |
| 4 | Coarse texture | 8.80% |
| 5 | 500 g pack | 7.24% |

![Random Forest feature importance](docs/images/random_forest_feature_importance.png)

![XGBoost feature importance](docs/images/xgboost_feature_importance.png)

## Business interpretation

### Which variables drive adoption?

- Lower price per 100 g is the strongest positive adoption signal.
- Tomato/onion flavour is more important than the pilau-spice dummy in both models.

### Which variables drive rejection?

Native feature importance identifies split frequency or gain, not direction. SHAP is required to state whether a high/low value pushes toward rejection.

### Which variables have little value?

Neither model found every feature unimportant; however, pilau-spice and 500 g had lower importance than price and tomato/onion. These should receive more real survey levels before being deprioritized.

Importance is correlation, not causation. Synthetic data cannot establish market mechanism.
