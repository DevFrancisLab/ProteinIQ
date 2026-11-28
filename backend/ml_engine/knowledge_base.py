"""Small CPU-only retrieval module for local project documentation."""

from __future__ import annotations

from pathlib import Path
from typing import Iterable

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def retrieve(query: str, roots: Iterable[Path] | None = None,
             top_k: int = 5) -> list[dict]:
    """Retrieve the most relevant paragraphs from local Markdown files."""
    repo = Path(__file__).resolve().parents[2]
    roots = list(roots or [
        repo / "docs",
        repo,
    ])
    chunks = []
    seen = set()
    for root in roots:
        if root.is_file():
            files = [root]
        else:
            files = root.glob("*.md")
        for path in files:
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            for index, paragraph in enumerate(text.split("\n\n")):
                paragraph = " ".join(paragraph.split())
                if len(paragraph) < 40 or paragraph in seen:
                    continue
                seen.add(paragraph)
                chunks.append({"source": str(path.relative_to(repo)),
                               "chunk": index,
                               "text": paragraph})

    if not chunks:
        return []
    vectorizer = TfidfVectorizer(stop_words="english", max_features=5000)
    matrix = vectorizer.fit_transform([c["text"] for c in chunks] + [query])
    scores = cosine_similarity(matrix[-1], matrix[:-1])[0]
    order = scores.argsort()[::-1][:top_k]
    return [{**chunks[i], "score": float(scores[i])} for i in order]
