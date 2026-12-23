// Synthetic no-network response tests; private data never enters fixtures.
import test from "node:test"
import assert from "node:assert/strict"
import {blank} from "../sites-v23/app/data.ts"
import {parseEntry,readEntry} from "../sites-v23/app/bootstrap.ts"
const signal=new AbortController().signal
const entry={baseline:{version:1,date:"2035-06-15",xp:550,tasks:[{...blank,id:"demo-a",title:"Fictional"}]},log:[],publicFixture:false}
const req=(value,status=200)=>async(url,opts)=>{assert.equal(url,"/api?bootstrap=1");assert.equal(opts.cache,"no-store");assert.equal(opts.signal,signal);return Response.json(value,{status})}
test("atomic successful bootstrap requires both a validated baseline and journal",async()=>{
 assert.deepEqual(await readEntry(req(entry),signal),{kind:"ready",entry})
 for(const x of [{...entry,baseline:null},{...entry,log:null},{...entry,publicFixture:undefined},{...entry,baseline:{...entry.baseline,tasks:[{id:"partial"}]}},{...entry,baseline:{...entry.baseline,tasks:[entry.baseline.tasks[0],entry.baseline.tasks[0]]}}])assert.equal(parseEntry(x),null)
})
test("denied, offline, malformed and unavailable responses cannot create a private game",async()=>{
 for(const status of [401,403])assert.deepEqual(await readEntry(req(entry,status),signal),{kind:"denied"})
 for(const request of [req(entry,503),req([]),async()=>{throw Error("offline")},async()=>new Response("not JSON")])assert.deepEqual(await readEntry(request,signal),{kind:"unavailable"})
})
