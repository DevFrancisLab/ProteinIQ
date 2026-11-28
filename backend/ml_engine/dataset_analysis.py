"""Generate dataset audit tables and plots for the synthetic choice dataset."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

import matplotlib.pyplot as plt

from .synthetic import generate_responses
from .design import load_design


def analyze(n=120, seed=42, output_dir="dataset_assets"):
    root = Path(__file__).resolve().parents[2]
    out = root / output_dir
    out.mkdir(parents=True, exist_ok=True)
    rows = generate_responses(n_respondents=n, seed=seed)
    design = load_design()

    choices = Counter()
    flavour = Counter()
    texture = Counter()
    pack = Counter()
    price = Counter()
    for row in rows:
        for task_no in range(1, 9):
            answer = row[f"task_{task_no}"]
            choices[answer] += 1
            for alt in design[(row["block"], task_no)]:
                flavour[alt["flavour"]] += 1
                texture[alt["texture"]] += 1
                pack[str(alt["pack_size_g"])] += 1
                price[str(alt["price_per_100g_kes"])] += 1

    plt.figure(figsize=(7, 4))
    plt.bar(list(choices), [choices[k] for k in choices])
    plt.title("Choice outcome distribution (synthetic)")
    plt.ylabel("Tasks")
    plt.tight_layout()
    plt.savefig(out / "choice_distribution.png", dpi=150)
    plt.close()

    fig, axes = plt.subplots(2, 2, figsize=(10, 7))
    for ax, title, data in (
        (axes[0, 0], "Flavour", flavour),
        (axes[0, 1], "Texture", texture),
        (axes[1, 0], "Pack size (g)", pack),
        (axes[1, 1], "Price per 100 g", price),
    ):
        ax.bar(list(data), [data[k] for k in data])
        ax.set_title(title)
        ax.tick_params(axis="x", rotation=30)
    fig.suptitle("Attribute exposure in synthetic tasks")
    fig.tight_layout()
    fig.savefig(out / "attribute_distribution.png", dpi=150)
    plt.close(fig)

    summary = {
        "respondents": n,
        "tasks": n * 8,
        "choice_distribution": dict(choices),
        "none_rate": choices["none"] / (n * 8),
        "duplicate_responder_codes": len(rows) - len({r["respondent_code"] for r in rows}),
        "missing_answers": sum(r[f"task_{i}"] in ("", None) for r in rows for i in range(1, 9)),
    }
    (out / "dataset_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    analyze()
