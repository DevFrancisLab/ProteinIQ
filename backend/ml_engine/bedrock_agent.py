"""Optional Bedrock recommendation agent with a local fallback."""

from __future__ import annotations

import os
from typing import Any


def bedrock_recommendation(query: str,
                           evidence: dict[str, Any],
                           retrieved_context: list[dict],
                           region: str | None = None,
                           model_id: str | None = None) -> dict[str, Any]:
    """Call Bedrock only when AWS credentials and a model ID are configured.

    This adapter supports Claude/Bedrock-style Converse APIs.  It provides a
    deterministic local fallback for offline development and prevents hidden
    dependency or credential assumptions.
    """
    model_id = model_id or os.environ.get("BEDROCK_MODEL_ID")
    region = region or os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION")
    if not model_id:
        return {
            "provider": "local",
            "answer": ("Use the measured choice shares and cited evidence below. "
                       "Collect real respondents before making a commercial decision."),
            "evidence": evidence,
            "sources": [c["source"] for c in retrieved_context],
        }

    try:
        import boto3
    except ImportError:
        return {"provider": "local_fallback", "answer": "boto3 is not installed.",
                "evidence": evidence, "sources": [c["source"] for c in retrieved_context]}

    context = "\n\n".join(f"{c['source']}: {c['text']}" for c in retrieved_context[:5])
    prompt = (
        "You are a conservative alternative-protein research assistant. "
        "Use only the evidence supplied. Never claim causality or real sales. "
        f"Question: {query}\nEvidence JSON: {evidence}\nLocal context:\n{context}"
    )
    client = boto3.client("bedrock-runtime", region_name=region)
    response = client.converse(
        modelId=model_id,
        messages=[{"role": "user", "content": [{"text": prompt}]}],
        inferenceConfig={"temperature": 0.2, "maxTokens": 700},
    )
    content = response["output"]["message"]["content"]
    answer = " ".join(part["text"] for part in content if "text" in part)
    return {"provider": "bedrock", "model_id": model_id, "answer": answer,
            "evidence": evidence, "sources": [c["source"] for c in retrieved_context]}
