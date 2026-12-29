import assert from "node:assert/strict";
import test from "node:test";
import { ApiError, api } from "../src/api.js";

test("api returns parsed successful JSON", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: true }), { status: 200 });
  try {
    assert.deepEqual(await api("/api/health"), { ok: true });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("api exposes structured server errors without discarding the message", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    error: { code: "NOT_CONFIGURED", message: "Confluence is not configured." },
  }), { status: 503 });
  try {
    await assert.rejects(api("/api/confluence/spaces"), (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 503);
      assert.equal(error.code, "NOT_CONFIGURED");
      assert.equal(error.message, "Confluence is not configured.");
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
