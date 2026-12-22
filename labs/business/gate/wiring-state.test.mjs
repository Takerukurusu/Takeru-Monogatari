import assert from "node:assert/strict"
import test from "node:test"
import {createHash} from "node:crypto"
import {mkdtempSync,mkdirSync,writeFileSync} from "node:fs"
import {join} from "node:path"
import {tmpdir} from "node:os"
import {inspect} from "./wiring-state.mjs"
const hash=s=>{const b=Buffer.from(s);return createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex")}
function fixture(states){
 const root=mkdtempSync(join(tmpdir(),"mou-wiring-")),rows=[]
 for(let i=0;i<states.length;i++){
  const path=`app/f${i}.txt`,before=`before-${i}`,after=`after-${i}`
  mkdirSync(join(root,"app"),{recursive:true});writeFileSync(join(root,path),states[i]==="before"?before:states[i]==="after"?after:"drift")
  rows.push({path,before:hash(before),after:hash(after),replacements:[[before,after]]})
 }
 mkdirSync(join(root,"packages/x"),{recursive:true});writeFileSync(join(root,"packages/x/wiring.json"),JSON.stringify(rows))
 return root
}
test("uniform preflight",()=>{const r=inspect(fixture(["before","before"]),"packages/x/wiring.json");assert.deepEqual(r.counts,{preflight:2,applied:0,drift:0});assert.equal(r.uniform,true)})
test("uniform applied",()=>{const r=inspect(fixture(["after","after"]),"packages/x/wiring.json");assert.deepEqual(r.counts,{preflight:0,applied:2,drift:0});assert.equal(r.uniform,true)})
test("mixed state is not accepted",()=>{const r=inspect(fixture(["before","after"]),"packages/x/wiring.json");assert.equal(r.uniform,false)})
test("drift is not accepted",()=>{const r=inspect(fixture(["before","drift"]),"packages/x/wiring.json");assert.deepEqual(r.counts,{preflight:1,applied:0,drift:1});assert.equal(r.uniform,false)})

