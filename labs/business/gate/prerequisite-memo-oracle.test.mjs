// QA-only reference oracle for reducing repeated dependency walks.
// It is NOT a product patch; use fictional tasks with the exact pinned helper.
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
const {linkChoices}=await import(pathToFileURL(path))

// Independent validity oracle: for one editor, each graph node is resolved
// once. Memo only lives within one invocation; never cache across edits.
function referenceChoices(editor, rows, index) {
  const isOrdinary=t=>t.section===0 && t.kind!==1 && t.kind!==2 && t.kind!==7
  if(!isOrdinary(editor))return []
  const memo=new Map([[editor.id,false]])
  const valid=start=>{
    const chain=[], seen=new Set()
    let cursor=start, ok=true
    while(cursor){
      if(memo.has(cursor)){ok=memo.get(cursor);break}
      if(seen.has(cursor)){ok=false;break}
      seen.add(cursor)
      chain.push(cursor)
      const row=index.get(cursor)
      if(!row||!isOrdinary(row)){ok=false;break}
      cursor=row.prerequisiteId||''
    }
    for(const id of chain)memo.set(id,ok)
    return ok
  }
  return rows.filter(t=>(!t.arch||t.status===2)&&isOrdinary(t)&&!!t.id&&t.id!==editor.id&&valid(t.id))
    .sort((a,b)=>Number(a.status===2)-Number(b.status===2)||a.id.localeCompare(b.id))
}
class CountingIndex extends Map{
  lookups=0
  get(id){this.lookups++;return super.get(id)}
}
const row=(id,extra={})=>Object.freeze({
  id,section:0,kind:0,status:0,arch:false,action:1,priority:false,date:'',due:'',...extra,
})
const editor=row('fiction-editor')
const index=rows=>new CountingIndex(rows.map(t=>[t.id,t]))
function equivalent(rows, task=editor){
  const a=index(rows), b=index(rows)
  const actual=linkChoices(task,rows,a), oracle=referenceChoices(task,rows,b)
  assert.equal(oracle.length,actual.length)
  for(let i=0;i<actual.length;i++)assert.equal(oracle[i],actual[i])
  // Every non-editor graph node, including missing IDs, can be visited once.
  const distinct=new Set(rows.flatMap(t=>[t.id,t.prerequisiteId].filter(Boolean)))
  assert.ok(b.lookups<=distinct.size)
  return {actual,reads:b.lookups}
}
test('explicit graph cases: archived, missing, wrong kind, editor cycle, distant cycle, duplicate ID',()=>{
  const rows=[
    row('valid'),row('completed',{arch:true,status:2,prerequisiteId:'valid'}),
    row('hidden-archived',{arch:true,status:0}),
    row('valid-through-hidden',{prerequisiteId:'hidden-archived'}),
    row('missing',{prerequisiteId:'fiction-missing'}),
    row('recurring',{kind:1}),row('bad-parent',{prerequisiteId:'recurring'}),
    row('editor-cycle',{prerequisiteId:editor.id}),
    row('cycle-a',{prerequisiteId:'cycle-b'}),row('cycle-b',{prerequisiteId:'cycle-a'}),
    row('cycle-incoming',{prerequisiteId:'cycle-a'}),
    row('dup',{status:0}),row('dup',{status:2,prerequisiteId:'valid'}),
    row(''),row(editor.id),
  ]
  assert.deepEqual(equivalent(rows).actual.map(t=>t.id),
    ['dup','valid','valid-through-hidden','completed','dup'])
  assert.equal(equivalent(rows,row('fiction-editor',{kind:2})).actual.length,0)
})
test('200 deterministic fictional graphs preserve exact choice order and objects',()=>{
  let state=0x4d4f5531
  const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)}
  for(let g=0;g<200;g++){
    const n=64
    const rows=Array.from({length:n},(_,i)=>row('f'+i,{
      section:random(7)===0?1:0,
      kind:[0,0,0,1,2,7][random(6)],
      status:random(3),arch:random(4)===0,
      prerequisiteId:['','fiction-missing',editor.id,'f'+random(n),'f'+random(n)][random(5)],
    }))
    if(g%4===0)rows.push(row('f7',{status:2,prerequisiteId:'f1'}))
    equivalent(rows)
  }
})
for(const n of [3652,7305]){
  test('linear oracle on QA30 long chain of '+n+' records without repeating quadratic test',()=>{
    const id=i=>'fiction-'+String(i).padStart(5,'0')
    const rows=Array.from({length:n},(_,i)=>row(id(i),{
      status:2,arch:true,...(i>0?{prerequisiteId:id(i-1)}:{}),
    }))
    const map=index(rows)
    const choices=referenceChoices(editor,rows,map)
    assert.equal(choices.length,n)
    for(let i=0;i<n;i++)assert.equal(choices[i],rows[i])
    assert.equal(map.lookups,n)
  })
}
test('memo scope: independently recompute after a graph edit, do not retain prior validity',()=>{
  const rows=[row('a'),row('b',{prerequisiteId:'a'})]
  assert.equal(equivalent(rows).actual.length,2)
  const changed=[row('a',{prerequisiteId:editor.id}),rows[1]]
  assert.equal(equivalent(changed).actual.length,0)
  assert.equal(equivalent(rows).actual.length,2)
})
