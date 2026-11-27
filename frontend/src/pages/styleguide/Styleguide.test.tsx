import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { audit, contrastPairs } from "./contrastAudit";
import Styleguide from "./Styleguide";

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/styleguide"]}>
      <Styleguide />
    </MemoryRouter>,
  );
}

describe("/styleguide", () => {
  it("renders every required section", () => {
    renderPage();
    // One role query over the large DOM instead of twelve; role queries are slow in jsdom.
    const h2 = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    for (const name of ["Colour", "Typography", "Buttons", "Inputs", "Badges", "Cards", "Navigation", "Tables", "Charts", "States", "Accessibility", "Responsive"]) {
      expect(h2).toContain(name);
    }
  });

  it("uses ProteinIQ branding and no reference brand", () => {
    renderPage();
    expect(screen.getAllByText("ProteinIQ").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/FreshCart/i);
  });

  it("labels sample chart data as sample", () => {
    renderPage();
    expect(screen.getByText(/Illustrative sample values for the style guide only/)).toBeInTheDocument();
  });

  it("gives every chart a summary and a table toggle", async () => {
    const user = userEvent.setup();
    renderPage();
    const figures = screen.getAllByRole("img", { name: /^Sample/ });
    expect(figures).toHaveLength(4);
    const toggles = screen.getAllByRole("button", { name: "View as table" });
    expect(toggles).toHaveLength(4);
    await user.click(toggles[1]);
    const table = screen.getByRole("table", { name: "Choices by option: data table" });
    expect(within(table).getByRole("rowheader", { name: "Option A" })).toBeInTheDocument();
    expect(within(table).getByText("412")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View as chart", pressed: true })).toBeInTheDocument();
  });

  it("defaults to the approved colours and previews the original on request", async () => {
    const user = userEvent.setup();
    const { unmount } = renderPage();
    expect(screen.getByRole("radio", { name: "Approved (default)" })).toBeChecked();
    expect(document.documentElement.dataset.contrast).toBeUndefined();
    await user.click(screen.getByRole("radio", { name: "Original specification" }));
    expect(document.documentElement.dataset.contrast).toBe("spec");
    await user.click(screen.getByRole("radio", { name: "Approved (default)" }));
    expect(document.documentElement.dataset.contrast).toBeUndefined();
    // Leaving the page never leaves the original preview applied.
    await user.click(screen.getByRole("radio", { name: "Original specification" }));
    unmount();
    expect(document.documentElement.dataset.contrast).toBeUndefined();
  });

  it("lists the semantic roles with original and adopted values", () => {
    renderPage();
    const table = screen.getByRole("table", { name: "Semantic colour roles with original and adopted values" });
    expect(within(table).getAllByRole("row")).toHaveLength(9); // header + 8 roles
    expect(within(table).getByText("--color-primary")).toBeInTheDocument();
    expect(within(table).getAllByText("#00844B").length).toBeGreaterThan(0);
  });

  it("keeps the toggle's accessible name when it is icon-only", () => {
    renderPage();
    for (const b of screen.getAllByRole("button", { name: "View as table" })) expect(b).toHaveAttribute("title", "View as table");
  });

  it("shows field errors as text linked to the input", () => {
    renderPage();
    const input = screen.getByRole("textbox", { name: "Target consumer" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a target consumer.");
  });

  it("opens and closes the overflow menu from the keyboard", async () => {
    const user = userEvent.setup();
    renderPage();
    const trigger = screen.getByRole("button", { name: "More options for Soy mince classic" });
    await user.click(trigger);
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Rename" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(within(menu).getByRole("menuitem", { name: "Duplicate" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("toggle is a switch with state", async () => {
    const user = userEvent.setup();
    renderPage();
    const sw = screen.getByRole("switch", { name: "Show assumption flags" });
    expect(sw).toHaveAttribute("aria-checked", "true");
    await user.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "false");
  });
});

describe("contrast audit", () => {
  it("renders each changed pair's adopted swatch and change note", () => {
    renderPage();
    const table = screen.getByRole("table", { name: /WCAG 2.1 AA contrast/ });
    for (const p of contrastPairs.filter((c) => c.adopted)) {
      const row = within(table).getByRole("rowheader", { name: p.use }).closest("tr")!;
      expect(within(row).getByText(p.adopted!.note)).toBeInTheDocument();
      expect(row.querySelectorAll("[data-contrast-sample] > span")).toHaveLength(2);
    }
  });

  it("every adopted pair passes AA", () => {
    for (const p of contrastPairs) expect(audit(p).adoptedPasses, p.use).toBe(true);
  });

  it("records the nine original pairs that failed, and only those were changed", () => {
    const failing = contrastPairs.filter((p) => !audit(p).originalPasses);
    expect(failing).toHaveLength(9);
    expect(contrastPairs.filter((p) => audit(p).changed)).toEqual(failing);
  });
});
