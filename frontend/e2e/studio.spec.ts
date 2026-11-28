import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Full judge flow against the real Django API (proteiniq_e2e database). */

async function openStudio(page: Page) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/studio/);
  await expect(page.getByRole("heading", { level: 1, name: "Product studio" })).toBeVisible({ timeout: 45_000 });
  // Either the idea selector or (empty database) the "New product idea" action.
  await expect(page.getByLabel("Product idea", { exact: true }).or(page.getByText("Create a product idea to start"))).toBeVisible({ timeout: 30_000 });
}

const ideaSelect = (page: Page) => page.getByLabel("Product idea", { exact: true });

test("judge flow: new idea, two concepts, analyze, honest results", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStudio(page);

  // Synthetic warning is visible before any analysis.
  await expect(page.getByTestId("synthetic-banner")).toBeVisible();

  // 1. Create a product idea.
  const ideaName = `E2E soy mince ${Date.now()}`;
  await page.getByRole("button", { name: "New product idea" }).first().click();
  const dialog = page.getByRole("dialog", { name: "New product idea" });
  await dialog.getByLabel("Name").fill(ideaName);
  await dialog.getByLabel("Intended use").fill("Stew and pilau");
  await dialog.getByRole("button", { name: "Create idea" }).click();
  await expect(dialog).toBeHidden();
  await expect(ideaSelect(page)).toHaveValue(/\d+/);
  await expect(ideaSelect(page).locator("option:checked")).toHaveText(ideaName);

  // 2. Two concepts, saved (saving selects them for comparison).
  await page.getByRole("button", { name: "Add first concept" }).click();
  const first = page.locator("section[aria-label^='Concept']").first();
  await first.getByRole("button", { name: "Save concept" }).click();
  await expect(first.getByText("Saved")).toBeVisible();

  await page.getByRole("button", { name: "Add concept" }).click();
  const second = page.locator("section[aria-label^='Concept']").nth(1);
  await second.getByLabel("Pack price").fill("300"); // 250 g at KES 300 = KES 120 per 100 g
  await second.getByRole("button", { name: "Save concept" }).click();
  await expect(second.getByText("Saved")).toBeVisible();

  // Out-of-range price shows the hint (not saved).
  await page.getByRole("button", { name: "Add concept" }).click();
  const third = page.locator("section[aria-label^='Concept']").nth(2);
  await third.getByLabel("Pack price").fill("1200"); // 500 g -> KES 240 per 100 g
  await expect(third.getByText(/outside the tested range/)).toBeVisible();
  await third.getByRole("button", { name: /Delete/ }).click();
  await third.getByRole("button", { name: "Delete", exact: true }).click();

  // 3. Analyze.
  await expect(page.getByText("2 of 3 selected")).toBeVisible();
  const analyze = page.getByRole("button", { name: "Analyze concepts" });
  await expect(analyze).toBeEnabled();
  await analyze.click();

  const results = page.getByTestId("results");
  await expect(results).toBeVisible({ timeout: 30_000 });

  // 4. Honest results: synthetic banner, shares, drivers, evaluation, recommendation, caveats.
  await expect(results.getByTestId("synthetic-banner")).toBeVisible();
  await expect(results.getByText("Synthetic data: these are not real consumer results")).toBeVisible();
  await results.getByRole("button", { name: "View as table" }).first().click();
  const shares = results.getByRole("table", { name: "Estimated choice share: data table" });
  const cells = await shares.locator("tbody td").allTextContents();
  const values = cells.map((t) => Number(t.replace("%", "")));
  expect(values).toHaveLength(3); // two concepts + none
  for (const v of values) expect(Number.isInteger(v)).toBe(true);
  expect(Math.abs(values.reduce((a, b) => a + b, 0) - 100)).toBeLessThanOrEqual(1);
  await expect(shares.getByRole("rowheader", { name: "None of these" })).toBeVisible();

  await expect(results.getByRole("heading", { name: "What drives each estimate" })).toBeVisible();
  await expect(results.getByRole("heading", { name: "Attribute importance" })).toBeVisible();
  await expect(results.getByRole("table", { name: "Held-out evaluation against baselines" })).toBeVisible();
  await expect(results.getByText(/Collect real consumer responses before acting/)).toBeVisible();
  await expect(results.getByText(/It is not a sales forecast/)).toBeVisible();
  await expect(results.getByText(/does not predict purchases or sales/)).toBeVisible();

  // 5. Persistence: a refresh keeps the idea, concepts and selection.
  await page.reload();
  await expect(ideaSelect(page).locator("option:checked")).toHaveText(ideaName, { timeout: 45_000 });
  await expect(page.getByText("2 of 3 selected")).toBeVisible();

  await page.screenshot({ path: "test-results/screenshots/studio-1440.png", fullPage: true });
});

test("studio has no serious axe issues and no overflow at 375 px with results", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openStudio(page);
  if (!(await ideaSelect(page).isVisible())) {
    await page.getByRole("button", { name: "New product idea" }).first().click();
    const d = page.getByRole("dialog", { name: "New product idea" });
    await d.getByLabel("Name").fill(`E2E mobile ${Date.now()}`);
    await d.getByRole("button", { name: "Create idea" }).click();
    await expect(d).toBeHidden();
  }
  // Reuse whatever concepts exist on the selected idea; create two if needed.
  const cards = page.locator("section[aria-label^='Concept']");
  await expect(page.getByText(/of 3 selected/)).toBeVisible({ timeout: 30_000 });
  while ((await cards.count()) < 2) {
    await page.getByRole("button", { name: /Add (first )?concept/ }).first().click();
    const c = cards.last();
    await c.getByRole("button", { name: "Save concept" }).click();
    await expect(c.getByText("Saved")).toBeVisible();
  }
  for (let i = 0; i < 2; i++) {
    const box = cards.nth(i).getByRole("checkbox", { name: "Compare" });
    if (!(await box.isChecked())) await box.check();
  }
  await page.getByRole("button", { name: "Analyze concepts" }).click();
  await expect(page.getByTestId("results")).toBeVisible({ timeout: 30_000 });

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) console.log("OVERFLOW", JSON.stringify(await page.evaluate(() => { const W=document.documentElement.clientWidth; return [...document.querySelectorAll("main *")].filter(e=>e.getBoundingClientRect().right>W+1 && !(e.closest("[role=region]"))).slice(0,6).map(e=>`${e.tagName} ${(e.getAttribute("class")||"").slice(0,70)} | ${(e.textContent||"").slice(0,40)} | w=${Math.round(e.getBoundingClientRect().width)}`); })));
  expect(overflow).toBeLessThanOrEqual(0);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  await page.screenshot({ path: "test-results/screenshots/studio-375.png", fullPage: true });
});
