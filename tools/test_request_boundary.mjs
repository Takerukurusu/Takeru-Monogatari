// Synthetic request-boundary tests. No live account, server, storage or real records.
// Stubs store/auth/data so any write attempt is counted, never performed.
import test from "node:test"
import assert from "node:assert/strict"
import { registerHooks } from "node:module"

globalThis.__writes = 0
globalThis.__reads = 0
globalThis.__owner = "synthetic-owner"
globalThis.__baselineSource = null
globalThis.__lastBase = null
const stub = (code) => ({ url: "data:text/javascript," + encodeURIComponent(code), shortCircuit: true })
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith("/store")) return stub(`
      export const read=async()=>{globalThis.__reads++;return []}
      export const write=async(owner,rev,changes,settle,base)=>{globalThis.__writes++;globalThis.__lastBase=base;return []}
      export const checkpoint=async()=>{}
      export const daily=async()=>({})
      export const recover=async(owner,rev,op,source,base)=>{globalThis.__writes++;globalThis.__lastBase=base;return []}`)
    if (spec.endsWith("/chatgpt-auth")) return stub(`export const getChatGPTUser=async()=>({userId:globalThis.__owner})`)
    if (spec.endsWith("/baseline/source")) return stub(`export const configuredBaseline=()=>globalThis.__baselineSource`)
    if (spec.endsWith("/data")) return stub(`
      const f=()=>({}); const o=()=>({});
      export const blank={id:""},fixtureBaseline={xp:150,tasks:[]},PUBLIC_FIXTURE_DATE="2035-01-01";
      export const dailyPlan=o,audit=o,restore=(log,date,base)=>({all:[],paid:[],exp:base?.xp??0,lv:1,sp:0}),bike=o,spent=()=>0,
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

// Configured private baseline gates both ordinary and MCP storage; source failure
// must fail closed rather than silently settle from the public fixture.
test("configured source guards all storage routes and passes the same baseline", async()=>{
 const priorReads=globalThis.__reads,priorWrites=globalThis.__writes
 let loads=0
 const payload={version:1,date:"2035-06-15",xp:550,tasks:["r1-0","r1-1","r1-3","r2-0","r2-8","r2-10","r2-11","r3-4","r6-0","r6-1"].map(id=>({id,section:Number(id[1])}))}
 globalThis.__baselineSource={ownerId:"synthetic-owner",load(){loads++;return payload}}
 try{
  globalThis.__owner="synthetic-other"
  const rpc={jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"sync_mou_save",arguments:{rev:0,changes:[]}}}
  for(const r of [await api.GET(new Request("http://synthetic.local/api?bootstrap=1")),await api.POST(post({rev:0,changes:[]})),await mcp.POST(post(rpc,{"oai-authenticated-user-id":"synthetic-other"}))]){assert.equal(r.status,403);assertHeaders(r)}
  assert.equal(loads,0);assert.equal(globalThis.__reads,priorReads);assert.equal(globalThis.__writes,priorWrites)
  globalThis.__owner="synthetic-owner"
  const boot=await api.GET(new Request("http://synthetic.local/api?bootstrap=1&after=7"));assert.equal(boot.status,200);assertHeaders(boot);assert.deepEqual(await boot.json(),{baseline:payload,log:[],publicFixture:false})
  assert.equal((await api.POST(post({rev:0,changes:[]}))).status,200);assert.deepEqual(globalThis.__lastBase,payload)
  assert.equal((await api.POST(post({rev:0,op:"undo"}))).status,200);assert.deepEqual(globalThis.__lastBase,payload)
  const m=await mcp.POST(post(rpc));assert.equal(m.status,200);assert.deepEqual(globalThis.__lastBase,payload)
  assert.equal(JSON.parse((await m.json()).result.content[0].text).exp,550)
  // The old backend accepted a baseline the client refused to mount. Reject
  // both absent and wrong-section anchors before touching any storage.
  const beforeBadReads=globalThis.__reads,beforeBadWrites=globalThis.__writes
  for(const tasks of [payload.tasks.slice(1),payload.tasks.map(t=>t.id==="r1-0"?{...t,section:0}:t)]){
   globalThis.__baselineSource={ownerId:"synthetic-owner",load:()=>({...payload,tasks})}
   for(const q of ["bootstrap=1","after=7","backups=1",""]){
    assert.equal((await api.GET(new Request("http://synthetic.local/api?"+q))).status,503)
   }
   assert.equal((await api.POST(post({rev:0,changes:[]}))).status,503)
   assert.equal((await api.POST(post({rev:0,op:"undo"}))).status,503)
   assert.equal((await mcp.POST(post(rpc))).status,503)
  }
  assert.equal(globalThis.__reads,beforeBadReads);assert.equal(globalThis.__writes,beforeBadWrites)
  globalThis.__baselineSource={ownerId:"synthetic-owner",load(){throw Error("synthetic failure")}}
  const writes=globalThis.__writes,reads=globalThis.__reads
  assert.equal((await api.GET(new Request("http://synthetic.local/api?bootstrap=1"))).status,503)
  assert.equal((await api.POST(post({rev:0,changes:[]}))).status,503)
  assert.equal((await mcp.POST(post(rpc))).status,503)
  assert.equal(globalThis.__writes,writes);assert.equal(globalThis.__reads,reads)
 }finally{globalThis.__owner="synthetic-owner";globalThis.__baselineSource=null}
})
