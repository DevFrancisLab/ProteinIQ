"""Interpretation of a fitted conditional logit."""

from __future__ import annotations

from typing import Any, Mapping, Sequence

import numpy as np

from .clogit import probabilities
from .features import PRICE_ATTRIBUTE, EncoderSpec, encode_alternatives


def part_worths(spec: EncoderSpec, coef: np.ndarray) -> list[dict[str, Any]]:
    """Utility of each level relative to its reference level (reference = 0)."""
    out: list[dict[str, Any]] = []
    i = 0
    for attr in spec.categorical:
        out.append({"attribute": attr.name, "level": attr.reference, "utility": 0.0, "reference": True})
        for lvl in attr.dummy_levels():
            out.append({"attribute": attr.name, "level": lvl, "utility": float(coef[i]), "reference": False})
            i += 1
    for p in spec.price_levels:
        out.append({
            "attribute": PRICE_ATTRIBUTE, "level": p,
            "utility": float(coef[i] * (p - spec.price_centre) / spec.price_scale),
            "reference": p == spec.price_centre,
        })
    return out


def attribute_importance(spec: EncoderSpec, coef: np.ndarray) -> list[dict[str, Any]]:
    """Range of part-worths per attribute as a share of the total range."""
    ranges: dict[str, float] = {}
    for pw in part_worths(spec, coef):
        lo, hi = ranges.get(pw["attribute"] + "_lo", np.inf), ranges.get(pw["attribute"] + "_hi", -np.inf)
        ranges[pw["attribute"] + "_lo"] = min(lo, pw["utility"])
        ranges[pw["attribute"] + "_hi"] = max(hi, pw["utility"])
    spans = {a: ranges[a + "_hi"] - ranges[a + "_lo"] for a in spec.attribute_names()}
    total = sum(spans.values())
    return [
        {"attribute": a, "utility_range": float(s),
         "importance_pct": float(100.0 * s / total) if total > 0 else 0.0}
        for a, s in spans.items()
    ]


def contributions(spec: EncoderSpec, coef: np.ndarray, alt: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Split an alternative's utility by attribute. Sum equals x . beta."""
    x = encode_alternatives(spec, [alt])[0]
    names = spec.feature_names()
    out: list[dict[str, Any]] = []
    i = 0
    for attr in spec.categorical:
        n = len(attr.dummy_levels())
        out.append({"attribute": attr.name, "level": alt[attr.name],
                    "utility": float(x[i:i + n] @ coef[i:i + n])})
        i += n
    assert names[i] == PRICE_ATTRIBUTE
    out.append({"attribute": PRICE_ATTRIBUTE, "level": float(alt[PRICE_ATTRIBUTE]),
                "utility": float(x[i] * coef[i])})
    return out


def price_grid(spec: EncoderSpec, step: float = 10.0) -> list[float]:
    return [float(p) for p in np.arange(spec.price_min, spec.price_max + 1e-9, step)]


def price_curve(spec: EncoderSpec, params: np.ndarray, alternatives: Sequence[Mapping[str, Any]],
                target: int = 0) -> list[dict[str, float]]:
    """Choice share of ``alternatives[target]`` as its price moves over the tested range."""
    points = []
    for p in price_grid(spec):
        alts = [dict(a) for a in alternatives]
        alts[target][PRICE_ATTRIBUTE] = p
        X = encode_alternatives(spec, alts)[None, :, :]
        mask = np.ones((1, len(alts)), dtype=bool)
        P = probabilities(params, X, mask)[0]
        points.append({PRICE_ATTRIBUTE: p, "share": float(P[target])})
    return points
