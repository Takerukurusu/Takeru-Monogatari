import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {runInNewContext} from "node:vm"
import {test} from "node:test"
import {historyIndices,historyPage} from "../sites-v23/app/history-page.ts"
import {historyBefore} from "../sites-v23/app/history-before.ts"
const site=new URL("../sites-v23/",import.meta.url)
const code=readFileSync(new URL("public/mou-sw.js",site),"utf8")
const page=readFileSync(new URL("app/page.tsx",site),"utf8")

test("all filters preserve reverse ordering and original revision for 50k events",()=>{
 const log=Array.from({length:50000},(_,i)=>({task:{id:String(i%11),section:[0,7,11,16,10,9,14,1][i%8],value:i}}))
 for(let f=0;f<5;f++){
  const ref=log.map((e,i)=>({e,i})).reverse().filter(({e:{task:t}})=>!f||[false,!t.section,[7,11,16].includes(t.section),t.section===10,[9,14].includes(t.section)][f]).map(x=>x.i)
  const ids=historyIndices(log,f)
  assert.deepEqual(ids,ref)
  const results=[]
  for(let p=0;p<Math.ceil(ids.length/30);p++){
   const result=historyPage(ids,p,99999)
   assert.ok(result.paged&&result.indices.length<=30)
   results.push(...result.indices)
  }
  assert.deepEqual(results,ref)
 }
 assert.equal(historyBefore(log,49999,log[49999].task.id),log[49988].task)
})
test("pagination boundary and recovery rows retain actual indices",()=>{
 const log=Array.from({length:201},(_,i)=>({task:{id:"x",section:0,v:i}}))
 assert.equal(historyPage(historyIndices(log.slice(0,200),0),99,200).indices.length,200)
 const ids=historyIndices(log,0)
 assert.deepEqual(historyPage(ids,999,1000).indices,[20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1,0])
 assert.equal(historyPage(ids,-1,999).start,0)
 assert.equal(historyPage([],99,30).indices.length,0)
 const restored=[...log,{task:{id:"restore",section:14,v:0},snap:[log[4]]},{task:{id:"x",section:0,v:202}}]
 assert.equal(historyBefore(restored,historyIndices(restored,1)[0],"x"),log[4].task)
})
function worker({fault="",network,cache=new Map()}={}){
 const calls=[],handlers=new Map(),origin="https://fixture.invalid"
 const storage={open:async()=>{if(fault==="open")throw Error("storage");return {match:async path=>{if(fault==="match")throw Error("match");return cache.get(path)},put:async(path,r)=>{if(fault==="put")throw Error("quota");cache.set(path,r)}}},keys:async()=>{if(fault==="keys")throw Error("keys");return ["other","mou-art-old"]},delete:async key=>{calls.push(["delete",key]);return true}}
 const fetch=async input=>{const path=typeof input==="string"?input:new URL(input.url).pathname;calls.push(["fetch",path]);return network?network(path):new Response("fixture",{headers:{"content-type":path.endsWith(".html")?"text/html":path.endsWith(".js")?"application/javascript":"image/webp"}})}
 const self={addEventListener:(key,fn)=>handlers.set(key,fn),skipWaiting:async()=>calls.push(["skip"]),clients:{claim:async()=>calls.push(["claim"])}}
 runInNewContext(code,{self,location:{origin},URL,Response,caches:storage,fetch})
 return {cache,calls,async lifecycle(type){let p;handlers.get(type)({waitUntil:x=>p=x});await p},request(path,{method="GET",mode="same-origin",base=origin}={}){let p;handlers.get("fetch")({request:{url:new URL(path,base).href,method,mode},respondWith:x=>p=x});return p}}
}
test("art cache faults still return network response and lifecycle activates",async()=>{
 for(const fault of ["open","match","put","keys"]){
  const w=worker({fault})
  await w.lifecycle("install");await w.lifecycle("activate")
  assert.ok(w.calls.some(x=>x[0]==="claim"))
  assert.equal(await (await w.request("/rider.webp")).text(),"fixture")
 }
})
test("only exact public paths cached; private media, queries, non-GET and cross-origin bypass",async()=>{
 const w=worker()
 for(const path of ["/api","/profile","/mcp","/media","/vehicle-photo","/rider.webp?x=1","/reader.js?private=1","/?x=1"])assert.equal(w.request(path),undefined)
 assert.equal(w.request("/rider.webp",{method:"POST"}),undefined)
 assert.equal(w.request("/rider.webp",{base:"https://else.invalid"}),undefined)
 await w.request("/rider.webp");await w.request("/rider.webp")
 assert.equal(w.calls.filter(x=>x[0]==="fetch").length,1)
 assert.deepEqual([...w.cache.keys()],["/rider.webp"])
 for(const path of ["/takeru-monogatari-192.png","/takeru-monogatari-180.png","/takeru-monogatari-512.png"])assert.ok(await w.request(path))
 assert.equal(w.request("/takeru-monogatari-292.png"),undefined)
})
test("invalid cache entries are ignored; network private/redirected/non-image/error responses never cached",async()=>{
 for(const response of [
  new Response("private",{headers:{"content-type":"image/webp","cache-control":"private, max-age=100"}}),
  new Response("no-store",{headers:{"content-type":"image/webp","cache-control":"no-store"}}),
  new Response("html",{headers:{"content-type":"text/html"}}),
  new Response("failure",{status:503,headers:{"content-type":"image/webp"}}),
  Object.assign({ok:true,redirected:true,headers:new Headers({"content-type":"image/webp"})})
 ]){
  const w=worker({network:()=>response})
  assert.equal(await w.request("/rider.webp"),response)
  assert.equal(w.cache.size,0)
 }
 const w=worker({cache:new Map([["/rider.webp",new Response("bad",{headers:{"content-type":"text/html"}})]])})
 assert.equal(await (await w.request("/rider.webp")).text(),"fixture")
})
test("offline fallback requires both typed reader files; missing/faulted cache gives generic non-private response",async()=>{
 for(const missing of [false,true]){
  const cache=new Map([["/reader.html",new Response("reader",{headers:{"content-type":"text/html"}})]])
  if(!missing)cache.set("/reader.js",new Response("script",{headers:{"content-type":"application/javascript"}}))
  const w=worker({cache,network:()=>{throw Error("offline")}})
  const r=await w.request("/",{mode:"navigate"})
  assert.equal(r.status,missing?503:200)
  assert.match(await r.text(),missing?/离线/:/reader/)
 }
 const w=worker({fault:"open",network:()=>{throw Error("offline")}})
 assert.equal((await w.request("/",{mode:"navigate"})).status,503)
})
test("online authorization failures remain server responses; never replaced by reader",async()=>{
 const w=worker({network:()=>new Response("denied",{status:403})})
 assert.equal((await w.request("/",{mode:"navigate"})).status,403)
 assert.equal(w.cache.size,0)
})
test("V25 keeps the original game shell and offline state is presentation-only",()=>{
 for(const token of ['<Gate><Opening/><Game/></Gate>','if(!ready)return','aria-busy','aria-hidden="true"','addEventListener("online",update)','removeEventListener("offline",update)','historyBefore(log,log.length-i-1,t.id)','HistoryPageNo(0)','当前离线','オフライン','lastRead+" JST"'])assert.ok(page.includes(token),token)
 assert.doesNotMatch(page,/PrivateGame|ownerOnly|verify_mou_identity|mergeRead|installProfile|read-state/)
 assert.doesNotMatch(page.slice(page.indexOf('function useOffline'),page.indexOf('function Game')),/fetch\(|load\(|localStorage/)
})
test("reader rejects wrong MIME and fallback cannot replace live server errors",async()=>{
 const cache=new Map([["/reader.html",new Response("fixture",{headers:{"content-type":"text/html"}})],["/reader.js",new Response("html",{headers:{"content-type":"text/html"}})]])
 const w=worker({cache,network:()=>{throw Error("offline")}})
 assert.equal((await w.request("/",{mode:"navigate"})).status,503)
 for(const status of [401,403,500,503]){
  const online=worker({network:()=>new Response("server",{status})})
  assert.equal(await (await online.request("/",{mode:"navigate"})).text(),"server")
 }
})
