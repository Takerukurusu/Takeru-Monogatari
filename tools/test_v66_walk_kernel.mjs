import test from 'node:test'
import assert from 'node:assert/strict'
import {WALK_GEOMETRY,makeWalkKernel,walkFacing,advanceWalk,companionLag,advanceCompanion} from '../sites-v23/app/walk-kernel.ts'
test('all 12 approved walk-only maps use real NavMesh; sample routes never cross polygon or mesh',()=>{assert.equal(WALK_GEOMETRY.length,12);let routes=0;for(const g of WALK_GEOMETRY){const k=makeWalkKernel(g.id);assert.ok(k,g.id);assert.ok(k.valid(k.spawn));assert.ok(k.valid(k.catSpawn));assert.equal(k.valid({x:470,y:80}),false);let pass=0;for(let dy=-120;dy<=120;dy+=40)for(let dx=-120;dx<=120;dx+=40){const target={x:k.spawn.x+dx,y:k.spawn.y+dy},p=k.path(k.spawn,target);if(p&&p.length){pass++;let last=k.spawn;for(const point of p){assert.ok(k.segmentSafe(last,point));last=point}let state={point:k.spawn,remaining:p,facing:'rear'};for(let i=0;i<300&&state.remaining.length;i++){state=advanceWalk(state.point,state.remaining,state.facing,80,k.valid);assert.ok(k.valid(state.point));assert.equal(state.rejected,false)}assert.ok(state.remaining.length===0)}else if(!k.valid(target))assert.equal(p,null)}assert.ok(pass>8,g.id);routes+=pass;k.dispose()}assert.ok(routes>140);console.log('validated route samples',routes)})
test('left/right mirror and facing hysteresis, lag stays at safe trail location',()=>{assert.equal(walkFacing('rear',-40,2),'left');assert.equal(walkFacing('rear',40,2),'right');assert.equal(walkFacing('right',0,-30),'rear');assert.equal(walkFacing('left',0,30),'front');const route=[{x:10,y:0}],initial={x:0,y:0};assert.equal(advanceWalk(initial,route,'right',1000,p=>p.x<=5).rejected,true);assert.deepEqual(companionLag([{x:0,y:0},{x:100,y:0}],initial,()=>true),{x:28,y:0})})
import {LEGACY_WALK_GEOMETRY} from '../sites-v23/app/walk-kernel.ts'
import {driveAllowed,parkPoint,driveValid,driveRoute} from '../sites-v23/app/drive-zone.ts'
test('all five original locations retain valid walking geometry and no forbidden vehicle routes',()=>{assert.equal(LEGACY_WALK_GEOMETRY.length,5);let count=0;for(const g of LEGACY_WALK_GEOMETRY){const k=makeWalkKernel(g.id);assert.ok(k,g.id);assert.ok(k.valid(k.spawn));assert.ok(k.valid(k.catSpawn));assert.equal(k.valid({x:470,y:80}),false);for(let dy=-80;dy<=80;dy+=40)for(let dx=-80;dx<=80;dx+=40){const dest={x:k.spawn.x+dx,y:k.spawn.y+dy},route=k.path(k.spawn,dest);if(route&&route.length){let last=k.spawn;for(const p of route){assert.ok(k.segmentSafe(last,p));last=p}count++}}if(driveAllowed(g.id)){const park=parkPoint(g.id);assert.ok(driveValid(g.id,park));assert.ok(k.valid(park));assert.ok(k.path(k.spawn,{x:park.x-60,y:park.y}));assert.ok(driveRoute(g.id,park,{x:park.x-80,y:park.y},k.valid));assert.equal(driveRoute(g.id,park,{x:470,y:400},k.valid),null)}else{assert.equal(parkPoint(g.id),null);assert.equal(driveRoute(g.id,k.spawn,k.spawn,k.valid),null)}k.dispose()}assert.ok(count>75);console.log('legacy routes validated',count)})

test('companion walks up at finite speed after hero stops, then idles at lag point',()=>{
 const ok=()=>true
 // limited speed: 200px away, one 16ms frame must not teleport
 const step=advanceCompanion({x:0,y:0},{x:200,y:0},'rear',16,ok)
 assert.equal(step.moving,true);assert.equal(step.arrived,false)
 assert.ok(step.point.x>0&&step.point.x<=16*.5,JSON.stringify(step.point))
 assert.equal(step.facing,'right')
 // repeated frames arrive exactly and stop
 let cur={point:{x:0,y:0},facing:'rear'}
 for(let i=0;i<200;i++){cur=advanceCompanion(cur.point,{x:200,y:0},cur.facing,16,ok);if(cur.arrived)break}
 assert.deepEqual(cur.point,{x:200,y:0});assert.equal(cur.moving,false)
 const still=advanceCompanion(cur.point,{x:200,y:0},cur.facing,16,ok)
 assert.deepEqual(still.point,{x:200,y:0});assert.equal(still.moving,false)
 // invalid target: do not move into forbidden area
 const blocked=advanceCompanion({x:0,y:0},{x:200,y:0},'rear',16,p=>p.x<=5)
 assert.deepEqual(blocked.point,{x:0,y:0});assert.equal(blocked.moving,false)
 // facing follows companion's own movement direction
 assert.equal(advanceCompanion({x:100,y:100},{x:100,y:0},'front',16,ok).facing,'rear')
 assert.equal(advanceCompanion({x:100,y:0},{x:100,y:100},'rear',16,ok).facing,'front')
 assert.equal(advanceCompanion({x:100,y:0},{x:0,y:0},'rear',16,ok).facing,'left')
})
import {readFileSync} from 'node:fs'
test('companion moving state comes from companion step, not hero path',()=>{
 const runtime=readFileSync(new URL('../sites-v23/app/walk-scene-runtime.ts',import.meta.url),'utf8')
 assert.match(runtime,/catMoving=next\.moving/)
 assert.doesNotMatch(runtime,/catMoving=path\.length/)
 assert.match(runtime,/else follow\(t\.deltaMS\)/)
})
