"""Backward-compatible enhanced feature encoders.

The deployed encoder remains ``encode_alternatives``; this module adds explicit
feature engineering for benchmarking and future optional models.  Since the
repository models a product-choice survey rather than protein residues, amino-
acid tables are intentionally not used.  The equivalent feature set captures
attribute level effects, price effects, interactions, and task context.
"""

from __future__ import annotations

from typing import Iterable, Mapping

import numpy as np

from .features import EncoderSpec, encode_alternatives, validate_alternative


AA_PHYSICOCHEMICAL = {
    "A": {"hydrophobicity": 1.8, "charge": 0.0, "polarity": 8.1, "weight": 89.09, "flexibility": 0.36},
    "C": {"hydrophobicity": 2.5, "charge": 0.0, "polarity": 5.5, "weight": 121.15, "flexibility": 0.35},
    "D": {"hydrophobicity": -3.5, "charge": -1.0, "polarity": 13.0, "weight": 133.10, "flexibility": 0.51},
    "E": {"hydrophobicity": -3.5, "charge": -1.0, "polarity": 12.3, "weight": 147.13, "flexibility": 0.50},
    "F": {"hydrophobicity": 2.8, "charge": 0.0, "polarity": 5.2, "weight": 165.19, "flexibility": 0.31},
    "G": {"hydrophobicity": -0.4, "charge": 0.0, "polarity": 9.0, "weight": 75.07, "flexibility": 0.54},
    "H": {"hydrophobicity": -3.2, "charge": 0.1, "polarity": 10.4, "weight": 155.16, "flexibility": 0.32},
    "I": {"hydrophobicity": 4.5, "charge": 0.0, "polarity": 5.2, "weight": 131.17, "flexibility": 0.46},
    "K": {"hydrophobicity": -3.9, "charge": 1.0, "polarity": 11.3, "weight": 146.19, "flexibility": 0.47},
    "L": {"hydrophobicity": 3.8, "charge": 0.0, "polarity": 4.9, "weight": 131.17, "flexibility": 0.37},
    "M": {"hydrophobicity": 1.9, "charge": 0.0, "polarity": 5.7, "weight": 149.21, "flexibility": 0.30},
    "N": {"hydrophobicity": -3.5, "charge": 0.0, "polarity": 11.6, "weight": 132.12, "flexibility": 0.46},
    "P": {"hydrophobicity": -1.6, "charge": 0.0, "polarity": 10.5, "weight": 115.13, "flexibility": 0.51},
    "Q": {"hydrophobicity": -3.5, "charge": 0.0, "polarity": 10.5, "weight": 146.15, "flexibility": 0.49},
    "R": {"hydrophobicity": -4.5, "charge": 1.0, "polarity": 10.5, "weight": 174.20, "flexibility": 0.53},
    "S": {"hydrophobicity": -0.8, "charge": 0.0, "polarity": 9.2, "weight": 105.09, "flexibility": 0.51},
    "T": {"hydrophobicity": -0.7, "charge": 0.0, "polarity": 8.6, "weight": 119.12, "flexibility": 0.44},
    "V": {"hydrophobicity": 4.2, "charge": 0.0, "polarity": 5.9, "weight": 117.15, "flexibility": 0.39},
    "W": {"hydrophobicity": -0.9, "charge": 0.0, "polarity": 5.4, "weight": 204.23, "flexibility": 0.31},
    "Y": {"hydrophobicity": -1.3, "charge": 0.0, "polarity": 6.2, "weight": 181.19, "flexibility": 0.42},
}


def encode_residue_window(sequence: str) -> np.ndarray:
    """Encode a residue sequence with simple physicochemical vectors.

    This is a future-ready optional representation: unknown residues are
    encoded as zero; no claim is made that it replaces an empirically selected
    AAIndex profile.
    """
    names = ("hydrophobicity", "charge", "polarity", "weight", "flexibility")
    rows = []
    for residue in sequence.upper():
        values = AA_PHYSICOCHEMICAL.get(residue)
        rows.append([values[n] if values else 0.0 for n in names])
    return np.asarray(rows, dtype=float).reshape(-1, len(names))


def enhanced_alternative_features(spec: EncoderSpec,
                                  alternatives: Iterable[Mapping]) -> np.ndarray:
    """Return baseline one-hot/dummy features plus interaction and context terms."""
    alternatives = list(alternatives)
    base = encode_alternatives(spec, alternatives)
    rows = [dict(a) for a in alternatives]
    if not rows:
        return np.zeros((0, base.shape[1] + 4), dtype=float)

    price = np.array([float(a[spec.price_centre if False else "price_per_100g_kes"]) for a in rows])
    price_norm = (price - spec.price_centre) / spec.price_scale
    premium = (price_norm > 0).astype(float)
    coarse = np.array([float(a.get("texture") == "coarse") for a in rows])
    pilau = np.array([float(a.get("flavour") == "pilau_spice") for a in rows])
    tomato = np.array([float(a.get("flavour") == "tomato_onion") for a in rows])
    pack500 = np.array([float(a.get("pack_size_g") == 500) for a in rows])

    extras = np.column_stack([
        price_norm * pilau,
        price_norm * coarse,
        pack500 * tomato,
        premium,
    ])
    return np.hstack([base, extras])
