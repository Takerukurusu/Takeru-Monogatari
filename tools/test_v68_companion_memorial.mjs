import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {displayCompanionMilestones,displayCompanionProfile} from "../sites-v23/app/companion-profiles.ts"
const row=(a,b)=>[a,b]
const early=row("2035年6月1日 虚构旅程","fixture-A")
const duplicate=row("2035.12.25 虚构身份归家","fixture-B")
const caption=row("2035年12月25日 虚构再次归家。","fixture-C")
const profile=(overrides={})=>({id:"ruanruan",name:row("example","例"),identity:row("example","例"),intro:row("example","例"),traits:row("example","例"),milestones:[early,duplicate],caption,...overrides})
test("actual bilingual display projection retains only the final caption; source immutable",()=>{
 const p=profile(),before=JSON.stringify(p)
 Object.freeze(p.milestones);for(const m of p.milestones)Object.freeze(m);Object.freeze(p.caption);Object.freeze(p)
 assert.deepEqual(displayCompanionMilestones(p),[early])
 for(const ja of [false,true]){
  const j=ja?1:0;assert.deepEqual(displayCompanionProfile(p,ja),{milestones:[early[j]],caption:caption[j]})
 }
 assert.equal(JSON.stringify(p),before)
})
test("normalized dates must match and be valid; no inferred Japanese language",()=>{
 for(const d of ["2035.12.25","2035-12-25","2035/12/25","2035年12月25日","2035.1225"]){
  assert.deepEqual(displayCompanionMilestones(profile({milestones:[early,row(d+" 虚构身份归家","not a translation")]})),[early])
 }
 for(const d of ["2035.12.26","2035-12-251","2035.12.32","2035.13.25","2035.02.29","x2035.12.25"]){
  const p=profile({milestones:[early,row(d+" 虚构身份归家","fixture-B")],caption:row(d==="2035.12.26"?caption[0]:d+" 虚构再次归家","fixture-C")})
  assert.equal(displayCompanionMilestones(p),p.milestones,d)
 }
})
test("ordinary trip, wrong ending, unrelated same-day rows, missing caption and other cats are untouched",()=>{
 const ordinary=row("2035.12.25 虚构旅行后回家","fixture-trip")
 for(const p of [
  profile({milestones:[early,ordinary]}),profile({milestones:[early,row("2035.12.25 虚构首次归家","fixture-B")]}),
  profile({milestones:[duplicate,ordinary]}),profile({caption:undefined}),profile({caption:row("2035.12.25 虚构新回忆","fixture-C")}),
  profile({id:"rourou"}),profile({id:"motuan"}),profile({milestones:[]})
 ]){
  assert.equal(displayCompanionMilestones(p),p.milestones)
  for(const ja of [false,true]){
   const j=ja?1:0;assert.deepEqual(displayCompanionProfile(p,ja),{milestones:p.milestones.map(m=>m[j]),caption:p.caption?.[j]})
  }
 }
})
test("actual gallery markup always renders profile caption before the nested collapsible memorial; expanding cannot add another",()=>{
 const s=readFileSync(new URL("../sites-v23/app/companion-gallery.tsx",import.meta.url),"utf8")
 assert.match(s,/copy=p\?displayCompanionProfile\(p,ja\):undefined/)
 const beginning=s.indexOf("{copy.caption&&<p>{copy.caption}</p>}"),details=s.indexOf('<details data-memorial-detail="true">'),end=s.indexOf("</details>",details)
 assert.ok(beginning>=0&&beginning<details&&end>details)
 assert.equal((s.match(/\{copy.caption\}/g)||[]).length,1)
 assert.doesNotMatch(s.slice(details,end),/caption|milestones/)
 assert.match(s.slice(details,end),/memorial-corner\.webp/)
})
