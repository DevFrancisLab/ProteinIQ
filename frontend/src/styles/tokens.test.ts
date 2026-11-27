import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { contrastRatio, passesAA } from "../lib/contrast";
import { colourTokens, focusRing, semanticTokens } from "./tokens";

const css = readFileSync(resolve(__dirname, "index.css"), "utf8");
const spec = readFileSync(resolve(__dirname, "../../../docs/design/design-system.md"), "utf8");

const section = (start: string, end: string) => spec.slice(spec.indexOf(start), end ? spec.indexOf(end) : undefined);
const paletteSection = section("## 1.", "## 2.");
const adjustmentSection = section("### Accessibility adjustments", "");

/** Theme block (defaults) and the original-spec preview block of index.css. */
const themeBlock = css.slice(css.indexOf("@theme {"), css.indexOf("\n}\n", css.indexOf("@theme {")));
const specBlock = css.slice(css.indexOf('[data-contrast="spec"] {'), css.indexOf("}", css.indexOf('[data-contrast="spec"] {')));

function tableRows(text: string): string[][] {
  return text
    .split("\n")
    .map((l) => l.split("|").map((c) => c.trim()))
    .filter((cells) => cells.length >= 4 && cells[1].startsWith("`--"));
}

describe("palette tokens (design-system §1)", () => {
  // Parse "| `--a` / `--b` | `#111` / `#222` | use |" rows into token → hex.
  const specHex = new Map<string, string>();
  for (const cells of tableRows(paletteSection)) {
    const names = [...cells[1].matchAll(/`--([a-z0-9-]+)`/g)].map((m) => m[1]);
    const hexes = [...cells[2].matchAll(/`(#[0-9A-Fa-f]{6})`/g)].map((m) => m[1]);
    names.forEach((n, i) => hexes[i] && specHex.set(n, hexes[i].toUpperCase()));
  }

  it.each(colourTokens.map((t) => [t.token, t.hex]))("%s is unchanged in the CSS theme (%s)", (token, hex) => {
    expect(themeBlock).toMatch(new RegExp(`--color-${token}:\\s*${hex};`, "i"));
  });

  it.each(colourTokens.map((t) => [t.token, t.hex]))("%s matches docs/design/design-system.md (%s)", (token, hex) => {
    expect(specHex.get(token)).toBe(hex.toUpperCase());
  });

  it("covers every palette token in §1", () => {
    expect([...specHex.keys()].sort()).toEqual(colourTokens.map((t) => t.token).sort());
  });
});

describe("semantic role tokens (design-system §7, accessibility adjustments)", () => {
  const docRows = new Map(
    tableRows(adjustmentSection).map((cells) => {
      const name = cells[1].match(/`--color-([a-z0-9-]+)`/)?.[1] ?? "";
      const [original, adopted] = [cells[3], cells[4]].map((c) => c.match(/#[0-9A-Fa-f]{6}/)?.[0].toUpperCase());
      return [name, { original, adopted }];
    }),
  );

  it.each(semanticTokens.map((t) => [t.token, t.adopted]))("--color-%s defaults to the adopted value %s", (token, hex) => {
    expect(themeBlock).toMatch(new RegExp(`--color-${token}:\\s*${hex};`, "i"));
  });

  it.each(semanticTokens.map((t) => [t.token, t.original]))("--color-%s original %s is kept for the preview only", (token, hex) => {
    expect(specBlock).toMatch(new RegExp(`--color-${token}:\\s*${hex};`, "i"));
  });

  it.each(semanticTokens.map((t) => [t.token]))("--color-%s is documented with matching values", (token) => {
    const t = semanticTokens.find((s) => s.token === token)!;
    expect(docRows.get(token)).toEqual({ original: t.original.toUpperCase(), adopted: t.adopted.toUpperCase() });
  });

  it("documents exactly the roles the code defines", () => {
    expect([...docRows.keys()].sort()).toEqual(semanticTokens.map((t) => t.token).sort());
  });

  it.each(semanticTokens.map((t) => [t.token]))("adopted --color-%s passes AA (4.5:1)", (token) => {
    const t = semanticTokens.find((s) => s.token === token)!;
    // Background roles carry white text; text roles sit on `on`.
    const isBackground = ["primary", "primary-hover", "tooltip"].includes(t.token);
    const ratio = isBackground ? contrastRatio("#FFFFFF", t.adopted) : contrastRatio(t.adopted, t.on);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("focus ring: adopted is the default, original kept for the preview, both documented", () => {
    expect(themeBlock).toContain(`--shadow-focus: ${focusRing.adopted};`);
    expect(specBlock).toContain(`--shadow-focus: ${focusRing.original};`);
    expect(adjustmentSection).toContain(focusRing.adopted);
    expect(adjustmentSection).toContain(focusRing.original);
    expect(contrastRatio("#0B8A54", "#FFFFFF")).toBeGreaterThanOrEqual(3);
  });

  it("design system still has exactly seven numbered sections", () => {
    expect([...spec.matchAll(/^## (\d+)\./gm)].map((m) => m[1])).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  });
});

describe("contrast", () => {
  it("computes known WCAG ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
  });

  it("applies AA thresholds", () => {
    expect(passesAA(4.5)).toBe(true);
    expect(passesAA(4.49)).toBe(false);
    expect(passesAA(3, true)).toBe(true);
  });
});
