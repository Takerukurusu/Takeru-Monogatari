// Lab-only top-three selection oracle. Fictional tasks; no app/store/network.
// PRACTICAL_LOGIC=/path/to/practical-logic.ts node --test this-file
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const path=resolve(process.env.PRACTICAL_LOGIC)
const source=readFileSync(path)
assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),
  '8fc52f580283b2f118856ea1ba45913d2eb8e41b')
const {homeFocus,dependency}=await import(pathToFileURL(path))

// Choose the prefix before resolving dependency chains. This isolates
// selection changes; use the pinned dependency resolver unchanged.
function prefixOracle(rows,live,index){
  const active=t=>t.section===0&&t.kind!==7&&!t.arch&&t.status!==2
  const selected=[], seen=new Set()
  function take(r){
    if(active(r.t)&&!seen.has(r.t.id)){
      selected.push(r)
      seen.add(r.t.id)
    }
    return selected.length===3
  }
  for(const r of rows){
    if(r.bucket<4&&take(r))break
  }
  if(selected.length<3){
    const fallback=live.filter(t=>active(t)&&t.action>0&&!t.date&&!t.due&&!seen.has(t.id))
      .sort((a,b)=>Number(b.priority)-Number(a.priority)||a.id.localeCompare(b.id))
    for(const t of fallback)if(take({t,day:'',due:'',bucket:5}))break
  }
  if(selected.length<3){
    for(const r of rows)if(r.bucket>=4&&take(r))break
  }
  return selected.map(r=>{
    const dep=dependency(r.t,index)
    return {...r,dependency:dep,actionTask:dep.state==='waiting'&&dep.prerequisite&&active(dep.prerequisite)?dep.prerequisite:r.t}
  })
}
class CountingIndex extends Map{
  reads=0
  get(id){this.reads++;return super.get(id)}
}
const task=(id,x={})=>Object.freeze({
  id,section:0,kind:0,status:0,arch:false,action:1,priority:false,date:'',due:'',...x,
})
const slot=(t,bucket=0,x={})=>Object.freeze({t,day:t.date,due:t.due,bucket,...x})
const index=tasks=>new CountingIndex(tasks.map(t=>[t.id,t]))
function parity(rows,live){
  const a=index(live), b=index(live)
  const expected=homeFocus(rows,live,a), actual=prefixOracle(rows,live,b)
  assert.deepEqual(actual,expected)
  for(let i=0;i<actual.length;i++){
    assert.equal(actual[i].t,expected[i].t)
    assert.equal(actual[i].actionTask,expected[i].actionTask)
    assert.equal(actual[i].dependency.prerequisite,expected[i].dependency.prerequisite)
  }
  assert.ok(b.reads<=a.reads)
  return actual
}
test('filter inactive or duplicate scheduled entries before taking three; fallback precedes later buckets',()=>{
  const done=task('done',{status:2}), hidden=task('hidden',{arch:true})
  const a=task('a',{date:'2099-01-01'}), b=task('b',{priority:true}), c=task('c')
  const late=task('late',{date:'2099-01-02'})
  const duplicate=task('a',{date:'2099-02-01'})
  const rows=[slot(done),slot(hidden),slot(late,4),slot(a,3),slot(duplicate,1)]
  const live=[done,hidden,a,b,c,late]
  const result=parity(rows,live)
  assert.deepEqual(result.map(r=>r.t.id),['a','b','c'])
  assert.deepEqual(result.map(r=>r.bucket),[3,5,5])
  assert.equal(result[0].t,a)
  // Naive raw-prefix pruning would drop valid scheduled work.
  assert.notDeepEqual(rows.slice(0,3).map(r=>r.t.id),result.map(r=>r.t.id))
})
test('duplicate target ids differ from duplicate prerequisite action ids; retain both dependent targets',()=>{
  const root=task('root',{date:'2099-01-01'}), middle=task('middle',{prerequisiteId:'root'})
  const a=task('a',{prerequisiteId:'middle'}), b=task('b',{prerequisiteId:'root'})
  const c=task('c',{prerequisiteId:'missing'})
  const rows=[slot(a),slot(a),slot(b),slot(c)]
  const result=parity(rows,[root,middle,a,b,c])
  assert.deepEqual(result.map(r=>r.t.id),['a','b','c'])
  assert.deepEqual(result.map(r=>r.actionTask.id),['root','root','c'])
  assert.deepEqual(result.map(r=>r.dependency.state),['waiting','waiting','review'])
})
test('archive state, cycles and no-action fallback retain current semantics; fewer than three allowed',()=>{
  const inactive=task('inactive',{arch:true})
  const a=task('a',{prerequisiteId:'inactive'})
  const b=task('b',{prerequisiteId:'b'})
  const noAction=task('c',{action:0})
  const notOrdinary=task('recurring',{kind:1,prerequisiteId:'a'})
  const result=parity([slot(a),slot(b,4)],[inactive,a,b,noAction,notOrdinary])
  // An undated target in the later bucket is eligible for fallback first.
  assert.deepEqual(result.map(r=>r.t.id),['a','b','recurring'])
  assert.deepEqual(result.map(r=>r.bucket),[0,5,5])
  const dated=task('b',{prerequisiteId:'b',due:'2099-01-02'})
  assert.deepEqual(parity([slot(a),slot(dated,4)],[inactive,a,dated,noAction,notOrdinary]).map(r=>r.t.id),['a','recurring','b'])
  assert.deepEqual(result.map(r=>r.dependency.state),['waiting','review','review'])
  assert.equal(result[0].actionTask,a)
  assert.equal(result[0].dependency.prerequisite,inactive)
  assert.equal(parity([],[inactive,noAction]).length,0)
  assert.equal(parity([],[noAction,a,inactive]).length,1)
})
test('250 seeded graphs: exact objects/order for arbitrary bucket mixes, duplicate IDs and changing fallback priority',()=>{
  let seed=0x42555332
  const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  for(let g=0;g<250;g++){
    const n=48
    const live=Array.from({length:n},(_,i)=>task('f'+i,{
      section:random(6)===0?1:0,kind:[0,0,0,1,2,7][random(6)],
      status:random(3),arch:random(5)===0,action:random(3),priority:random(2)===0,
      date:random(4)===0?'2099-01-01':'',due:random(5)===0?'2099-01-02':'',
      prerequisiteId:['','missing','f'+random(n),'f'+random(n)][random(4)],
    }))
    if(g%5===0)live.push(task('f7',{priority:true,prerequisiteId:'f1'}))
    const rows=Array.from({length:random(n*2)},()=>slot(live[random(live.length)],random(6)))
    parity(Object.freeze(rows),Object.freeze(live))
  }
})
const id=i=>'fiction-'+String(i).padStart(5,'0')
const chain=n=>Array.from({length:n},(_,i)=>task(id(i),{
  date:'2099-01-01',...(i?{prerequisiteId:id(i-1)}:{}),
}))
test('QA30 1024 ascending chains: prefix resolves exactly three links, not the whole list',()=>{
  const rows=chain(1024), ordered=rows.map(t=>slot(t)), map=index(rows)
  const result=prefixOracle(ordered,rows,map)
  // Compare only the necessary source dependency resolutions, not the old
  // redundant 523,776-lookup benchmark already run by QA30.
  assert.deepEqual(result,homeFocus(ordered.slice(0,3),[],index(rows)))
  assert.equal(map.reads,3)
  assert.deepEqual(result.map(r=>r.t.id),rows.slice(0,3).map(t=>t.id))
})
test('worst first three of 7305 reverse chains: still only selected paths, no claim each is constant-time',()=>{
  const n=7305,rows=chain(n), ordered=rows.slice().reverse().map(t=>slot(t)),map=index(rows)
  const result=prefixOracle(ordered,rows,map)
  assert.deepEqual(result,homeFocus(ordered.slice(0,3),[],index(rows)))
  assert.equal(map.reads,(n-1)+(n-2)+(n-3))
  assert.deepEqual(result.map(r=>r.t.id),[id(n-1),id(n-2),id(n-3)])
  assert.deepEqual(result.map(r=>r.actionTask.id),[id(0),id(0),id(0)])
})
