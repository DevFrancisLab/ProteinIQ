"""Train and predict entry points used by the Django layer."""

from __future__ import annotations

import platform
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Mapping, Sequence

import numpy as np
import scipy

from . import __version__ as engine_version
from . import clogit
from .data_prep import TaskRecord, build_choice_data, data_hash
from .evaluate import evaluate
from .explain import attribute_importance, contributions, part_worths, price_curve
from .features import EncoderSpec, encode_alternatives

MODEL_TYPE = "L2-regularised conditional logit"
DEFAULT_LAMBDA = 0.1
DEFAULT_SEED = 0


@dataclass
class TrainedModel:
    version: str
    spec: EncoderSpec
    coef: np.ndarray
    asc_none: float
    lam: float
    data_hash: str
    trained_at: str
    evaluation: dict[str, Any]
    fit_info: dict[str, Any] = field(default_factory=dict)

    @property
    def params(self) -> np.ndarray:
        return np.concatenate([self.coef, [self.asc_none]])

    def coefficients(self) -> dict[str, float]:
        out = dict(zip(self.spec.feature_names(), (float(c) for c in self.coef)))
        out["asc_none"] = float(self.asc_none)
        return out

    def to_dict(self) -> dict[str, Any]:
        return {
            "version": self.version, "model_type": MODEL_TYPE,
            "spec": self.spec.to_dict(), "coefficients": self.coefficients(),
            "lambda": self.lam, "data_hash": self.data_hash, "trained_at": self.trained_at,
            "evaluation": self.evaluation, "fit_info": self.fit_info,
        }

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> "TrainedModel":
        spec = EncoderSpec.from_dict(d["spec"])
        coefs = d["coefficients"]
        return cls(
            version=d["version"], spec=spec,
            coef=np.array([coefs[n] for n in spec.feature_names()], dtype=float),
            asc_none=float(coefs["asc_none"]), lam=float(d["lambda"]),
            data_hash=d["data_hash"], trained_at=d["trained_at"],
            evaluation=d["evaluation"], fit_info=d.get("fit_info", {}),
        )


def train_model(spec: EncoderSpec, tasks: Sequence[TaskRecord], lam: float = DEFAULT_LAMBDA,
                seed: int = DEFAULT_SEED, now: datetime | None = None) -> TrainedModel:
    """Evaluate on held-out respondents, then fit the final model on all respondents."""
    data, respondents = build_choice_data(spec, tasks)
    evaluation = evaluate(data, respondents, lam=lam, seed=seed)
    evaluation["final_model_fit"] = "all respondents (metrics come from the respondent-grouped split above)"
    model = clogit.fit(data, lam=lam)
    if not model.converged:
        raise RuntimeError("Conditional logit did not converge.")
    now = now or datetime.now(timezone.utc)
    h = data_hash(tasks)
    return TrainedModel(
        version=f"clogit-{now:%Y%m%d}-{h[:8]}", spec=spec, coef=model.coef, asc_none=model.asc_none,
        lam=lam, data_hash=h, trained_at=now.isoformat(), evaluation=evaluation,
        fit_info={
            "n_tasks": data.n_tasks, "n_respondents": len(set(respondents.tolist())),
            "iterations": model.n_iter, "seed": seed, "engine_version": engine_version,
            "numpy": np.__version__, "scipy": scipy.__version__, "python": platform.python_version(),
        },
    )


def model_explanation(model: TrainedModel) -> dict[str, Any]:
    reference = {a.name: a.reference for a in model.spec.categorical}
    reference["price_per_100g_kes"] = model.spec.price_centre
    return {
        "part_worths": part_worths(model.spec, model.coef),
        "attribute_importance": attribute_importance(model.spec, model.coef),
        "price_sensitivity": {
            "available": len(model.spec.price_levels) >= 2,
            "description": "Estimated share of a reference concept (reference levels) against "
                           "'none of these' as its price per 100 g moves over the tested range.",
            "reference_concept": reference,
            "points": price_curve(model.spec, model.params, [reference]),
        },
        "supported_levels": model.spec.supported_levels(),
        "untested_attributes": list(model.spec.untested_attributes),
    }


def predict(model: TrainedModel, alternatives: Sequence[Mapping[str, Any]]) -> dict[str, Any]:
    """Choice probabilities among ``alternatives`` plus none, with explanations."""
    X = encode_alternatives(model.spec, alternatives)[None, :, :]
    mask = np.ones((1, len(alternatives)), dtype=bool)
    P = clogit.probabilities(model.params, X, mask)[0]
    U = X[0] @ model.coef
    results = []
    for j, alt in enumerate(alternatives):
        results.append({
            "choice_probability": float(P[j]),
            "utility": float(U[j]),
            "constant": 0.0,
            "contributions": contributions(model.spec, model.coef, alt),
            "price_sensitivity": price_curve(model.spec, model.params, alternatives, target=j),
        })
    return {"results": results, "none_probability": float(P[-1]), "none_utility": model.asc_none}
