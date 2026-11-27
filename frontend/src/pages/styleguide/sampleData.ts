/**
 * Illustrative values for the style guide ONLY.
 * They are not consumer data, survey results or model output, and must never be imported by product pages.
 */

export const SAMPLE_NOTICE =
  "Illustrative sample values for the style guide only. Not consumer data, survey results or model output.";

export const sampleResponsesByWeek = [
  { label: "Wk 1", primary: 12, secondary: 15 },
  { label: "Wk 2", primary: 26, secondary: 30 },
  { label: "Wk 3", primary: 31, secondary: 45 },
  { label: "Wk 4", primary: 52, secondary: 60 },
  { label: "Wk 5", primary: 64, secondary: 75 },
  { label: "Wk 6", primary: 70, secondary: 90 },
  { label: "Wk 7", primary: 95, secondary: 105 },
  { label: "Wk 8", primary: 118, secondary: 120 },
];

export const sampleChoicesByOption = [
  { label: "Option A", value: 412 },
  { label: "Option B", value: 396 },
  { label: "None", value: 152 },
];

export const sampleAgeBands = [
  { label: "18–24", value: 22 },
  { label: "25–34", value: 41 },
  { label: "35–44", value: 29 },
  { label: "45–54", value: 17 },
  { label: "55+", value: 11 },
];

export const sampleMealUse = [
  { label: "Beef-style stew", value: 38 },
  { label: "Sukuma wiki mix", value: 27 },
  { label: "Pilau", value: 21 },
  { label: "Chapati wraps", value: 14 },
];

export const sampleTableRows = [
  { dataset: "Pilot wave 1", kind: "real" as const, respondents: 34, tasks: 272, status: "Valid" },
  { dataset: "SYNTHETIC soy mince v1", kind: "synthetic" as const, respondents: 120, tasks: 960, status: "Valid" },
  { dataset: "Retail price scan", kind: "assumption" as const, respondents: 0, tasks: 0, status: "Planning input" },
];
