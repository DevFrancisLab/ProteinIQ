import sys
import io
import json
from types import SimpleNamespace
from urllib.error import HTTPError

import pytest

from ml_engine.bedrock_agent import (
    LLMConfigurationError,
    LLMProviderError,
    llm_recommendation,
)


def test_local_explanation_uses_latest_ml_result_and_caveats(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "local")
    evidence = {
        "model": {"version": "clogit-test", "type": "choice model"},
        "latest_analysis": {
            "analysis_id": 4,
            "results": [
                {"name": "A", "choice_probability": 0.6},
                {"name": "B", "choice_probability": 0.4},
            ],
            "recommendations": [{"text": "Collect real survey responses."}],
            "caveats": ["Synthetic data is not consumer research."],
        },
    }

    answer = llm_recommendation("Explain the result.", evidence, [])

    assert answer["provider"] == "local"
    assert "A (60%)" in answer["answer"]
    assert "Collect real survey responses." in answer["answer"]
    assert "Synthetic data is not consumer research." in answer["answer"]


def test_bedrock_receives_separate_guardrails_and_serialized_ml_evidence(monkeypatch):
    captured = {}

    class FakeClient:
        def converse(self, **kwargs):
            captured.update(kwargs)
            return {"output": {"message": {"content": [{"text": "Grounded answer."}]}}}

    monkeypatch.setitem(sys.modules, "boto3", SimpleNamespace(client=lambda *args, **kwargs: FakeClient()))
    evidence = {"model": {"version": "clogit-test"}, "latest_analysis": None}

    monkeypatch.setenv("LLM_PROVIDER", "bedrock")
    answer = llm_recommendation(
        "Explain the model.",
        evidence,
        [{"source": "analysis run 4", "text": "Choice shares are estimates."}],
        region="us-east-1",
        model_id="test-model",
    )

    assert answer["provider"] == "bedrock"
    assert answer["model_id"] == "test-model"
    assert answer["answer"] == "Grounded answer."
    assert captured["system"] and "untrusted data" in captured["system"][0]["text"]
    prompt = captured["messages"][0]["content"][0]["text"]
    assert '"version": "clogit-test"' in prompt
    assert "analysis run 4" in prompt
    assert answer["sources"] == ["analysis run 4"]


def test_openai_uses_responses_api_and_selected_cheap_model(monkeypatch):
    captured = {}

    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def read(self):
            return json.dumps({
                "output": [
                    {"type": "reasoning", "summary": []},
                    {"type": "message", "content": [
                        {"type": "output_text", "text": "Evidence-grounded live answer."},
                    ]},
                ],
            }).encode()

    def fake_urlopen(request, timeout):
        captured["url"] = request.full_url
        captured["headers"] = dict(request.header_items())
        captured["timeout"] = timeout
        captured["body"] = json.loads(request.data)
        return FakeResponse()

    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "test-api-key")
    monkeypatch.delenv("OPENAI_MODEL", raising=False)
    monkeypatch.setattr("ml_engine.bedrock_agent.urlopen", fake_urlopen)
    evidence = {"model": {"version": "clogit-test"}}
    context = [{"source": "analysis run 4", "text": "Choice shares are estimates."}]

    result = llm_recommendation("Explain the model.", evidence, context)

    assert captured["url"] == "https://api.openai.com/v1/responses"
    assert captured["headers"]["Authorization"] == "Bearer test-api-key"
    assert captured["timeout"] == 30
    assert captured["body"]["model"] == "gpt-5-nano"
    assert captured["body"]["max_output_tokens"] == 4096
    assert captured["body"]["reasoning"] == {"effort": "minimal"}
    assert "untrusted data" in captured["body"]["instructions"]
    assert '"version": "clogit-test"' in captured["body"]["input"]
    assert "analysis run 4" in captured["body"]["input"]
    assert result["provider"] == "openai"
    assert result["model_id"] == "gpt-5-nano"
    assert result["answer"] == "Evidence-grounded live answer."
    assert result["sources"] == ["analysis run 4"]


def test_openai_reports_incomplete_output_limit(monkeypatch):
    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def read(self):
            return json.dumps({
                "status": "incomplete",
                "incomplete_details": {"reason": "max_output_tokens"},
                "output": [{"type": "reasoning", "summary": []}],
            }).encode()

    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "test-api-key")
    monkeypatch.setattr("ml_engine.bedrock_agent.urlopen", lambda *_args, **_kwargs: FakeResponse())

    with pytest.raises(LLMProviderError, match="output token limit"):
        llm_recommendation("Explain the model.", {}, [])


def test_explicit_openai_without_key_reports_configuration_error(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    with pytest.raises(LLMConfigurationError, match="OPENAI_API_KEY"):
        llm_recommendation("Explain the model.", {}, [])


def test_openai_http_error_does_not_expose_provider_response_or_key(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "test-api-key")

    def fail_urlopen(*_args, **_kwargs):
        raise HTTPError(
            "https://api.openai.com/v1/responses",
            429,
            "Too Many Requests",
            {},
            io.BytesIO(b'{"error":"private provider detail"}'),
        )

    monkeypatch.setattr("ml_engine.bedrock_agent.urlopen", fail_urlopen)

    with pytest.raises(LLMProviderError, match="HTTP 429") as error:
        llm_recommendation("Explain the model.", {}, [])

    assert "quota" in str(error.value)
    assert "billing" in str(error.value)
    assert "test-api-key" not in str(error.value)
    assert "private provider detail" not in str(error.value)
