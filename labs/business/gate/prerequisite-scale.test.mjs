// Exact 6.3 generic task helper, fictional records only. No UI, saves or network.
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
const {dependency,linkChoices,homeFocus}=await import(pathToFileURL(path))
class CountingIndex extends Map {
  lookups=0
  get(id){this.lookups++;return super.get(id)}
}
const task=(id,extra={})=>({
  id,section:0,kind:0,status:2,arch:true,action:0,priority:false,date:'',due:'',...extra,
})
// Ten/twenty-year representative daily counts; not actual user records.
const sizes=[3652,7305]
const id=i=>'fiction-'+String(i).padStart(5,'0')
const make=(n,chain,active=false)=>Array.from({length:n},(_,i)=>Object.freeze(task(id(i),{
  ...(chain&&i>0?{prerequisiteId:id(i-1)}:{}),
  ...(active?{status:0,arch:false,action:1,date:'2099-01-01'}:{}),
})))
const index=rows=>new CountingIndex(rows.map(t=>[t.id,t]))
const editor=Object.freeze(task('fiction-editor',{status:0,arch:false}))
const triangular=n=>n*(n+1)/2

test('20-year flat history: link choices use one lookup per task',()=>{
  const rows=make(sizes[1],false),map=index(rows)
  const result=linkChoices(editor,rows,map)
  assert.equal(result.length,rows.length)
  assert.equal(map.lookups,rows.length)
})
for(const n of sizes){
  test('negative complexity control: '+n+' completed linked records cause triangular choice traversals',()=>{
    const rows=make(n,true),map=index(rows)
    const result=linkChoices(editor,rows,map)
    assert.equal(result.length,n)
    // Every choice is valid; repeated traversal is not necessary for correctness.
    assert.equal(map.lookups,triangular(n))
    assert.equal(rows.at(-1).prerequisiteId,id(n-2))
  })
}
test('20-year single-chain resolution and distant cycle terminate iteratively',()=>{
  const n=sizes[1],rows=make(n,true),map=index(rows)
  const root=task('fiction-editor',{prerequisiteId:id(n-1)})
  assert.equal(dependency(root,map).state,'ready')
  assert.equal(map.lookups,n)
  map.set(id(0),task(id(0),{prerequisiteId:id(n-1)}))
  map.lookups=0
  assert.equal(dependency(root,map).state,'review')
  assert.equal(map.lookups,n)
})
test('negative complexity control: focus resolves all 1024 scheduled chains although only three returned',()=>{
  const n=1024,rows=make(n,true,true),map=index(rows)
  const scheduled=rows.map(t=>({t,day:t.date,due:t.due,bucket:0}))
  const result=homeFocus(scheduled,rows,map)
  assert.equal(result.length,3)
  assert.deepEqual(result.map(r=>r.t.id),rows.slice(0,3).map(t=>t.id))
  assert.equal(map.lookups,n*(n-1)/2)
  assert.equal(result[2].actionTask.id,id(0))
})
