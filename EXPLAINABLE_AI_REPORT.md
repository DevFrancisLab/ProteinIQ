# Explainable AI Report

## SHAP method

SHAP was installed and applied to the XGBoost binary choice model. TreeExplainer measured how each feature moved an option toward chosen or not-chosen.

![SHAP summary](docs/images/shap_summary.png)

## Global explanation

The top global drivers were:

1. price per 100 g,
2. tomato/onion flavour,
3. pilau-spice flavour,
4. coarse texture,
5. 500 g pack.

The top five drivers are shown in the publication chart. The global plot communicates feature value direction and strength across the held-out observations.

## Local accepted explanation

The strongest held-out accepted example had a predicted chosen probability of 78.68%.

| Driver | SHAP impact |
|---|---:|
| Price per 100 g | +1.1777 |
| Pilau-spice flavour | +0.4401 |
| Coarse texture | +0.3242 |
| 500 g pack | +0.1339 |
| Tomato/onion flavour | -0.0739 |

Interpretation: price and the tested flavour/texture/pack profile moved the option toward acceptance.

## Local rejected explanation

The strongest held-out rejected example had a predicted chosen probability of 7.11%.

| Driver | SHAP impact |
|---|---:|
| Price per 100 g | -0.7232 |
| Tomato/onion flavour | -0.4062 |
| Coarse texture | -0.2845 |
| 500 g pack | -0.2429 |
| Pilau-spice flavour | -0.2168 |

Interpretation: the feature values in this example moved the option away from chosen.

## Judge answer

The model predicted an outcome because it combined price, flavour, texture and pack values. SHAP shows the approximate direction and magnitude of each feature for the whole model and for a specific held-out option.
