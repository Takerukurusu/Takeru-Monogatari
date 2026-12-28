import test from 'node:test'
import assert from 'node:assert/strict'
import {WALK_EDGES,walkPortals,portalTitle,strideFrame,WALK_CYCLE_MS} from '../sites-v23/app/walk-portals.ts'
import {makeWalkKernel} from '../sites-v23/app/walk-kernel.ts'

test('seven bidirectional portals have valid safe routes and localized names',()=>{
  assert.equal(WALK_EDGES.length,7)
  let directed=0
  for(const [a,b] of WALK_EDGES)for(const [from,to] of [[a,b],[b,a]]){
    const k=makeWalkKernel(from.id);assert.ok(k)
    const p=walkPortals(from.id).find(p=>p.target===to.id);assert.ok(p)
    assert.ok(k.valid(p.point))
    const route=k.path(k.spawn,p.point);assert.ok(route?.length)
    let last=k.spawn;for(const point of route){assert.ok(k.segmentSafe(last,point));last=point}
    assert.ok(Math.hypot(last.x-p.point.x,last.y-p.point.y)<1)
    assert.ok(portalTitle(to.id,true));assert.ok(portalTitle(to.id,false))
    k.dispose();directed++
  }
  assert.equal(directed,14)
  assert.deepEqual(walkPortals('residential'),[])
})
test('walking cadence reuses approved passing pose and all longer frames',()=>{
  assert.equal(WALK_CYCLE_MS,520)
  assert.deepEqual([0,130,260,390,520].map(t=>strideFrame([1,2],[0],t)),[1,0,2,0,1])
  assert.deepEqual(Array.from({length:8},(_,i)=>strideFrame([0,1,2,3,4,5,6,7],[0],i*65)),[0,1,2,3,4,5,6,7])
})
