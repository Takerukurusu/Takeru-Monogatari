// Synthetic request-boundary tests. No live account, server, storage or real records.
// Stubs store/auth/data so any write attempt is counted, never performed.
import test from "node:test"
import assert from "node:assert/strict"
import { registerHooks } from "node:module"

globalThis.__writes = 0
const stub = (code) => ({ url: "data:text/javascript," + encodeURIComponent(code), shortCircuit: true })
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith("/store")) return stub(`
      export const read=async()=>[]
      export const write=async()=>{globalThis.__writes++;return {ok:true}}
      export const checkpoint=async()=>{}
      export const daily=async()=>({})
      export const recover=async()=>{globalThis.__writes++;return {ok:true}}`)
    if (spec.endsWith("/chatgpt-auth")) return stub(`export const getChatGPTUser=async()=>({userId:"synthetic-owner"})`)
    if (spec.endsWith("/data")) return stub(`
      const f=()=>({}); const o=()=>({});
      export const dailyPlan=o,audit=o,restore=()=>({all:[],paid:[],exp:0,lv:1,sp:0}),bike=o,spent=()=>0,
      effective=()=>[],funds=()=>({cashflow:()=>({})}),maintenance=()=>[],school=o,tokyo=()=>"2035-06-15",
      garageTypes=[],cats=[],groups=[],states=[],actions=[],tabs=[]`)
    return next(spec, ctx)
  },
})

const api = await import("../sites-v23/app/api/route.ts")
const mcp = await import("../sites-v23/app/mcp/route.ts")

const post = (body, headers = {}) => new Request("http://synthetic.local/", {
  method: "POST",
  headers: { "content-type": "application/json", "oai-authenticated-user-id": "synthetic-owner", ...headers },
  body: typeof body === "string" ? body : JSON.stringify(body),
})
const assertHeaders = (res) => {
  assert.match(res.headers.get("cache-control") || "", /no-store/)
  assert.equal(res.headers.get("x-content-type-options"), "nosniff")
}

test("api: null / array / non-object JSON -> 400, no write", async () => {
  for (const body of ["null", "[]", "42", "\"x\""]) {
    const before = globalThis.__writes
    const res = await api.POST(post(body))
    assert.equal(res.status, 400, body)
    assertHeaders(res)
    assert.equal(globalThis.__writes, before, "no write for " + body)
  }
})

test("mcp: null / array / non-object JSON -> -32600 id null, no write", async () => {
  for (const body of ["null", "[]", "42"]) {
    const before = globalThis.__writes
    const res = await mcp.POST(post(body))
    assert.equal(res.status, 400, body)
    assertHeaders(res)
    const j = await res.json()
    assert.equal(j.error.code, -32600, body)
    assert.equal(j.id, null, body)
    assert.equal(globalThis.__writes, before, "no write for " + body)
  }
})

test("mcp: non-string method -> -32600 with valid id, no write", async () => {
  const before = globalThis.__writes
  const res = await mcp.POST(post({ jsonrpc: "2.0", id: 7, method: 4 }))
  assert.equal(res.status, 400)
  assertHeaders(res)
  const j = await res.json()
  assert.equal(j.error.code, -32600)
  assert.equal(j.id, 7)
  assert.equal(globalThis.__writes, before)
})

test("mcp: syntax error -> -32700 id null; invalid id type -> -32600 id null", async () => {
  const bad = await mcp.POST(post("{oops"))
  assert.equal(bad.status, 400)
  assertHeaders(bad)
  const bj = await bad.json()
  assert.equal(bj.error.code, -32700)
  assert.equal(bj.id, null)
  const res = await mcp.POST(post({ jsonrpc: "2.0", id: { x: 1 }, method: "tools/list" }))
  assert.equal(res.status, 400)
  const j = await res.json()
  assert.equal(j.error.code, -32600)
  assert.equal(j.id, null)
})

test("normal requests do not regress", async () => {
  const list = await mcp.POST(post({ jsonrpc: "2.0", id: 1, method: "tools/list" }))
  assert.equal(list.status, 200)
  assertHeaders(list)
  const lj = await list.json()
  assert.ok(Array.isArray(lj.result.tools) && lj.result.tools.length > 0)
  const init = await mcp.POST(post({ jsonrpc: "2.0", id: "a", method: "initialize", params: {} }))
  assert.equal(init.status, 200)
  const before = globalThis.__writes
  const okRes = await api.POST(post({ rev: 0, changes: [] }))
  assert.equal(okRes.status, 200)
  assert.equal(globalThis.__writes, before + 1, "valid api write reaches stub once")
})
