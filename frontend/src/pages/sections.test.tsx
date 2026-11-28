import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "../services/api";
import type {
  DashboardSummary,
  Paginated,
  ProductIdea,
  ResearchImportResult,
  ResearchSummary,
} from "../types/api";
import WorkspacePage from "./workspace/WorkspacePage";
import ProductIdeasPage from "./ideas/ProductIdeasPage";
import ConsumerResearchPage from "./research/ConsumerResearchPage";

afterEach(() => vi.restoreAllMocks());

const page = <T,>(results: T[]): Paginated<T> => ({ count: results.length, next: null, previous: null, results });

const idea: ProductIdea = {
  id: 8,
  name: "Soya mince",
  category: "meat_alternative",
  main_ingredient: "Soy protein",
  intended_use: "Stew",
  target_consumer: "Households",
  status: "idea",
  image_url: "",
  concept_count: 0,
  created_at: "2026-11-28T07:00:00Z",
  updated_at: "2026-11-28T07:00:00Z",
};

const researchSummary: ResearchSummary = {
  datasets: [],
  respondents_by_type: { real: 0, synthetic: 0, published: 0 },
  coverage: { respondents_all_datasets: 0, tasks_all_datasets: 0 },
  training_readiness: { ready: false, checks: [{ name: "dataset_available", passed: false, message: "Import a dataset." }] },
  active_model: null,
};

function renderPage(element: ReactNode) {
  return render(<MemoryRouter>{element}</MemoryRouter>);
}

describe("workspace, product ideas, and consumer research", () => {
  it("shows workspace metrics and the latest analysis", async () => {
    vi.spyOn(api, "dashboard").mockResolvedValue({
      datasets: 1,
      respondents: 120,
      choice_tasks: 960,
      analysis_runs: 1,
      active_model: "clogit-test",
      synthetic_runs: 1,
      real_runs: 0,
    } satisfies DashboardSummary);
    vi.spyOn(api, "researchSummary").mockResolvedValue(researchSummary);
    vi.spyOn(api, "listProducts").mockResolvedValue(page([idea]));
    vi.spyOn(api, "history").mockResolvedValue(page([{
      analysis_id: 3,
      created_at: "2026-11-28T07:00:00Z",
      product_idea: null,
      model_version: "clogit-test",
      data_type: "synthetic",
      concept_names: ["Soya A", "Soya B"],
      top_concept: "Soya A",
      top_probability: 0.6,
    }]));

    renderPage(<WorkspacePage />);

    expect(await screen.findByText("Soya A · 60% estimated choice")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Manage product ideas/ })).toHaveAttribute("href", "/ideas");
  });

  it("creates product ideas and links them to the matching studio idea", async () => {
    vi.spyOn(api, "listProducts").mockResolvedValue(page([idea]));
    vi.spyOn(api, "createProduct").mockResolvedValue(idea);
    renderPage(<ProductIdeasPage />);

    await screen.findByText("Soya mince");
    fireEvent.change(screen.getByLabelText("Product idea name"), { target: { value: "New mince" } });
    fireEvent.change(screen.getByLabelText("Main ingredient"), { target: { value: "Pea protein" } });
    fireEvent.click(screen.getByRole("button", { name: "Create product idea" }));

    await waitFor(() => expect(api.createProduct).toHaveBeenCalledWith({
      name: "New mince",
      main_ingredient: "Pea protein",
      intended_use: "",
      target_consumer: "",
      category: "meat_alternative",
    }));
    expect(screen.getByRole("link", { name: /Open in studio/ })).toHaveAttribute("href", "/studio?idea=8");
  });

  it("previews a survey CSV before committing it", async () => {
    const preview: ResearchImportResult = {
      committed: false,
      dataset_id: null,
      rows_read: 1,
      valid: 1,
      rejected: 0,
      data_type: "real",
      errors: [],
      warnings: [],
      dropped_columns: [],
      ignored_columns: [],
      coverage: { respondents: 1, tasks: 8 },
      preview: [{ row: 2, status: "valid", values: { respondent_code: "R1" }, messages: [] }],
    };
    const committed = { ...preview, committed: true, dataset_id: 12 };
    vi.spyOn(api, "researchSummary").mockResolvedValue(researchSummary);
    const importDataset = vi.spyOn(api, "importResearch")
      .mockResolvedValueOnce(preview)
      .mockResolvedValueOnce(committed);
    renderPage(<ConsumerResearchPage />);

    fireEvent.change(screen.getByLabelText("Dataset name"), { target: { value: "Pilot survey" } });
    fireEvent.change(screen.getByLabelText("Source"), { target: { value: "Nairobi panel" } });
    fireEvent.change(screen.getByLabelText("Survey CSV"), {
      target: { files: [new File(["csv"], "pilot.csv", { type: "text/csv" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Preview CSV" }));

    await screen.findByText("Previewing the first 1 response rows.");
    expect(importDataset).toHaveBeenNthCalledWith(1, expect.objectContaining({
      name: "Pilot survey",
      source: "Nairobi panel",
      commit: false,
    }));
    fireEvent.click(screen.getByRole("button", { name: "Import validated responses" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Imported 1 respondents as dataset 12.");
    expect(importDataset).toHaveBeenNthCalledWith(2, expect.objectContaining({
      name: "Pilot survey",
      source: "Nairobi panel",
      commit: true,
    }));
  });
});
