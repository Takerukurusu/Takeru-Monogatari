#!/usr/bin/env node
// Negative cases for /api and /mcp request-body shapes (PR #124 review):
// valid JSON that is not a request object must be rejected before any
// destructuring or store write. Synthetic inputs only; no production
// endpoint, database, or SAVE SLOT 001 is touched.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_request_shape.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isRecord, parseMcpRequest } from "../sites-v23/app/request-shape.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("api: non-object bodies are rejected, objects pass", () => {
  for (const bad of [null, [], [1], "x", 4, true]) assert.equal(isRecord(bad), false, JSON.stringify(bad));
  assert.equal(isRecord({ rev: 0, changes: [] }), true);
  assert.equal(isRecord({}), true);
});

test("mcp: invalid shapes return errorId, valid id types echo", () => {
  // Non-object bodies: id cannot be trusted, always null.
  for (const bad of [null, [], "x", 4, true]) assert.deepEqual(parseMcpRequest(bad), { errorId: null });
  // method missing or not a string: echo a valid id, else null.
  assert.deepEqual(parseMcpRequest({ method: 4, id: 7 }), { errorId: 7 });
  assert.deepEqual(parseMcpRequest({ method: 4, id: "abc" }), { errorId: "abc" });
  assert.deepEqual(parseMcpRequest({ id: 7 }), { errorId: 7 });
  assert.deepEqual(parseMcpRequest({ method: 4 }), { errorId: null });
  assert.deepEqual(parseMcpRequest({ method: 4, id: { nested: 1 } }), { errorId: null });
  assert.deepEqual(parseMcpRequest({ method: 4, id: [1] }), { errorId: null });
  assert.deepEqual(parseMcpRequest({ method: 4, id: true }), { errorId: null });
  // params, when present, must be an object.
  assert.deepEqual(parseMcpRequest({ method: "tools/list", id: 1, params: null }), { errorId: 1 });
  assert.deepEqual(parseMcpRequest({ method: "tools/list", id: 1, params: [] }), { errorId: 1 });
  // Valid requests pass through unchanged in shape.
  assert.deepEqual(parseMcpRequest({ method: "tools/list", id: 1 }), { method: "tools/list", id: 1, params: undefined });
  assert.deepEqual(
    parseMcpRequest({ method: "initialize", id: "a", params: { protocolVersion: "2026-07-28" } }),
    { method: "initialize", id: "a", params: { protocolVersion: "2026-07-28" } },
  );
  assert.deepEqual(parseMcpRequest({ method: "notifications/initialized" }), {
    method: "notifications/initialized",
    id: null,
    params: undefined,
  });
});

test("rejected shapes never reach a write", () => {
  let writes = 0;
  const apiFlow = (body) => {
    if (!isRecord(body)) return 400;
    writes += 1;
    return 200;
  };
  const mcpFlow = (body) => {
    const request = parseMcpRequest(body);
    if ("errorId" in request) return -32600;
    writes += 1;
    return 200;
  };
  for (const bad of [null, [], "x", 4]) assert.equal(apiFlow(bad), 400);
  for (const bad of [null, [], { method: 4, id: 7 }, { method: "tools/call", params: null }]) {
    assert.equal(mcpFlow(bad), -32600);
  }
  assert.equal(writes, 0);
});

test("routes wire the guards before destructuring, with safe headers", () => {
  const api = readFileSync(join(root, "sites-v23/app/api/route.ts"), "utf8");
  const mcp = readFileSync(join(root, "sites-v23/app/mcp/route.ts"), "utf8");
  assert.match(api, /if\(!isRecord\(parsed\)\)return new Response\("invalid",\{status:400/);
  assert.ok(api.indexOf("isRecord(parsed)") < api.indexOf("const {rev,changes"));
  assert.match(mcp, /parseMcpRequest\(parsed\)/);
  assert.match(mcp, /code:-32600,message:"Invalid Request"/);
  assert.match(mcp, /code:-32700,message:"Parse error"/);
  assert.ok(mcp.indexOf("parseMcpRequest(parsed)") < mcp.indexOf("method?.startsWith"));
  for (const src of [api, mcp]) {
    assert.match(src, /"Cache-Control":"private, no-store"/);
    assert.match(src, /"X-Content-Type-Options":"nosniff"/);
  }
});
