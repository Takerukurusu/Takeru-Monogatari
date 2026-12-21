// Offline raw-log checks. No application startup, media or persistence.
import test from 'node:test'
import assert from 'node:assert/strict'
import {historyData, memoirData} from '../../sites-v23/app/module-adapter.ts'
import {historyIndices} from '../../sites-v23/app/history-page.ts'
import {historyOutlook} from '../../sites-v23/app/history-outlook-logic.ts'

const DAY=86400000
const row=(stamp,section=0,n=0)=>Object.freeze({
  stamp,award:n%4===0?1:0,
  task:Object.freeze({id:'fixture-'+n,section,status:2,kind:0,
    title:'PRIVATE_FIXTURE',note:'PRIVATE_FIXTURE',date:'',next:''})
})
const iso=t=>new Date(t).toISOString()
const project=rows=>historyOutlook(historyData(rows),'2040-12-31')

for(const years of [10,20])test(years+' calendar years, two deliveries per day',()=>{
  const start=Date.UTC(2041-years,0,1)
  const count=(Date.UTC(2041,0,1)-start)/DAY
  const sections=[0,7,11,16,10,9,14,15]
  const log=Object.freeze(Array.from({length:count*2},(_,i)=>
    row(iso(start+Math.floor(i/2)*DAY+(i%2?15*3600000-1:-9*3600000)),
        sections[i%sections.length],i)))
  const begin=performance.now()
  const input=historyData(log)
  const v=historyOutlook(input,'2040-12-31')
  const ms=performance.now()-begin
  console.log('years, rows, adapter+summary ms',years,log.length,Math.round(ms))
  assert.equal(v.total,log.length)
  assert.equal(v.activeDays,count)
  assert.equal(v.streakDays,count)
  assert.equal(v.awards,Math.ceil(log.length/4))
  assert.equal(v.recent7,14)
  assert.equal(v.recent28,56)
  assert.equal(v.futureDated,0)
  assert.ok(!JSON.stringify(input).includes('PRIVATE_FIXTURE'))
  for(let i=1;i<=4;i++)assert.equal(v.byCategory[i-1],historyIndices(log,i).length)
  assert.deepEqual(project([...log].reverse()),v)
})
test('restore snapshot and duplicate delivery are raw history, not extra settlements',()=>{
  const old=row('2032-02-29T14:59:59.999Z',0,1)
  const restore={...row('2032-02-29T15:00:00Z',14,2),snap:[old]}
  const event=row('2032-03-01T00:00:00Z',7,4)
  const log=[old,restore,event,event]
  const input=historyData(log)
  assert.deepEqual(input.events.map(e=>e.day),['2032-02-29','2032-03-01','2032-03-01','2032-03-01'])
  assert.equal(project(log).total,4)
  assert.deepEqual(project(log).byCategory,[1,2,0,1,0])
  assert.deepEqual(Object.keys(input.events[0]).sort(),['award','category','day'])
  assert.ok(memoirData([],log).events.every(e=>Object.keys(e).sort().join()==='day,photo,written'))
})
test('undated and future rows do not count as recent',()=>{
  const v=project([row('invalid'),row('2040-12-31T15:00:00Z')])
  assert.deepEqual([v.total,v.undated,v.futureDated,v.recent7],[2,1,1,0])
})
// Diagnostic mode records the pinned behavior. Strict mode is for the corrected candidate.
if(process.env.QA_DATE_CHECK){
  test('impossible calendar dates must not silently roll into another month',()=>{
    const v=project([row('2031-02-29T00:00:00Z')])
    assert.equal(v.undated,process.env.QA_DATE_CHECK==='reproduce96'?0:1)
  })
  test('a malformed completed row should not throw while deriving a memoir',()=>{
    const call=()=>memoirData([], [row('invalid')])
    if(process.env.QA_DATE_CHECK==='reproduce96')assert.throws(call,RangeError)
    else assert.doesNotThrow(call)
  })
}

test('isolated copy of import datetime validation rejects both malformed stamps',async()=>{
  const {createRequire}=await import('node:module')
  const {readFileSync}=await import('node:fs')
  const req=createRequire(new URL('../../sites-v23/package.json',import.meta.url))
  const {z}=req('zod')
  const source=readFileSync(new URL('../../sites-v23/app/store.ts',import.meta.url),'utf8')
  assert.ok(source.includes('z.string().datetime().parse(e.stamp)'))
  const date=z.string().datetime()
  assert.equal(date.safeParse('2031-02-29T00:00:00Z').success,false)
  assert.equal(date.safeParse('invalid').success,false)
  assert.equal(date.safeParse('2032-02-29T00:00:00Z').success,true)
})
