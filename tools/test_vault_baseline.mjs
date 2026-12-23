import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {blank,snapshot,restore,fixtureBaseline,tokyo,hash} from "../sites-v23/app/data.ts"
import {pack,unpack,restorePhotos,guardedVaultFetch} from "../sites-v23/app/portable.ts"

const base={xp:1800,tasks:[{...blank,id:"synthetic-base",title:"synthetic baseline only"}]}
const log=[{task:{...blank,id:"synthetic-earned",status:2},stamp:"2035-01-01T00:00:00Z",award:50}]
test("portable bytes round-trip the authenticated baseline, not the public fixture",async()=>{
 const json=await snapshot(log,base),blob=await pack(log,base,async()=>{throw Error("unexpected photo")})
 const out=await unpack(new File([blob],"synthetic.tgbackup"))
 assert.equal(out.data.exp,1850);assert.deepEqual(out.data,json.data)
 assert.equal(out.digest,json.digest);assert.equal(await hash(out.data),out.digest)
 assert.equal(restore(out.data.log,tokyo(),base).exp,out.data.exp)
 assert.notEqual(restore(out.data.log,tokyo(),fixtureBaseline).exp,out.data.exp)
 assert.ok(out.data.records.some(t=>t.id==="synthetic-base"))
 assert.ok(!out.data.records.some(t=>t.id==="r1-0"))
})
test("both denial statuses invalidate once and stop all subsequent requests",async()=>{
 for(const status of [401,403]){
  let active=true,denied=0,calls=0
  const req=guardedVaultFetch(async()=>{calls++;return new Response(null,{status})},()=>active,()=>{active=false;denied++})
  await assert.rejects(req("/api"));await assert.rejects(req("/media",{method:"POST"}))
  assert.equal(calls,1);assert.equal(denied,1)
 }
})
test("late denial from unmounted Vault cannot deny the next session",async()=>{
 let active=true,denied=0,finish
 const req=guardedVaultFetch(()=>new Promise(resolve=>{finish=resolve}),()=>active,()=>{active=false;denied++})
 const pending=req("/api");active=false;finish(new Response(null,{status:403}))
 await assert.rejects(pending);assert.equal(denied,0)
})
test("an effect replay cannot deliver the previous lifetime's denial",async()=>{
 let epoch=0,denied=0,finish
 const captured=epoch
 const req=guardedVaultFetch(()=>new Promise(resolve=>{finish=resolve}),()=>epoch===captured,()=>{denied++})
 const pending=req("/api");epoch++;finish(new Response(null,{status:401}))
 await assert.rejects(pending);assert.equal(denied,0)
})
test("photo restore stops before re-upload or record write on denial",async()=>{
 const id="00000000-0000-4000-8000-000000000001",b=new Blob([new Uint8Array([255,216,255])],{type:"image/jpeg"})
 let active=true,calls=0,denied=0
 const req=guardedVaultFetch(async()=>{calls++;return new Response(null,{status:403})},()=>active,()=>{active=false;denied++})
 const source={data:{records:[],log:[]},files:[{id,b,sha:"synthetic"}]}
 await assert.rejects(restorePhotos(source,req));assert.equal(calls,1);assert.equal(denied,1)
})
test("Vault is wired to the authorized Game and uses baseline on every snapshot/restore path",()=>{
 const vault=readFileSync(new URL("../sites-v23/app/vault.tsx",import.meta.url),"utf8")
 const page=readFileSync(new URL("../sites-v23/app/page.tsx",import.meta.url),"utf8")
 assert.match(page,/<Vault baseline=\{baseline\} onDenied=\{onDenied\}/)
 assert.match(vault,/snapshot\(log,baseline\)/);assert.match(vault,/pack\(log,baseline,request\)/)
 assert.match(vault,/restore\(s\.log,tokyo\(\),baseline\)/);assert.match(vault,/restore\(log,tokyo\(\),baseline\)/)
 assert.match(vault,/request\("\/api\?backups=1"/);assert.match(vault,/request\("\/api",\{/);assert.match(vault,/restorePhotos\(pending.source,request\)/)
 assert.match(vault,/if\(!active\.current\)return;done\(x\)/);assert.match(vault,/if\(!active\.current\)return\s+const url=URL.createObjectURL/)
 assert.match(vault,/const epoch=session\.current/);assert.match(vault,/active\.current&&session\.current===epoch/)
 assert.match(vault,/stale=\(\)=>\{if\(!active\.current\|\|g!==gen.current/)
})
