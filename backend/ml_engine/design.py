"""Choice experiment design for soy mince v1.

24 paired-profile tasks in 3 blocks of 8. Each task shows A and B plus a
"None of these" option. The design is generated deterministically from a seed
and exported to ``data/soy_mince_v1_design.csv`` for the survey form.
"""

from __future__ import annotations

import csv
import itertools
from pathlib import Path
from typing import Any

import numpy as np

from .features import PRICE_ATTRIBUTE, SOY_MINCE_V1, EncoderSpec, encode_alternatives

N_BLOCKS = 3
TASKS_PER_BLOCK = 8
DESIGN_SEED = 2026
DESIGN_COLUMNS = ["block", "task", "alt", "flavour", "texture", "pack_size_g", PRICE_ATTRIBUTE]
DESIGN_PATH = Path(__file__).parent / "data" / "soy_mince_v1_design.csv"


def full_factorial(spec: EncoderSpec = SOY_MINCE_V1) -> list[dict[str, Any]]:
    names = [a.name for a in spec.categorical] + [PRICE_ATTRIBUTE]
    levels = [list(a.levels) for a in spec.categorical] + [list(spec.price_levels)]
    return [dict(zip(names, combo)) for combo in itertools.product(*levels)]


def _n_differences(a: dict[str, Any], b: dict[str, Any]) -> int:
    return sum(a[k] != b[k] for k in a)


def level_balance(profiles: list[dict[str, Any]], spec: EncoderSpec = SOY_MINCE_V1) -> dict[str, dict[str, int]]:
    out: dict[str, dict[str, int]] = {}
    for name in spec.attribute_names():
        counts: dict[str, int] = {}
        for p in profiles:
            counts[str(p[name])] = counts.get(str(p[name]), 0) + 1
        out[name] = counts
    return out


def max_abs_feature_correlation(profiles: list[dict[str, Any]], spec: EncoderSpec = SOY_MINCE_V1) -> float:
    X = encode_alternatives(spec, profiles)
    C = np.corrcoef(X, rowvar=False)
    # Dummies of the same attribute are correlated by construction; ignore them.
    groups = []
    for attr in spec.categorical:
        groups.extend([attr.name] * len(attr.dummy_levels()))
    groups.append(PRICE_ATTRIBUTE)
    worst = 0.0
    for i in range(len(groups)):
        for j in range(i + 1, len(groups)):
            if groups[i] != groups[j]:
                worst = max(worst, abs(float(C[i, j])))
    return worst


def _imbalance(profiles: list[dict[str, Any]], spec: EncoderSpec) -> float:
    score = 0.0
    for counts in level_balance(profiles, spec).values():
        vals = np.array(list(counts.values()), dtype=float)
        score += float(vals.max() - vals.min())
    return score


def generate_design(spec: EncoderSpec = SOY_MINCE_V1, seed: int = DESIGN_SEED,
                    tries: int = 4000) -> list[dict[str, Any]]:
    """Return design rows: block, task, alt ('A'/'B') and attribute levels."""
    rng = np.random.default_rng(seed)
    base = full_factorial(spec)
    n_slots = N_BLOCKS * TASKS_PER_BLOCK * 2
    best: tuple[float, list[dict[str, Any]]] | None = None
    for _ in range(tries):
        extra_idx = rng.choice(len(base), size=n_slots - len(base), replace=False)
        slots = base + [base[i] for i in extra_idx]
        order = rng.permutation(len(slots))
        slots = [slots[i] for i in order]
        pairs = [(slots[2 * i], slots[2 * i + 1]) for i in range(n_slots // 2)]
        if any(_n_differences(a, b) < 2 for a, b in pairs):
            continue
        score = _imbalance(slots, spec) + 10 * max_abs_feature_correlation(slots, spec)
        if best is None or score < best[0]:
            best = (score, [dict(p) for p in slots])
    if best is None:
        raise RuntimeError("Could not generate a valid design.")
    slots = best[1]
    rows: list[dict[str, Any]] = []
    for t in range(n_slots // 2):
        block, task = t // TASKS_PER_BLOCK + 1, t % TASKS_PER_BLOCK + 1
        for alt, profile in zip("AB", (slots[2 * t], slots[2 * t + 1])):
            rows.append({"block": block, "task": task, "alt": alt, **profile})
    return rows


def write_design(rows: list[dict[str, Any]], path: Path = DESIGN_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=DESIGN_COLUMNS)
        writer.writeheader()
        for r in rows:
            writer.writerow({**r, PRICE_ATTRIBUTE: int(r[PRICE_ATTRIBUTE])})


def load_design(path: Path = DESIGN_PATH) -> dict[tuple[int, int], list[dict[str, Any]]]:
    """Return {(block, task): [alt A attrs, alt B attrs]}."""
    out: dict[tuple[int, int], list[dict[str, Any]]] = {}
    with path.open(newline="") as fh:
        for r in csv.DictReader(fh):
            key = (int(r["block"]), int(r["task"]))
            alt = {
                "flavour": r["flavour"],
                "texture": r["texture"],
                "pack_size_g": int(r["pack_size_g"]),
                PRICE_ATTRIBUTE: float(r[PRICE_ATTRIBUTE]),
            }
            out.setdefault(key, [None, None])  # type: ignore[list-item]
            out[key]["AB".index(r["alt"])] = alt
    return out


if __name__ == "__main__":  # pragma: no cover
    design_rows = generate_design()
    write_design(design_rows)
    profiles = [{k: r[k] for k in DESIGN_COLUMNS[3:]} for r in design_rows]
    print(f"Wrote {DESIGN_PATH}")
    print("Level balance:", level_balance(profiles))
    print("Max cross-attribute correlation:", round(max_abs_feature_correlation(profiles), 3))
