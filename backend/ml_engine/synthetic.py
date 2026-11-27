"""Synthetic development data. NOT consumer research.

Choices are simulated from ASSUMED coefficients chosen by the team. A model
that recovers them only shows the code works; it says nothing about real
consumers.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from .design import TASKS_PER_BLOCK, load_design
from .features import SOY_MINCE_V1, EncoderSpec, encode_alternatives

# Assumptions, in utility units. Price is per KES 30 per 100 g.
ASSUMED_COEFFICIENTS: dict[str, float] = {
    "flavour=tomato_onion": 0.55,
    "flavour=pilau_spice": 0.30,
    "texture=coarse": 0.20,
    "pack_size_g=500": 0.15,
    "price_per_100g_kes": -0.70,
}
ASSUMED_ASC_NONE = -0.60
# Respondent-level variation in tastes, so the data is not trivially fitted.
TASTE_SD = 0.30

AGE_BANDS = ["18-24", "25-34", "35-44", "45-54", "55+"]
MEAT_FREQ = ["daily", "weekly", "monthly", "rarely"]
REGIONS = ["Nairobi", "Kiambu", "Mombasa", "Nakuru", "Kisumu"]


def assumed_params(spec: EncoderSpec = SOY_MINCE_V1) -> np.ndarray:
    return np.array([ASSUMED_COEFFICIENTS[n] for n in spec.feature_names()] + [ASSUMED_ASC_NONE])


def generate_responses(n_respondents: int = 120, seed: int = 42,
                       spec: EncoderSpec = SOY_MINCE_V1) -> list[dict[str, Any]]:
    """Return rows in the response CSV format (see docs/DATA_STRATEGY.md §4)."""
    design = load_design()
    blocks = sorted({b for b, _ in design})
    rng = np.random.default_rng(seed)
    base = assumed_params(spec)
    rows: list[dict[str, Any]] = []
    for r in range(n_respondents):
        block = blocks[r % len(blocks)]
        params = base + np.concatenate([rng.normal(0.0, TASTE_SD, len(base) - 1), [0.0]])
        row: dict[str, Any] = {"respondent_code": f"SYN-{r + 1:04d}", "block": block}
        for t in range(1, TASKS_PER_BLOCK + 1):
            alts = design[(block, t)]
            X = encode_alternatives(spec, alts)
            u = np.concatenate([X @ params[:-1], [params[-1]]])
            u = u + rng.gumbel(size=len(u))
            choice = int(np.argmax(u))
            row[f"task_{t}"] = "none" if choice == len(alts) else "AB"[choice]
        row["age_band"] = AGE_BANDS[int(rng.integers(len(AGE_BANDS)))]
        row["region"] = REGIONS[int(rng.integers(len(REGIONS)))]
        row["meat_frequency"] = MEAT_FREQ[int(rng.integers(len(MEAT_FREQ)))]
        rows.append(row)
    return rows
