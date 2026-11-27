"""Rule-based next-experiment recommendations (docs/ML_DESIGN.md §8). No LLM.

Every recommendation cites the numbers it used in ``evidence``.
"""

from __future__ import annotations

from typing import Any

CLOSE_GAP = 0.05
DOMINANT_IMPORTANCE = 40.0

LABELS = {
    "flavour": "flavour", "texture": "texture", "pack_size_g": "pack size",
    "price_per_100g_kes": "price",
}


def recommend(result: dict[str, Any], *, data_type: str, coefficients: dict[str, float]) -> list[dict[str, Any]]:
    recs: list[dict[str, Any]] = []
    if data_type == "synthetic":
        recs.append({
            "rule": "synthetic_data",
            "text": "Collect real consumer responses before acting on these results. The current model "
                    "was trained on synthetic data.",
            "evidence": {"data_type": data_type},
        })

    ranked = sorted(result["results"], key=lambda r: r["choice_probability"], reverse=True)
    if len(ranked) >= 2:
        gap = ranked[0]["choice_probability"] - ranked[1]["choice_probability"]
        if gap < CLOSE_GAP:
            recs.append({
                "rule": "close_concepts",
                "text": f"{ranked[0]['name']} and {ranked[1]['name']} are close. Test them head to head "
                        "with more respondents before choosing.",
                "evidence": {"leader": ranked[0]["name"], "runner_up": ranked[1]["name"],
                             "gap": gap, "threshold": CLOSE_GAP},
            })

    top = max(result["attribute_importance"], key=lambda a: a["importance_pct"])
    if top["importance_pct"] > DOMINANT_IMPORTANCE:
        recs.append({
            "rule": "dominant_attribute",
            "text": f"Test more {LABELS.get(top['attribute'], top['attribute'])} options in the next survey. "
                    f"It accounts for {top['importance_pct']:.0f}% of attribute importance.",
            "evidence": {"attribute": top["attribute"], "importance_pct": top["importance_pct"],
                         "threshold": DOMINANT_IMPORTANCE},
        })

    price_coef = coefficients.get("price_per_100g_kes", 0.0)
    if price_coef >= 0:
        recs.append({
            "rule": "price_effect_unclear",
            "text": "The data does not show lower prices being preferred. Widen the price range or add "
                    "respondents in the next survey.",
            "evidence": {"price_coefficient": price_coef},
        })

    if not recs or all(r["rule"] == "synthetic_data" for r in recs):
        recs.append({
            "rule": "validate_leader",
            "text": f"Run a validation survey on {ranked[0]['name']} with a larger and more varied sample.",
            "evidence": {"leader": ranked[0]["name"], "choice_probability": ranked[0]["choice_probability"]},
        })
    return recs
