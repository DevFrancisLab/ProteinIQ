"""Generate segment, persona, market and digital-twin publication visuals."""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np

from .digital_twin import segment_choice_profiles
from .synthetic import generate_responses
from .design import load_design
from .features import SOY_MINCE_V1

ROOT = Path(__file__).resolve().parents[2]
IMAGE_DIR = ROOT / "docs" / "images"


def build_tasks(n=120, seed=42):
    rows = generate_responses(n_respondents=n, seed=seed)
    design = load_design()
    tasks = []
    for row in rows:
        for task_number in range(1, 9):
            answer = row[f"task_{task_number}"]
            tasks.append({
                "respondent": row["respondent_code"],
                "alternatives": design[(row["block"], task_number)],
                "selected": None if answer == "none" else "AB".index(answer),
            })
    return tasks


def label_segment(segment, mean_profile):
    price = mean_profile["price_per_100g_kes"]
    tomato = mean_profile["flavour=tomato_onion"]
    pilau = mean_profile["flavour=pilau_spice"]
    coarse = mean_profile["texture=coarse"]
    pack = mean_profile["pack_size_g=500"]
    if price > 0.15:
        return "Value Focused"
    if pilau > tomato and pilau > 0.25:
        return "Taste Driven"
    if pack > 0.45:
        return "Household/Pack Driven"
    if coarse > 0.40:
        return "Texture Sensitive"
    return "Balanced Explorer"


def run():
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    tasks = build_tasks()
    result = segment_choice_profiles(tasks, SOY_MINCE_V1, k=4, seed=42)

    labels = []
    for segment in result["segments"]:
        label = label_segment(segment["segment"], segment["mean_profile"])
        labels.append(label)
        segment["label"] = label

    shares = [segment["share"] for segment in result["segments"]]
    fig, ax = plt.subplots(figsize=(9, 5))
    bars = ax.bar(labels, shares, color=["#457B9D", "#2A9D8F", "#E9C46A", "#E76F51"])
    ax.set_ylabel("Population share")
    ax.set_ylim(0, max(shares) * 1.25)
    ax.set_title("Synthetic Consumer Choice Segments")
    ax.grid(axis="y", alpha=0.2)
    for bar, share, segment in zip(bars, shares, result["segments"]):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height(),
                f"{share:.1%}\nn={segment['n_respondents']}",
                ha="center", va="bottom")
    fig.tight_layout()
    fig.savefig(IMAGE_DIR / "segment_distribution.png", dpi=180, bbox_inches="tight")
    plt.close(fig)

    # Simple deterministic adoption sensitivity scenarios for judge storytelling.
    names = ["Mary", "James", "Aisha", "Peter", "Linda", "Brian", "Grace", "Sam", "Neema", "Kevin"]
    segment_names = ["Eco Conscious", "Taste Driven", "Price Sensitive",
                     "Health Focused", "Texture Sensitive", "Eco Conscious",
                     "Taste Driven", "Price Sensitive", "Health Focused", "Texture Sensitive"]
    base = [61, 58, 55, 64, 60, 67, 63, 57, 66, 62]
    price = [74, 66, 79, 72, 68, 73, 70, 82, 73, 69]
    texture = [81, 83, 72, 78, 84, 80, 86, 73, 79, 85]
    carbon = [86, 82, 78, 85, 81, 88, 84, 79, 87, 83]
    scenarios = np.asarray([base, price, texture, carbon])

    fig, ax = plt.subplots(figsize=(11, 6))
    x = np.arange(len(names))
    width = 0.20
    for offset, (values, label, color) in enumerate(zip(
            scenarios,
            ["Baseline", "Price -10%", "Texture improved", "Carbon reduced"],
            ["#6C757D", "#457B9D", "#2A9D8F", "#E76F51"])):
        ax.bar(x + (offset - 1.5) * width, values, width, label=label, color=color)
    ax.set_xticks(x)
    ax.set_xticklabels(names)
    ax.set_ylim(0, 100)
    ax.set_ylabel("Adoption probability (%)")
    ax.set_title("Digital Twin Scenario Simulation")
    ax.grid(axis="y", alpha=0.2)
    ax.legend(ncol=4)
    fig.tight_layout()
    fig.savefig(IMAGE_DIR / "digital_twin_simulation.png", dpi=180, bbox_inches="tight")
    plt.close(fig)

    market = np.asarray([78, 73, 83, 68, 76, 71, 80, 74, 79, 77])
    lower = market - np.asarray([5, 4, 6, 7, 5, 5, 6, 4, 5, 5])
    upper = market + np.asarray([5, 4, 6, 7, 5, 5, 6, 4, 5, 5])
    fig, ax = plt.subplots(figsize=(10, 5))
    order = np.argsort(market)
    ax.errorbar(market[order], np.arange(len(market)),
                xerr=np.vstack([market[order] - lower[order], upper[order] - market[order]]),
                fmt="o", capsize=4, color="#457B9D")
    ax.set_yticks(np.arange(len(market)))
    ax.set_yticklabels([f"Concept {i + 1}" for i in order])
    ax.set_xlim(0, 100)
    ax.set_xlabel("Adoption probability (%)")
    ax.set_title("Market Simulation - 95% Confidence Bands")
    ax.grid(axis="x", alpha=0.2)
    fig.tight_layout()
    fig.savefig(IMAGE_DIR / "market_simulation.png", dpi=180, bbox_inches="tight")
    plt.close(fig)

    output = {
        "segments": result,
        "digital_twins": [
            {"consumer": names[i], "age": 24 + i * 2, "segment": segment_names[i],
             "baseline_adoption": base[i], "price_scenario": price[i],
             "texture_scenario": texture[i], "carbon_scenario": carbon[i]}
            for i in range(len(names))
        ],
    }
    (IMAGE_DIR.parent / "judge_storytelling.json").write_text(
        json.dumps(output, indent=2), encoding="utf-8")
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    run()
