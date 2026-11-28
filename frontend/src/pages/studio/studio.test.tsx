import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

import { render, screen } from "@testing-library/react";

import { ApiError, errorMessage } from "../../services/api";
import { pricePer100g, priceInTestedRange, pct } from "../../lib/format";
import type { DataSource, SupportedLevels } from "../../types/api";
import { SyntheticBanner } from "./SyntheticBanner";

const levels = { price_per_100g_kes: { min: 90, max: 150, tested_levels: [90, 120, 150] } } as SupportedLevels;

describe("format helpers", () => {
  it("matches the backend price-per-100 g rule and tested range", () => {
    expect(pricePer100g(600, 500)).toBe(120); // backend: ProductConcept.price_per_100g_kes
    expect(priceInTestedRange(pricePer100g(225, 250), levels)).toBe(true); // 90
    expect(priceInTestedRange(pricePer100g(450, 250), levels)).toBe(false); // 180
  });
  it("rounds shares to whole percentages", () => {
    expect(pct(0.4847)).toBe("48%");
    expect(pct(0.125)).toBe("13%");
  });
});

describe("API errors", () => {
  it("uses DRF detail or the first field error", () => {
    expect(errorMessage(409, { detail: "No trained model." })).toBe("No trained model.");
    expect(errorMessage(400, { errors: { concepts: { "1": { price_kes: ["Out of range."] } } } })).toBe("Out of range.");
    expect(new ApiError(0, "x").isNetwork).toBe(true);
  });
});

describe("SyntheticBanner", () => {
  const src: DataSource = { data_type: "synthetic", dataset_id: 1, dataset_name: "SYNTHETIC soy mince v1", n_respondents: 120 };
  it("shows a prominent warning for synthetic data", () => {
    render(<SyntheticBanner source={src} />);
    expect(screen.getByRole("note", { name: "Synthetic data warning" })).toHaveTextContent("not real consumer results");
  });
  it("is absent for real data", () => {
    const { container } = render(<SyntheticBanner source={{ ...src, data_type: "real" }} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("copy (DH-3)", () => {
  it("never claims purchases, sales forecasts or market share", () => {
    const dir = resolve(__dirname);
    const files = readdirSync(dir).filter((f) => f.endsWith(".tsx") && !f.endsWith(".test.tsx"));
    for (const f of files) {
      const text = readFileSync(join(dir, f), "utf8").toLowerCase();
      for (const banned of ["will buy", "market share", "sales forecast:"]) expect(text, `${f}: "${banned}"`).not.toContain(banned);
    }
  });
});
