---
inclusion: fileMatch
fileMatchPattern: ["frontend/**"]
---
# ProteinIQ house style

Extracted from the reference dashboard in `docs/design/house-style-reference.jpg`. Use its **visual language only**. Do not copy its brand name, logo, copy or data. The product is **ProteinIQ**.

**Mood:** calm, airy, light, fresh green. Floating white cards on a pale blue-grey canvas, generous whitespace, soft rounded shapes, one green accent family, thin dashed grid lines. Clean enough for an investor demo.

## 1. Colour tokens (hex sampled from the reference)

| Token | Hex | Use |
|---|---|---|
| `--brand-600` | `#0EA766` | Primary: buttons, active nav text and icon, logo tile, main chart series, donut main segment |
| `--brand-700` | `#0B8A54` | Button hover/pressed, chart line stroke, tooltip pill |
| `--brand-800` | `#00844B` | Darkest chart line, text on light-green chips |
| `--brand-400` | `#72C8A5` | Secondary series, striped bars, donut 2nd segment |
| `--brand-300` | `#9FDBC2` | Area-fill top, hover tints |
| `--brand-200` | `#B9E4D1` | Donut 3rd segment, borders on green surfaces |
| `--brand-100` | `#E5F6F0` | Trend chips, icon chips, area-fill bottom |
| `--brand-50` | `#F0FFFA` | Active sidebar item background |
| `--canvas` | `#F2F6FF` | App background behind cards |
| `--surface` | `#FFFFFF` | Cards, sidebar, top bar, search |
| `--frame` | `#D1D5DE` | Outer page / marketing background only |
| `--ink-900` | `#111315` | Headings, KPI numbers |
| `--ink-700` | `#404348` | Subtitles, body |
| `--ink-600` | `#565656` | Sidebar items (inactive) |
| `--ink-400` | `#878A8F` | Captions, axis labels, section labels ("Main", "Other") |
| `--line` | `#E6E9F0` | Card borders (if any), dividers |
| `--grid` | `#DDE3EA` | Dashed chart grid lines |
| `--accent-red-bg` / `--accent-red` | `#FEEFF2` / `#AA1809` | Rating-style icon chip; risk, "Poor fit" |
| `--accent-purple-bg` / `--accent-purple` | `#F6E9F0` / `#A23B8C` | Icon chip for a 4th KPI |
| `--accent-teal-bg` / `--accent-teal` | `#E7F3F1` / `#2F7F86` | Icon chip for people/segment KPIs |
| `--warning` | `#D97706` | "Weak fit", assumption flags |

The hex values above are the original palette and are unchanged. Text and interactive states use the semantic role tokens in §7 ("Accessibility adjustments"), which replace nine pairs that failed WCAG AA.

Rules: green is the **only** brand hue. The red, purple and teal accents appear only as small icon chips or status labels. Never use colour alone for meaning: pair it with a word or an icon (✓ "Strong fit", ↑ 6.2%). Body text must reach 4.5:1 contrast on `--surface`. Don't put green text smaller than 14 px on a light-green background.

Segment colours for charts, all from the green family plus one neutral so they stay on-brand: Budget `#0EA766`, Health `#0B8A54`, Sustainability `#72C8A5`, Convenience `#B9E4D1` (with `#0B8A54` labels), Meat Replacer `#878A8F`. Charts must always show labels or a legend.

## 2. Typography
- Family: a geometric humanist sans. Use **Plus Jakarta Sans** (Google Fonts, weights 400/500/600/700), falling back to `Inter, system-ui, sans-serif`. Note: the reference font was matched by eye, so swap it if you identify the exact face.
- Scale (px / weight / line-height):
  - Page title 22/600/1.3 (e.g. "Customer Insights")
  - Page subtitle 13/400 `--ink-700`
  - Card title 18/500 `--ink-900`
  - KPI value 28/700 `--ink-900`, tabular numbers
  - Body 14/400
  - Caption / axis 12/400 `--ink-400`
  - Chip 11/600
- Sentence case everywhere ("Purchase frequency", not "purchase Frequency" or Title Case).

## 3. Shape, spacing, depth
- Spacing on a 4-px grid. Gaps between cards are 24 px; card padding is 20–24 px.
- Radii: cards 16 px, the sidebar container 24 px, inputs and search 999 px (pill), buttons 10 px, chips 999 px, bars 4 px top corners.
- Depth: cards have **no heavy shadow**: white on the `--canvas` contrast does the work. Use an optional shadow of `0 1px 2px rgba(17,19,21,.04)`. Overlays and menus use `0 8px 24px rgba(17,19,21,.08)`.
- Icons: **lucide-react**, 18 px, 1.75 stroke, `--ink-600`. In KPI cards, icons sit in a 32-px round chip with a pastel background.

## 4. Layout shell
- **Sidebar** (240 px wide): a white floating card with 16 px inset from the viewport and 24 px radius.
  - Logo tile: a 32-px rounded square in `--brand-600` with a white glyph, beside the "ProteinIQ" wordmark at 18/600.
  - Group labels "Main" / "Other" at 12 px `--ink-400`.
  - Nav item: 40 px tall, 12 px radius, icon + label. Active state: `--brand-50` background with `--brand-600` text and icon.
  - Bottom: a "Need help?" card with a soft green gradient (`#ACF9D9` → `#E5F6F0`) and a full-width primary button.
- **Top bar** (inside the canvas, not a coloured band): page title and subtitle on the left; on the right a pill search field (white, 44 px tall, search icon, placeholder "Search products, segments, reports…"), a 40-px round bell button, then the avatar with name and email.
- **Content:** a 12-column grid.
  - Row 1: four KPI cards.
  - Row 2: a wide chart card (8 columns) next to a narrow chart card (4 columns).
  - Row 3: a 5-column card next to a 7-column card.
