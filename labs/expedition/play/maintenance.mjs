// No external file input. Exercise the actual game reducer and the prior lab journal.
import {fresh,apply,pack,inspect,banks,save,report} from './engine.mjs'
import {journal} from '../journal.mjs'
import {years,setup} from '../world.mjs'
import {snapshot} from '../../../sites-v23/app/data.ts'
import {project} from '../domains.mjs'
import {analyze} from '../strategy.mjs'
import {scenes} from '../story.mjs'
import assert from 'node:assert/strict'
setup()
const archive=journal(),months=years(10)
let rev=0,prev,sceneCount=0
for(const m of months){
 const {rows}=await archive.append(rev++,m)
 const v=project(rows,m[0].task.date)
 sceneCount+=scenes(prev,v,analyze(v)).length;prev=v
 if(rev%13===12)await archive.checkpoint(rev++)
}
const source=archive.read().rows
assert.deepEqual((await journal().migrate(await snapshot(source))).rows,source)
assert.deepEqual((await journal().recover(archive.archive())).rows,source)
const disk=new Map(),store={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)}
let s=fresh('mock-rider'),version=0
const start=performance.now()
while(s.day<3653){
 for(let i=0;i<9;i++){apply(s,'take',i);apply(s,'finish',i)}
 apply(s,'income',150);apply(s,'expense',70)
 if(s.km-s.service>=1500)apply(s,'service')
 apply(s,'ride',100);apply(s,'advance',Math.min(7,3653-s.day))
 if(s.day%364===0||s.day===3653){
  const next=save(store,version,s)
  const [latest,previous]=banks(store)
  assert.equal(latest.rev,next);assert.deepEqual(latest.state,s)
  if(version)assert.equal(previous.rev,version)
  version=next;s=latest.state
 }
}
assert.equal(s.exp,522*590)
assert.deepEqual(inspect(pack(s,version)).state,s)
assert.equal(report(s).xp,0)
disk.set(banks(store)[0].key,'interrupted')
assert.equal(banks(store)[0].rev,version-1)
console.log({years:10,months:months.length,labRows:source.length,sceneCount,days:s.day,gameEvents:s.events.length,exp:s.exp,km:s.km,bytes:Buffer.byteLength(pack(s,version)),ms:Math.round(performance.now()-start),recovered:version-1})
