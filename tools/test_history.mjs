import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import {historyBefore} from '../sites-v23/app/history-before.ts'
const read=name=>readFileSync(new URL('../sites-v23/app/'+name,import.meta.url),'utf8')
const body=read('data.ts').match(/export function effective\([^]*?\n\}/)[0]
const effective=runInNewContext(stripTypeScriptTypes(body.slice(7))+';effective')
assert.ok(read('page.tsx').includes('historyBefore(log,log.length-i-1,t.id)'))
const make=i=>({task:{id:String(i%11),value:i}})
const log=Array.from({length:500},(_,i)=>i%47===0?{...make(i),snap:i%2?[]:[make(2),make(13)]}:make(i))
const saved=JSON.stringify(log)
for(let end=0;end<=log.length;end++){
 const prior=effective(log.slice(0,end)).reverse()
 for(let k=0;k<12;k++)assert.equal(historyBefore(log,end,String(k)),prior.find(e=>e.task.id===String(k))?.task)
}
assert.equal(JSON.stringify(log),saved)
const large=Array.from({length:50000},(_,i)=>make(i))
for(let i=large.length-1;i>=large.length-30;i--)assert.equal(historyBefore(large,i,large[i].task.id),large[i-11].task)
console.log('6012 comparisons + 30 large-log lookups PASS')
for(const mode of ['reference','candidate']){
 const start=performance.now()
 for(let i=large.length-1;i>=large.length-30;i--){
  const id=large[i].task.id
  const result=mode==='candidate'?historyBefore(large,i,id):effective(large.slice(0,i)).reverse().find(e=>e.task.id===id)?.task
  assert.equal(result,large[i-11].task)
 }
 console.log(mode, (performance.now()-start).toFixed(2),'ms (synthetic, 30 lookups)')
}
