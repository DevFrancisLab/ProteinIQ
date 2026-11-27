"""Convert choice-task records into padded arrays for the models.

A task record is a mapping:
    {"respondent": str, "alternatives": [attrs, ...], "selected": int | None}
``selected`` is the index of the chosen alternative, or None for "none of these".
"""

from __future__ import annotations

import hashlib
import json
from typing import Any, Iterable, Mapping, Sequence

import numpy as np

from .clogit import ChoiceData
from .features import EncoderSpec, encode_alternatives

TaskRecord = Mapping[str, Any]


def build_choice_data(spec: EncoderSpec, tasks: Sequence[TaskRecord]) -> tuple[ChoiceData, np.ndarray]:
    """Return (ChoiceData, respondent ids array aligned with tasks)."""
    if not tasks:
        raise ValueError("No choice tasks supplied.")
    J = max(len(t["alternatives"]) for t in tasks)
    K = spec.n_features
    X = np.zeros((len(tasks), J, K))
    mask = np.zeros((len(tasks), J), dtype=bool)
    y = np.zeros(len(tasks), dtype=int)
    respondents = np.empty(len(tasks), dtype=object)
    for i, t in enumerate(tasks):
        alts = t["alternatives"]
        X[i, : len(alts)] = encode_alternatives(spec, alts)
        mask[i, : len(alts)] = True
        sel = t["selected"]
        if sel is None:
            y[i] = J
        else:
            if not 0 <= int(sel) < len(alts):
                raise ValueError(f"Task {i}: selected index {sel} out of range.")
            y[i] = int(sel)
        respondents[i] = str(t["respondent"])
    return ChoiceData(X, mask, y), respondents


def data_hash(tasks: Iterable[TaskRecord]) -> str:
    canon = sorted(
        json.dumps({"r": str(t["respondent"]), "a": t["alternatives"], "s": t["selected"]},
                   sort_keys=True, default=str)
        for t in tasks
    )
    return hashlib.sha256("\n".join(canon).encode()).hexdigest()
