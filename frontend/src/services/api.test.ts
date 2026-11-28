import { afterEach, describe, expect, it, vi } from "vitest";

import { API_BASE, ApiError, NOT_API_MESSAGE, api } from "./api";

function respond(status: number, body: string, contentType: string) {
  return vi.fn().mockResolvedValue(new Response(status === 204 ? null : body, { status, headers: { "content-type": contentType } }));
}

afterEach(() => vi.unstubAllGlobals());

describe("API client response handling", () => {
  it("rejects an HTML 200 (e.g. the frontend's index.html) instead of treating it as data", async () => {
    vi.stubGlobal("fetch", respond(200, "<!doctype html><div id=root></div>", "text/html"));
    const err = await api.listProducts().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe(NOT_API_MESSAGE);
  });

  it("rejects a 200 labelled JSON whose body isn't valid JSON", async () => {
    vi.stubGlobal("fetch", respond(200, "not json", "application/json"));
    await expect(api.health()).rejects.toThrow(NOT_API_MESSAGE);
  });

  it("rejects OPTIONS metadata that lacks field actions", async () => {
    vi.stubGlobal("fetch", respond(200, "{}", "application/json"));
    await expect(api.conceptMetadata()).rejects.toBeInstanceOf(ApiError);
  });

  it("turns a non-JSON 502/503 (sleeping or failing host) into a clear message", async () => {
    vi.stubGlobal("fetch", respond(502, "<html>Bad Gateway</html>", "text/html"));
    const err = await api.health().catch((e) => e);
    expect(err.status).toBe(502);
    expect(err.message).toMatch(/unavailable or starting up/);
  });

  it("reports network failures as status 0", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const err = await api.health().catch((e) => e);
    expect(err.isNetwork).toBe(true);
  });

  it("keeps DRF field errors from a JSON 400", async () => {
    vi.stubGlobal("fetch", respond(400, JSON.stringify({ errors: { name: ["Product name is required."] } }), "application/json"));
    const err = await api.createProduct({ name: "", main_ingredient: "soy" }).catch((e) => e);
    expect(err.status).toBe(400);
    expect(err.fieldErrors.name).toEqual(["Product name is required."]);
  });

  it("returns parsed JSON for a valid API response and calls the configured base", async () => {
    const f = respond(200, JSON.stringify({ status: "ok", database: "ok", active_model: "m", version: "0.1.0" }), "application/json");
    vi.stubGlobal("fetch", f);
    await expect(api.health()).resolves.toMatchObject({ status: "ok" });
    expect(f.mock.calls[0][0]).toBe(`${API_BASE}/health/`);
    expect(API_BASE).toMatch(/\/api\/v1$/);
  });

  it("accepts 204 No Content (delete)", async () => {
    vi.stubGlobal("fetch", respond(204, "", "text/plain"));
    await expect(api.deleteConcept(1)).resolves.toBeUndefined();
  });

  it("sends insight questions to the analysis agent", async () => {
    const body = {
      provider: "local",
      answer: "The active model is ready.",
      evidence: {
        model: null,
        latest_analysis: null,
        segments: null,
        digital_twin: null,
        respondent_bootstrap: null,
        caveats: [],
      },
      sources: ["active model"],
    };
    const f = respond(200, JSON.stringify(body), "application/json");
    vi.stubGlobal("fetch", f);
    await expect(api.agent("Explain the model")).resolves.toMatchObject(body);
    expect(f.mock.calls[0][0]).toBe(`${API_BASE}/analysis/agent/`);
    expect(f.mock.calls[0][1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ query: "Explain the model" }),
    });
  });

  it("keeps FormData multipart boundaries under the browser's control", async () => {
    const body = {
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
      preview: [],
    };
    const f = respond(200, JSON.stringify(body), "application/json");
    vi.stubGlobal("fetch", f);
    await api.importResearch({
      file: new File(["respondent_code,block"], "survey.csv", { type: "text/csv" }),
      name: "Pilot responses",
      data_type: "real",
      source: "Pilot panel",
    });
    const request = f.mock.calls[0][1] as RequestInit;
    expect(request.body).toBeInstanceOf(FormData);
    expect(request.headers).not.toHaveProperty("Content-Type");
  });
});
