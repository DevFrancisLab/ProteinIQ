import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The style guide chunk is lazy-loaded and renders 4 Recharts charts plus every component.
 * On the dev machine (2 cores, 2 GB RAM, load average ~7 from the IDE, swapping) the first render took
 * 3.7–10 s in isolation and longer during the full suite, so allow 45 s. This is an environment limit, not a target.
 */
async function openStyleguide(page: Page) {
  await page.goto("/styleguide");
  await expect(page.getByRole("heading", { level: 1, name: "Style guide" })).toBeVisible({ timeout: 45_000 });
  await page.evaluate(() => document.fonts.ready);
}

const widths = [1440, 1280, 1024, 768, 375] as const;
const expectedNav: Record<number, "full" | "rail" | "drawer"> = { 1440: "full", 1280: "full", 1024: "rail", 768: "rail", 375: "drawer" };

for (const width of widths) {
  test(`styleguide at ${width}px: layout, titles, search, no horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openStyleguide(page);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(0);

    const mode = expectedNav[width];
    const sidebar = page.getByRole("complementary", { name: "Sidebar" });
    if (mode === "drawer") {
      await expect(sidebar).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Open navigation" })).toBeVisible();
    } else {
      await expect(sidebar).toBeVisible();
      const box = await sidebar.locator(":scope > div").boundingBox();
      expect(box?.width).toBe(mode === "full" ? 240 : 72);
    }

    // Fix 1: chart-card titles never wrap (actions move or shrink instead).
    const titles = await page.locator("#charts section h3").evaluateAll((els) =>
      els.map((el) => {
        const lh = parseFloat(getComputedStyle(el).lineHeight);
        return { text: el.textContent, lines: Math.round(el.getBoundingClientRect().height / lh) };
      }),
    );
    expect(titles.length).toBeGreaterThanOrEqual(8);
    for (const t of titles) expect(t.lines, `"${t.text}" lines at ${width}px`).toBe(1);

    // Fix 2: the search placeholder fits inside the field.
    const search = await page.locator("#global-search").evaluate((el) => {
      const input = el as HTMLInputElement;
      const cs = getComputedStyle(input);
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const available = input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return { placeholder: input.placeholder, text: ctx.measureText(input.placeholder).width, available };
    });
    expect(search.text, `placeholder "${search.placeholder}" at ${width}px`).toBeLessThanOrEqual(search.available);
    expect(search.placeholder).toBe(width >= 640 ? "Search products, segments, reports…" : "Search products…");

    await page.screenshot({ path: `test-results/screenshots/styleguide-${width}.png`, fullPage: true });
  });
}

test("font is Plus Jakarta Sans and the weights in use load", async ({ page }) => {
  await openStyleguide(page);
  expect(await page.locator("h1").evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"Plus Jakarta Sans"/);
  // Check the Latin subset of each weight (other subsets load only if their characters appear).
  const status = await page.evaluate(async () => {
    await Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 16px "Plus Jakarta Sans"`, "Aa")));
    return [...document.fonts]
      .filter((f) => f.family.includes("Plus Jakarta Sans") && f.unicodeRange.startsWith("U+0-FF"))
      .map((f) => `${f.weight}:${f.status}`)
      .sort();
  });
  expect(status).toEqual(["400:loaded", "500:loaded", "600:loaded", "700:loaded"]);
});

test("default colours are the adopted AA values", async ({ page }) => {
  await openStyleguide(page);
  const btn = page.getByRole("button", { name: "Analyze concepts" });
  expect(await btn.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(0, 132, 75)");
  const activeNav = page.locator("#navigation li span").nth(2);
  expect(await activeNav.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(0, 132, 75)");
  const caption = page.getByText("Updated 2 minutes ago");
  expect(await caption.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(107, 110, 115)");
  // Palette tokens are unchanged: the logo tile still uses brand-600.
  const logo = page.getByRole("link", { name: "ProteinIQ home" }).locator("span").first();
  expect(await logo.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(14, 167, 102)");
});

test("mobile drawer opens, traps focus and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openStyleguide(page);
  const open = page.getByRole("button", { name: "Open navigation" });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Navigation" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Product studio" })).toBeVisible();
  // Focus stays inside the drawer when tabbing past the last item.
  for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});

test("keyboard: skip link, then visible focus on links, buttons and inputs", async ({ page }) => {
  await openStyleguide(page);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();

  // Adopted ring: 1 px #0B8A54 inner edge + 3 px #B9E4D1 (4 px spread). Chrome lists colour first.
  const innerEdge = /rgb\(11, 138, 84\) 0px 0px 0px 1px/;
  const outerRing = /rgb\(185, 228, 209\) 0px 0px 0px 4px/;
  const targets = [
    page.getByRole("button", { name: "Analyze concepts" }),
    page.getByRole("link", { name: "Workspace" }).first(),
    page.getByRole("textbox", { name: "Concept name" }),
  ];
  for (const t of targets) {
    await t.focus();
    // Re-enter with the keyboard so :focus-visible applies to every element type.
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(t).toBeFocused();
    const shadow = await t.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).toMatch(innerEdge);
    expect(shadow).toMatch(outerRing);
  }
});

test("tables that scroll sideways at 375px are keyboard-reachable regions", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await openStyleguide(page);
  const regions = page.getByRole("region", { name: /scrolls horizontally/ });
  expect(await regions.count()).toBeGreaterThan(0);
  const first = regions.first();
  await first.focus();
  await expect(first).toBeFocused();
  const before = await first.evaluate((el) => el.scrollLeft);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => first.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
});

test("tables that fit are not extra tab stops at 1440px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStyleguide(page);
  await expect(page.getByRole("table", { name: "Sample research datasets" })).toBeVisible();
  await expect(page.getByRole("region", { name: /Sample research datasets \(scrolls horizontally\)/ })).toHaveCount(0);
});

test("reduced motion shortens transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStyleguide(page);
  const durations = await page
    .locator("button, a")
    .evaluateAll((els) => els.slice(0, 40).map((el) => parseFloat(getComputedStyle(el).transitionDuration)));
  expect(Math.max(...durations)).toBeLessThan(0.01);
  const animated = await page.locator(".animate-spin, .animate-pulse").evaluateAll((els) =>
    els.map((el) => parseFloat(getComputedStyle(el).animationDuration)),
  );
  for (const d of animated) expect(d).toBeLessThan(0.01);
});

test("axe: default (adopted colours) has no serious or critical issues", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStyleguide(page);
  // The contrast table's "Aa" swatches deliberately render the original pairs, including failing ones.
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("[data-contrast-sample]").analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const summary = serious.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
  console.log("[axe default]", summary.length ? summary.join(" | ") : "no serious/critical violations");
  expect(summary).toEqual([]);
});

for (const width of [375, 1024] as const) {
  test(`axe: default at ${width}px has no serious or critical issues`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openStyleguide(page);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("[data-contrast-sample]").analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

test("axe: original-specification preview (informational, expected to fail contrast)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStyleguide(page);
  await page.getByRole("radio", { name: "Original specification" }).check({ force: true });
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("[data-contrast-sample]").analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  console.log("[axe original]", serious.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`).join(" | ") || "none");
  // Only contrast may fail here; any other rule failing is a real bug.
  expect(serious.map((v) => v.id).filter((id) => id !== "color-contrast")).toEqual([]);
});
