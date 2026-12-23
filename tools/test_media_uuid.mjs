// Synthetic media-id tests. No live account, server, storage or real
// records: the bucket and auth are stubs that only count writes.
// A random UUID can look like a long sensitive number to the shared
// safe-text rule and then be rejected when the photo record is saved;
// generation must retry before any storage write instead.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"

globalThis.__puts = []
globalThis.__gets=0
globalThis.__photoCalls=0
globalThis.__who="synthetic-owner"
globalThis.__source=null
globalThis.__photo=null
const stub = (code) => ({ url: "data:text/javascript," + encodeURIComponent(code), shortCircuit: true })
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:workers")
      return stub(`export const env={BUCKET:{put:async(k,b)=>{globalThis.__puts.push([k,b.length])},get:async()=>{globalThis.__gets++;return null}}}`)
    if (spec.endsWith("/chatgpt-auth"))
      return stub(`export const getChatGPTUser=async()=>globalThis.__who?{userId:globalThis.__who}:null`)
    if(spec==="../baseline/source")return stub(`export const configuredBaseline=()=>globalThis.__source`)
    if(spec==="./source"&&ctx.parentURL?.includes("/media/route.ts"))return stub(`export const configuredVehiclePhoto=async()=>{globalThis.__photoCalls++;return globalThis.__photo}`)
    return next(spec, ctx)
  },
})

const { safeText, newSafeMediaId } = await import("../sites-v23/app/safe-text.ts")
const media = await import("../sites-v23/app/media/route.ts")
const { restorePhotos } = await import("../sites-v23/app/portable.ts")

// Fictional fixtures only.
const UNSAFE = "12345678-9012-4abc-8def-abcdef123456" // rejected by safeText
const SAFE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
const SAFE2 = "bbbbbbbb-bbbb-4bbb-9bbb-bbbbbbbbbbbb"
const jpeg = new Uint8Array([255, 216, 255, 0, 1, 2, 3])

const post = (headers = {}, body = jpeg) =>
  new Request("http://synthetic.local/media", {
    method: "POST",
    headers: { "content-type": "image/jpeg", "x-mou": "photo", ...headers },
    body,
  })

function withUuids(ids, fn) {
  const original = crypto.randomUUID
  let i = 0
  crypto.randomUUID = () => ids[Math.min(i++, ids.length - 1)]
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      crypto.randomUUID = original
    })
}

test("safe-text rule is unchanged for sensitive-looking text", () => {
  assert.equal(safeText(UNSAFE), false)
  assert.equal(safeText(SAFE), true)
  assert.equal(safeText("1234567890"), false)
  assert.equal(safeText("ordinary note"), true)
})

test("generation retries past a rejected UUID to a safe one", () => {
  const seq = [UNSAFE, "not-a-uuid", SAFE]
  let i = 0
  assert.equal(newSafeMediaId(() => seq[i++]), SAFE)
  assert.equal(i, 3)
})

test("generation gives up after the bounded attempts", () => {
  let calls = 0
  assert.equal(
    newSafeMediaId(() => {
      calls++
      return UNSAFE
    }),
    null,
  )
  assert.equal(calls, 32)
})

test("upload stores once under the safe id after a rejected draw", async () => {
  globalThis.__puts = []
  await withUuids([UNSAFE, SAFE], async () => {
    const res = await media.POST(post())
    assert.equal(res.status, 200)
    assert.equal((await res.json()).id, SAFE)
  })
  assert.deepEqual(globalThis.__puts, [["synthetic-owner/" + SAFE, jpeg.length]])
})

test("upload writes nothing when every draw is rejected", async () => {
  globalThis.__puts = []
  await withUuids([UNSAFE], async () => {
    const res = await media.POST(post())
    assert.equal(res.status, 503)
    assert.equal(res.headers.get("x-content-type-options"), "nosniff")
  })
  assert.deepEqual(globalThis.__puts, [])
})

test("upload auth and format gates are unchanged", async () => {
  globalThis.__puts = []
  assert.equal((await media.POST(post({ "content-type": "image/png" }))).status, 403)
  assert.equal((await media.POST(post({ "x-mou": "other" }))).status, 403)
  assert.equal((await media.POST(post({}, new Uint8Array([1, 2, 3])))).status, 400)
  assert.deepEqual(globalThis.__puts, [])
})

async function shaOf(blob) {
  const buf = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer())
  return Array.from(new Uint8Array(buf), (v) => v.toString(16).padStart(2, "0")).join("")
}

function backupSource(id, blob, sha) {
  const task = { section: 15, next: id }
  return {
    data: { records: [{ ...task }], log: [{ task: { ...task }, stamp: "2035-01-01T00:00:00.000Z" }] },
    files: [{ id, b: blob, sha }],
  }
}

