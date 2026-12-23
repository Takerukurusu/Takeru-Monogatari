// Synthetic regression tests for the production validator and preview protocol.
// No real user, environment bindings, database reads/writes, or connector calls.
import test from "node:test"
import assert from "node:assert/strict"
import {registerHooks} from "node:module"

registerHooks({
  resolve(specifier,ctx,next){
    if(specifier==="cloudflare:workers")return {url:"data:text/javascript,export const env={}",shortCircuit:true}
    if(specifier==="../db")return {url:"data:text/javascript,export const getDb=()=>{throw Error('unexpected storage access')}",shortCircuit:true}
    return next(specifier,ctx)
  },
})
const {schema}=await import("../sites-v23/app/store.ts")
const {blank}=await import("../sites-v23/app/data.ts")
const {invocationSchema,driverMessageSchema,sessionOptionsSchema,grantSchema}=await import("../sites-v23/scripts/connector-preview/protocol.mjs")
const fixture={...blank,id:"fixture-a",title:"  Fictional task  ",date:"2035-01-01"}

test("task validation preserves normalization, optional prerequisite and unknown-key stripping",()=>{
 const parsed=schema.parse({...fixture,unexpectedKey:"not saved"})
 assert.equal(parsed.title,"Fictional task")
 assert.equal(parsed.date,"2035-01-01")
 assert.equal(parsed.next,"")
 assert.equal("prerequisiteId" in parsed,false)
 assert.equal("unexpectedKey" in parsed,false)
 assert.equal(schema.parse({...fixture,prerequisiteId:"fixture-b"}).prerequisiteId,"fixture-b")
 assert.equal(schema.parse({...fixture,date:""}).date,"")
})
test("task bounds and invalid calendar input are rejected",()=>{
 for(const patch of [
  {id:"invalid / id"},{title:"   "},{title:"x".repeat(81)},{note:"x".repeat(1401)},
  {date:"2035-02-29"},{due:"2035-04-31"},{status:4},{xp:100},{km:1000000},
  {litres:101},{priority:"true"},{prerequisiteId:"invalid id"},
  {note:"PIN"+": fixture"}]){
  assert.equal(schema.safeParse({...fixture,...patch}).success,false,JSON.stringify(patch).slice(0,120))
 }
 assert.equal(schema.safeParse({...fixture,date:"2036-02-29",due:"2036-03-01",xp:80}).success,true)
})
test("connector invocation uses explicit string record keys; rejects extra fields and non-record arguments",()=>{
 const call={connectorId:"fixture",actionName:"read",arguments:{a:[1,2],b:{key:"value"},c:null}}
 assert.deepEqual(invocationSchema.parse(call),call)
 for(const args of [null,[],1,"text"])assert.equal(invocationSchema.safeParse({...call,arguments:args}).success,false)
 assert.equal(invocationSchema.safeParse({...call,extra:true}).success,false)
 assert.equal(grantSchema.safeParse({connectorId:"fixture",actionName:"read",readOnly:false}).success,false)
})
test("driver result records and session boundary stay intact",()=>{
 const result={jsonrpc:"2.0",id:"00000000-0000-4000-8000-000000000001",result:{content:[{type:"text",text:"fixture"}]}}
 assert.deepEqual(driverMessageSchema.parse(result),result)
 assert.equal(driverMessageSchema.safeParse({...result,result:[]}).success,false)
 assert.equal(driverMessageSchema.safeParse({...result,id:"bad"}).success,false)
 assert.deepEqual(sessionOptionsSchema.parse({}),{timeoutMs:120000,maxConcurrent:64})
 for(const x of [0,-1,2147483648,NaN])assert.equal(sessionOptionsSchema.safeParse({timeoutMs:x}).success,false)
})