- Responsive: the sidebar collapses to an icon rail below 1280 px and to a drawer below 768 px. No horizontal page scroll at 375 px.

## 5. Components (match the reference)
- **KPI card:**
  - Label (14/500) at top-left; a pastel round icon chip at top-right.
  - Value (28/700) with a trend chip: `--brand-100` background, `--brand-800` text, "↑ 15%". Down trends use the red pair.
  - Caption below ("vs last scenario", 12 `--ink-400`).
  - Bottom-right: a 28-px round ghost arrow button linking to the detail page.
- **Area/line chart:**
  - Two series: the primary is a solid `--brand-700` line, 2 px, smooth or step as the data suits, with a gradient area fill (`--brand-300` at 60% opacity fading to 0); the secondary is a thinner `--brand-400` line.
  - Dashed horizontal grid; muted axis labels; no vertical grid.
  - Hover shows a vertical guide line, a dot, and a green pill tooltip with white text.
  - A period dropdown ("Monthly ▾") sits as a small pill at the top-right of the card.
- **Column chart ("purchase frequency" style):**
  - Wide bars with a solid 4-px `--brand-600` top cap and a vertical gradient body fading to near-white.
  - The category label sits above each bar (16/500); the value sits below (14 `--ink-700`).
  - No y-axis.
- **Donut:** segmented with 4-px white gaps, a rounded stroke style, and the total shown in the centre (label 12 `--ink-700`, value 28/600). Callout labels connect to segments with thin leader lines.
- **Horizontal preference bars:** rounded 8-px bars filled with `--brand-400` and a 45° white diagonal hatch (repeating-linear-gradient). The percentage sits right after the bar (18/500); the category label is right-aligned at the card's edge.
- **Card header:** title on the left; a 32-px round "⋯" overflow button on the right, `--canvas` background.
- **Buttons:**
  - Primary: `--brand-600` background, white text, 10 px radius, 40 px tall. (Implemented with `--color-primary`, see §7.)
  - Secondary: white background, `--line` border.
  - Ghost: icon only, round.
  - Every button has a visible focus ring (`0 0 0 3px #B9E4D1`). (Implemented with a 1 px `#0B8A54` inner edge, see §7.)
- **Inputs:** sliders, selects and toggles get green accents; labels always visible above the field.
- **Empty and loading states:** skeleton blocks in `--canvas`. An empty state shows one line of guidance plus a primary action.

## 6. Mapping to ProteinIQ screens

| Reference element | ProteinIQ use |
|---|---|
| 4 KPI cards | Purchase intent · Expected adoption · Monthly revenue · Unit margin |
| "Customer growth trends" area chart | 12-month Bass adoption forecast, baseline vs scenario |
| "Purchase frequency" columns | Purchase intent by digital-twin segment |
| "Age distribution" donut | Segment shares of the market (total respondents in centre) |
| "Category preferences" hatched bars | Flavour preference / SHAP driver importance |
| Help card in sidebar | "Data notice: synthetic panel. Learn more" plus a link to Data & Assumptions |

## 7. Accessibility and quality bar
- Meet WCAG 2.1 AA. Every chart also has a "View as table" toggle and an `aria-label` summary.
- Make the full product keyboard-navigable, with visible focus states. Respect `prefers-reduced-motion`.
- Animations last 150–250 ms, ease-out, and only animate opacity and transform.

### Accessibility adjustments (approved)

Nine colour pairs in the original specification fell below the WCAG 2.1 AA contrast this section requires: 4.5:1 for normal text, and 3:1 for large text and non-text indicators such as focus rings. The approved fix keeps the palette in §1 unchanged and adds **semantic role tokens**. Components use these roles for text and interactive states. Charts, icons, fills and borders keep using the palette tokens directly, so the visual language does not change.

| Role token | Used for | Original | Adopted | Contrast (original → adopted) |
|---|---|---|---|---|
| `--color-primary` | Primary button background, white text | `#0EA766` (brand-600) | `#00844B` (brand-800) | 3.12 → 4.77 |
| `--color-primary-hover` | Primary button hover and pressed | `#0B8A54` (brand-700) | `#006B3D` | 4.40 → 6.62 |
| `--color-nav-active` | Active navigation label on brand-50 (the icon stays brand-600) | `#0EA766` | `#00844B` | 3.03 → 4.63 |
| `--color-chip-ink` | Trend-chip and success-label text on brand-100 | `#00844B` | `#007A45` | 4.26 → 4.85 |
| `--color-muted` | Captions, axis labels, hints, group labels | `#878A8F` (ink-400) | `#6B6E73` | 3.46 → 5.12 on white, 3.20 → 4.73 on canvas |
| `--color-warning-ink` | Warning text (the `#D97706` warning colour stays for icons) | `#D97706` | `#B45309` | 3.19 → 5.02 |
| `--color-teal-ink` | Teal label text on teal-bg | `#2F7F86` | `#276E74` | 4.11 → 5.18 |
| `--color-tooltip` | Chart tooltip pill, white text | `#0B8A54` | `#00844B` | 4.40 → 4.77 |

Focus ring: originally `0 0 0 3px #B9E4D1` (1.39:1 against white). Adopted: `0 0 0 1px #0B8A54, 0 0 0 4px #B9E4D1`. This adds a 1 px brand-700 inner edge (4.40:1) and keeps the soft 3 px green ring outside it.

Rules:
- Use the role tokens for text and interactive states. Use palette tokens for fills, chart series, icons and borders.
- `--ink-400` remains a palette token for non-text uses. Do not use it for text.
- The `/styleguide` route keeps an "Original specification" preview and the full contrast audit for comparison. Product pages must never use the original values for text.
