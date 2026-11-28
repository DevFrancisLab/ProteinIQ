import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "../../services/api";
import type { AgentInsight } from "../../types/api";
import InsightsPage from "./InsightsPage";

afterEach(() => vi.restoreAllMocks());

describe("AI insights page", () => {
  it("sends a question and displays the model-grounded answer and provenance", async () => {
    const insight: AgentInsight = {
      provider: "local",
      answer: "The choice model estimates the leading concept at 61%.",
      evidence: {
        model: null,
        latest_analysis: {
          analysis_id: 7,
          created_at: "2026-11-28T10:00:00Z",
          concepts: [],
          results: [{ name: "Tomato", choice_probability: 0.61, contributions: [] }],
          none_probability: 0.39,
          recommendations: [],
          caveats: [],
        },
        segments: null,
        digital_twin: null,
        respondent_bootstrap: null,
        caveats: [],
      },
      sources: ["active model clogit-test", "analysis run 7"],
    };
    const request = vi.spyOn(api, "agent").mockResolvedValue(insight);

    render(
      <MemoryRouter>
        <InsightsPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: "Explain the latest comparison" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Generate insight" }));

    await waitFor(() => expect(request).toHaveBeenCalledWith("Explain the latest comparison"));
    expect(await screen.findByText(insight.answer)).toBeInTheDocument();
    expect(screen.getByText("Tomato: 61%")).toBeInTheDocument();
    expect(screen.getByText("analysis run 7")).toBeInTheDocument();
    expect(screen.getByText(/deterministic local explanation/)).toBeInTheDocument();
  });

  it("labels live OpenAI insights with the selected model", async () => {
    const insight: AgentInsight = {
      provider: "openai",
      model_id: "gpt-5-nano",
      answer: "Live provider answer.",
      evidence: {
        model: null,
        latest_analysis: null,
        segments: null,
        digital_twin: null,
        respondent_bootstrap: null,
        caveats: [],
      },
      sources: [],
    };
    vi.spyOn(api, "agent").mockResolvedValue(insight);

    render(
      <MemoryRouter>
        <InsightsPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: "Explain the model" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Generate insight" }));

    expect(await screen.findByText("Live provider answer.")).toBeInTheDocument();
    expect(screen.getByText(/OpenAI · gpt-5-nano/)).toBeInTheDocument();
    expect(screen.queryByText(/No live LLM provider is configured/)).not.toBeInTheDocument();
  });
});