test("restore keeps a safe existing photo id without re-upload", async () => {
  const blob = new Blob([jpeg], { type: "image/jpeg" })
  const sha = await shaOf(blob)
  let uploads = 0
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    if (init?.method === "POST") uploads++
    return new Response(blob, { status: 200 })
  }
  try {
    const out = await restorePhotos(backupSource(SAFE, blob, sha))
    assert.equal(out.data.records[0].next, SAFE)
    assert.equal(out.data.log[0].task.next, SAFE)
    assert.equal(uploads, 0)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test("restore remaps an older rejected photo id via re-upload", async () => {
  const blob = new Blob([jpeg], { type: "image/jpeg" })
  const sha = await shaOf(blob)
  let uploads = 0
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    if (init?.method === "POST") {
      uploads++
      return Response.json({ id: SAFE2 })
    }
    return new Response(blob, { status: 200 })
  }
  try {
    const out = await restorePhotos(backupSource(UNSAFE, blob, sha))
    assert.equal(out.data.records[0].next, SAFE2)
    assert.equal(out.data.log[0].task.next, SAFE2)
    assert.equal(safeText(out.data.records[0].next), true)
    assert.equal(uploads, 1)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test("store and media route share the one safe-text rule", () => {
  const store = readFileSync(new URL("../sites-v23/app/store.ts", import.meta.url), "utf8")
  const route = readFileSync(new URL("../sites-v23/app/media/route.ts", import.meta.url), "utf8")
  assert.match(store, /import \{safeText\} from "\.\/safe-text"/)
  assert.doesNotMatch(store, /const safeText=/)
  assert.match(route, /newSafeMediaId\(\)/)
  assert.doesNotMatch(route, /crypto\.randomUUID/)
})

test("configured private media denies non-owner before any photo or bucket access",async()=>{
 const request=q=>new Request("http://synthetic.local/media?"+q)
 const puts=globalThis.__puts.length,gets=globalThis.__gets,calls=globalThis.__photoCalls
 globalThis.__source={ownerId:"synthetic-owner"}
 globalThis.__photo=jpeg
 try{
  for(const who of [null,"synthetic-other"]){
   globalThis.__who=who
   for(const r of [await media.GET(request("asset=vehicle")),await media.GET(request("id="+SAFE)),await media.POST(post())]){assert.equal(r.status,403);assert.match(r.headers.get("cache-control"),/no-store/);assert.equal(await r.text(),"")}
  }
  assert.equal(globalThis.__puts.length,puts);assert.equal(globalThis.__gets,gets);assert.equal(globalThis.__photoCalls,calls)
  globalThis.__who="synthetic-owner"
  const photo=await media.GET(request("asset=vehicle"));assert.equal(photo.status,200);assert.equal(photo.headers.get("content-type"),"image/jpeg");assert.match(photo.headers.get("cache-control"),/no-store/);assert.deepEqual(new Uint8Array(await photo.arrayBuffer()),jpeg);assert.equal(globalThis.__photoCalls,calls+1);assert.equal(globalThis.__gets,gets)
  const fixedPost=new Request("http://synthetic.local/media?asset=vehicle",{method:"POST",headers:{"content-type":"image/jpeg","x-mou":"photo"},body:jpeg});assert.equal((await media.POST(fixedPost)).status,403);assert.equal(globalThis.__puts.length,puts)
  assert.equal((await media.GET(request("asset=other"))).status,404);assert.equal((await media.GET(request("asset=vehicle&id="+SAFE))).status,404);assert.equal(globalThis.__photoCalls,calls+1)
  globalThis.__photo=new Uint8Array([0,1]);assert.equal((await media.GET(request("asset=vehicle"))).status,503)
  globalThis.__photo=null;assert.equal((await media.GET(request("asset=vehicle"))).status,404)
  globalThis.__source=null;const oldCalls=globalThis.__photoCalls;assert.equal((await media.GET(request("asset=vehicle"))).status,403);assert.equal(globalThis.__photoCalls,oldCalls)
 }finally{globalThis.__who="synthetic-owner";globalThis.__source=null;globalThis.__photo=null}
})

test("vehicle CSS no longer requests a private static file and service worker skips query routes",()=>{
 const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")
 const sw=readFileSync(new URL("../sites-v23/public/mou-sw.js",import.meta.url),"utf8")
 assert.doesNotMatch(css,/v161s\.jpg/);assert.match(css,/url\(\/media\?asset=vehicle\).*url\(\/workshop\.webp\)/);assert.match(sw,/url\.search\)return/)
})
