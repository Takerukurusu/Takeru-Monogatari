import test from 'node:test'
import assert from 'node:assert/strict'
import {snapshot,restore,hash} from '../../sites-v23/app/data.ts'
import {setup,month,years} from './world.mjs'
import {journal} from './journal.mjs'
import {project,history} from './domains.mjs'
import {analyze} from './strategy.mjs'
import {scenes} from './story.mjs'
setup()
test('three-year deterministic fixture, bounded generation and independence',()=>{
 assert.deepEqual(years(),years());assert.notDeepEqual(month(0),month(0,3))
 assert.equal(years(20).length,240);assert.throws(()=>years(21));assert.throws(()=>month(-1))
})
test('all-or-nothing, stale version and immutable reads',async()=>{
 const j=journal(),batch=month(0)
 await assert.rejects(j.append(0,batch,{interrupt:true}),/interrupted/)
 await assert.rejects(j.append(0,[...batch,{}]))
 assert.equal(j.read().revision,0)
 const results=await Promise.allSettled([j.append(0,batch),j.append(0,batch)])
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 const state=j.read();state.rows[0].task.title='changed'
 assert.deepEqual(j.read().rows,batch)
 await assert.rejects(j.append(0,batch),/conflict/)
 await assert.rejects(j.append(1,[batch.find(e=>e.award)]),/award/)
 assert.equal(j.read().revision,1)
})
test('full + incremental + checkpoint replay, corrupt tail and explicit salvage',async()=>{
 const j=journal()
 await j.append(0,month(0));await j.append(1,month(1));await j.checkpoint(2);await j.append(3,month(2))
 const a=j.archive()
 assert.deepEqual(a.frames.map(f=>f.body.mode),['full','delta','full','delta'])
 assert.deepEqual((await journal().recover(a)).rows,j.read().rows)
 const truncated=j.archive();truncated.frames.pop()
 await assert.rejects(journal().recover(truncated),/incomplete/)
 a.frames[3].body.rows[0].task.title='broken'
 const k=journal();await assert.rejects(k.recover(a),/damaged/);assert.equal(k.read().revision,0)
 const result=await k.recover(a,{salvage:true})
 assert.ok(result.partial);assert.deepEqual(result.rows,[...month(0),...month(1)])
 await assert.rejects(k.recover(j.archive()),/empty journal/)
})
test('synthetic v1 migration keeps projection and fails on mismatch or foreign IDs',async()=>{
 const old=await snapshot(years(1).flat()),j=journal()
 assert.deepEqual((await j.migrate(old)).rows,old.data.log)
 old.data.lv++;old.digest=await hash(old.data)
 await assert.rejects(journal().migrate(old),/projection/)
 const bad=month(0);bad[0].task.id='outside'
 await assert.rejects(journal().append(0,bad),/invalid/)
})
test('domain projections match original replay; later months cannot leak into a preview',()=>{
 const rows=years().flat(),v=project(rows,'2000-12-15')
 assert.deepEqual(v,project(years(1).flat(),'2000-12-15'))
 assert.equal(v.character.exp,restore(years(1).flat()).exp)
 assert.equal(v.finance.income,72000);assert.equal(v.garage.km,16320)
 assert.equal(v.tasks.active.length,108);assert.equal(history(rows,0,1)[0].revision,rows.length-30)
})
test('year-on-year, goal linkage, empty evidence and no mutation',()=>{
 const rows=years().flat(),v=project(rows,'2001-02-15'),before=structuredClone(v),r=analyze(v)
 assert.equal(r.dimensions.length,9);assert.equal(r.total,18);assert.equal(r.completed,v.growth.completed)
 const prior=analyze(project(rows,'2000-02-15'))
 r.dimensions.forEach((d,i)=>assert.equal(d.change,d.current-prior.dimensions[i].current))
 for(const g of r.plans)if(g.gap>0)assert.ok(v.tasks.open.some(t=>t.id===g.task))
 assert.equal(analyze(project([],'2000-01-15')).rate,null)
 assert.throws(()=>analyze(v,[{axis:9,target:50}]))
 assert.deepEqual(v,before)
})
test('level, annual threshold and maintenance scenes do not settle rewards',()=>{
 const rows=years().flat(),before=structuredClone(rows),kinds=new Set()
 let prev
 for(let i=0;i<36;i++){
  const v=project(rows,month(i)[0].task.date),r=analyze(v),story=scenes(prev,v,r)
  assert.deepEqual(story,scenes(prev,v,r));story.forEach(e=>kinds.add(e.kind));prev=v
 }
 assert.equal(kinds.size,5);assert.deepEqual(rows,before)
})
test('small history pages cover every revision without repeats',()=>{
 const log=years().flat().slice(0,77)
 assert.deepEqual([0,1,2].flatMap(i=>history(log,0,i).map(e=>e.revision)),log.map((_,i)=>77-i))
})
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
test('standalone demo runs all months and controls with a simulated DOM and canvas',()=>{
 const dir=mkdtempSync(join(tmpdir(),'expedition-'))
 try{
  const path=join(dir,'demo.html')
  execFileSync(process.execPath,[fileURLToPath(new URL('demo.mjs',import.meta.url)),path])
  const html=readFileSync(path,'utf8')
  const nodes={},node=()=>({style:{},children:[],append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},add(o){this.children.push(o)}})
  const el=id=>nodes[id]??=node()
  let draws=0,tick
  runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1],{
   document:{getElementById:el,createElement:node,querySelector:()=>({getContext:()=>({fillRect(){draws++}})})},
   Option:class{},performance,matchMedia:()=>({matches:true}),cancelAnimationFrame(){},
   setInterval(fn){tick=fn;return 1},clearInterval(){tick=null}
  },{timeout:2000})
  assert.equal(el('date').children.length,36)
  for(let i=0;i<36;i++){
   el('date').value=i;el('date').onchange()
   assert.equal(el('stats').children.length,9)
   el('next').onclick();assert.match(el('counter').textContent,/^2 /)
   el('back').onclick();el('play').onclick()
   for(let n=0;n<6&&tick;n++)tick()
   assert.equal(tick,null)
   assert.equal(el('title').textContent,'夜宿山间')
  }
  assert.ok(draws>10000)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
