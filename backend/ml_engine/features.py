"""Attribute specification and feature encoding for the soy mince v1 experiment.

Training and prediction both call :func:`encode_alternatives` with the same
:class:`EncoderSpec`, so the feature representation cannot drift between them.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any, Iterable, Mapping

import numpy as np

PRICE_ATTRIBUTE = "price_per_100g_kes"


@dataclass(frozen=True)
class CategoricalAttribute:
    name: str
    levels: tuple[Any, ...]
    reference: Any

    def dummy_levels(self) -> list[Any]:
        return [lvl for lvl in self.levels if lvl != self.reference]


@dataclass(frozen=True)
class EncoderSpec:
    """Describes how product attributes map to model features."""

    design_version: str
    categorical: tuple[CategoricalAttribute, ...]
    price_levels: tuple[float, ...]
    price_centre: float
    price_scale: float
    untested_attributes: tuple[str, ...] = field(default_factory=tuple)

    @property
    def price_min(self) -> float:
        return float(min(self.price_levels))

    @property
    def price_max(self) -> float:
        return float(max(self.price_levels))

    def feature_names(self) -> list[str]:
        names: list[str] = []
        for attr in self.categorical:
            names.extend(f"{attr.name}={lvl}" for lvl in attr.dummy_levels())
        names.append(PRICE_ATTRIBUTE)
        return names

    @property
    def n_features(self) -> int:
        return len(self.feature_names())

    def attribute_names(self) -> list[str]:
        return [a.name for a in self.categorical] + [PRICE_ATTRIBUTE]

    def supported_levels(self) -> dict[str, Any]:
        out: dict[str, Any] = {a.name: list(a.levels) for a in self.categorical}
        out[PRICE_ATTRIBUTE] = {"min": self.price_min, "max": self.price_max,
                                "tested_levels": list(self.price_levels)}
        return out

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["categorical"] = [
            {"name": a.name, "levels": list(a.levels), "reference": a.reference}
            for a in self.categorical
        ]
        d["price_levels"] = list(self.price_levels)
        d["untested_attributes"] = list(self.untested_attributes)
        return d

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> "EncoderSpec":
        return cls(
            design_version=d["design_version"],
            categorical=tuple(
                CategoricalAttribute(c["name"], tuple(c["levels"]), c["reference"])
                for c in d["categorical"]
            ),
            price_levels=tuple(float(p) for p in d["price_levels"]),
            price_centre=float(d["price_centre"]),
            price_scale=float(d["price_scale"]),
            untested_attributes=tuple(d.get("untested_attributes", ())),
        )


SOY_MINCE_V1 = EncoderSpec(
    design_version="soy_mince_v1",
    categorical=(
        CategoricalAttribute("flavour", ("plain", "tomato_onion", "pilau_spice"), "plain"),
        CategoricalAttribute("texture", ("fine", "coarse"), "fine"),
        CategoricalAttribute("pack_size_g", (250, 500), 250),
    ),
    price_levels=(90.0, 120.0, 150.0),
    price_centre=120.0,
    price_scale=30.0,
    untested_attributes=("prep_time_min",),
)


def price_per_100g(price_kes: float, pack_size_g: float) -> float:
    """Convert a pack price to a price per 100 g."""
    return float(price_kes) * 100.0 / float(pack_size_g)


def validate_alternative(spec: EncoderSpec, alt: Mapping[str, Any]) -> dict[str, str]:
    """Return {attribute: message} for every unsupported value. Empty means valid."""
    errors: dict[str, str] = {}
    for attr in spec.categorical:
        value = alt.get(attr.name)
        if value not in attr.levels:
            errors[attr.name] = (
                f"Unsupported value {value!r}. The model was trained on: "
                f"{', '.join(str(lvl) for lvl in attr.levels)}."
            )
    price = alt.get(PRICE_ATTRIBUTE)
    try:
        price_f = float(price)
    except (TypeError, ValueError):
        errors[PRICE_ATTRIBUTE] = "Price per 100 g is missing or not a number."
    else:
        if not (spec.price_min - 1e-9 <= price_f <= spec.price_max + 1e-9):
            errors[PRICE_ATTRIBUTE] = (
                f"Price per 100 g is KES {price_f:.0f}. The model was only tested between "
                f"KES {spec.price_min:.0f} and KES {spec.price_max:.0f} per 100 g."
            )
    return errors


def encode_alternative(spec: EncoderSpec, alt: Mapping[str, Any]) -> np.ndarray:
    errors = validate_alternative(spec, alt)
    if errors:
        raise ValueError(f"Invalid alternative: {errors}")
    row: list[float] = []
    for attr in spec.categorical:
        row.extend(1.0 if alt[attr.name] == lvl else 0.0 for lvl in attr.dummy_levels())
    row.append((float(alt[PRICE_ATTRIBUTE]) - spec.price_centre) / spec.price_scale)
    return np.asarray(row, dtype=float)


def encode_alternatives(spec: EncoderSpec, alts: Iterable[Mapping[str, Any]]) -> np.ndarray:
    """Encode a list of alternatives to a (n_alternatives, n_features) matrix."""
    rows = [encode_alternative(spec, a) for a in alts]
    if not rows:
        return np.zeros((0, spec.n_features))
    return np.vstack(rows)
