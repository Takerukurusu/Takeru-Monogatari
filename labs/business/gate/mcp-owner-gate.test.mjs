import assert from "node:assert/strict"
import test from "node:test"
import {readFileSync} from "node:fs"
import {stripTypeScriptTypes} from "node:module"
import {runInNewContext} from "node:vm"
import {createHash} from "node:crypto"

const file=process.argv[2]
const bytes=readFileSync(file)
assert.equal(createHash("sha256").update(bytes).digest("hex"),"ffec01697fc41359b0612fabd719f90fc1526e1c9e2830993f53e9939f7bf306")
let source=bytes.toString()
source=source.replace(/^import .*$/gm,"").replace("export const dynamic=\"force-dynamic\"","").replace("export async function POST","async function POST")
source=stripTypeScriptTypes(source,{mode:"transform"})+"\nglobalThis.__POST=POST"
let reads=0,writes=0,checkpoints=0
const context={
 Response,console,
 read:async()=>{reads++;return[]},
 write:async()=>{writes++;return[]},
 checkpoint:async()=>{checkpoints++},
 dailyPlan:()=>[],audit:()=>({}),restore:()=>({all:[],paid:new Set(),exp:0,lv:0,sp:0}),
 bike:()=>({}),spent:()=>0,effective:()=>[],funds:()=>({cashflow:()=>[]}),maintenance:()=>[],
 school:()=>null,tokyo:()=>"2030-01-01",garageTypes:[],cats:[],groups:[],states:[],actions:[],tabs:[]
}
runInNewContext(source,context,{timeout:1500,codeGeneration:{strings:false,wasm:false}})
const POST=context.__POST
function request(method,owner,params={}){
 return {json:async()=>({method,id:1,params:{arguments:{},...params}}),headers:{get:k=>k==="oai-authenticated-user-id"?owner:null}}
}
test("discovery and initialize remain ownerless",async()=>{
 for(const method of ["server/discover","initialize"]){const r=await POST(request(method,null));assert.equal(r.status,200)}
 assert.deepEqual([reads,writes,checkpoints],[0,0,0])
})
test("notifications remain ownerless but inert",async()=>{
 const r=await POST(request("notifications/initialized",null));assert.equal(r.status,202)
 assert.deepEqual([reads,writes,checkpoints],[0,0,0])
})
test("tools/list is owner-gated",async()=>{
 assert.equal((await POST(request("tools/list",null))).status,401)
 const r=await POST(request("tools/list","fixture-owner"));assert.equal(r.status,200)
 const body=await r.json();assert.equal(body.result.tools.length,3)
 assert.deepEqual([reads,writes,checkpoints],[0,0,0])
})
test("identity is owner-gated and no-store",async()=>{
 assert.equal((await POST(request("tools/call",null,{name:"verify_mou_identity"}))).status,401)
 const r=await POST(request("tools/call","fixture-owner",{name:"verify_mou_identity"}))
 assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"private, no-store")
 assert.deepEqual(JSON.parse((await r.json()).result.content[0].text),{siteUserId:"fixture-owner"})
 assert.deepEqual([reads,writes,checkpoints],[0,0,0])
})
test("unknown authenticated method stays JSON-RPC error",async()=>{
 const r=await POST(request("fixture/unknown","fixture-owner"));assert.equal(r.status,200)
 assert.equal((await r.json()).error.code,-32601)
 assert.deepEqual([reads,writes,checkpoints],[0,0,0])
})

