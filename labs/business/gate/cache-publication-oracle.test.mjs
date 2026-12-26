// Independent synthetic release contract, NOT a service worker implementation.
// No browser/CacheStorage, network, real artifacts, dependencies or save data.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'

const assets=['html','js']
const digest=s=>createHash('sha256').update(s).digest('hex')
const fixtures=Object.freeze({
  A:Object.freeze({html:'fiction-A-html',js:'fiction-A-script'}),
  B:Object.freeze({html:'fiction-B-html',js:'fiction-B-script'}),
})
const identities=Object.fromEntries(Object.entries(fixtures).map(([version,pair])=>
  [version,Object.fromEntries(assets.map(name=>[name,digest(pair[name])]))]))
const valid=(version,name,body)=>assets.includes(name)&&typeof body==='string'&&
  digest(body)===identities[version]?.[name]
const complete=(version,pair)=>assets.every(name=>valid(version,name,pair[name]))

// Abstract publication is atomic at one pointer. Generation ids distinguish
// attempts even when the advertised version is the same. The previous pair
// is retained as evidence; only explicit approved intent may select it again.
function model(){
  let epoch=0, latest=0, active=null
  const generations=new Map()
  function begin(version,{approvedRollback=false}={}){
    assert.ok(identities[version])
    if(active&&active.version==='B'&&version==='A'&&!approvedRollback)return null
    latest=++epoch
    const stage={epoch:latest,version,pair:{}}
    generations.set(stage.epoch,stage)
    return stage.epoch
  }
  function stage(id,name,body){
    const g=generations.get(id)
    if(!g||id!==latest||g===active||!valid(g.version,name,body))return false
    g.pair[name]=body
    return true
  }
  function publish(id){
    const g=generations.get(id)
    if(!g||id!==latest||g===active||!complete(g.version,g.pair))return false
    active=g
    return true
  }
  function open(expectedVersion){
    if(!active||active.version!==expectedVersion||!complete(active.version,active.pair))return null
    return Object.freeze({epoch:active.epoch,version:active.version})
  }
  function read(session,name){
    // Check epoch AND pair again on every separate resource read.
    if(!session||!active||session.epoch!==active.epoch||session.version!==active.version||
      !assets.includes(name)||!complete(active.version,active.pair))return undefined
    return active.pair[name]
  }
  function repair(id,name,body){
    // Runtime replacement can only belong to the currently published epoch.
    if(!active||id!==active.epoch||!valid(active.version,name,body))return false
    active.pair[name]=body
    return true
  }
  function evict(id,name){
    const g=generations.get(id)
    if(g)delete g.pair[name]
  }
  return {begin,stage,publish,open,read,repair,evict,
    active:()=>active?.epoch,
    retained:id=>{const g=generations.get(id);return !!g&&complete(g.version,g.pair)}}
}
function install(m,version,opts){
  const e=m.begin(version,opts)
  assert.ok(e)
  for(const name of assets)assert.ok(m.stage(e,name,fixtures[version][name]))
  assert.ok(m.publish(e))
  return e
}
test('interrupt at zero, one, or both staged writes before publication; previous pair remains',()=>{
  for(const n of [0,1,2]){
    const m=model(),a=install(m,'A'), b=m.begin('B')
    for(const name of assets.slice(0,n))assert.ok(m.stage(b,name,fixtures.B[name]))
    assert.equal(m.active(),a)
    assert.ok(m.retained(a))
    assert.equal(m.open('B'),null)
    if(n<2)assert.equal(m.publish(b),false)
    // Even a fully staged pair is not ready until publication succeeds.
    assert.equal(m.active(),a)
  }
})
test('wrong-body stage and eviction after verification do not publish a mixed/incomplete pair',()=>{
  const m=model(),a=install(m,'A'),b=m.begin('B')
  assert.ok(m.stage(b,'html',fixtures.B.html))
  assert.equal(m.stage(b,'js',fixtures.A.js),false)
  assert.equal(m.publish(b),false)
  assert.ok(m.stage(b,'js',fixtures.B.js))
  m.evict(b,'html')
  assert.equal(m.publish(b),false)
  assert.equal(m.active(),a)
  assert.ok(m.stage(b,'html',fixtures.B.html))
  assert.ok(m.publish(b))
  assert.equal(m.read(m.open('B'),'js'),fixtures.B.js)
})
test('delayed successful older attempt cannot overwrite a newer epoch of the same version',()=>{
  const m=model(),a=install(m,'A'),slow=m.begin('B')
  for(const name of assets)assert.ok(m.stage(slow,name,fixtures.B[name]))
  const fast=m.begin('B')
  assert.equal(m.stage(slow,'html',fixtures.B.html),false)
  assert.equal(m.publish(slow),false)
  assert.equal(m.active(),a)
  for(const name of assets)assert.ok(m.stage(fast,name,fixtures.B[name]))
  assert.ok(m.publish(fast))
  assert.equal(m.publish(slow),false)
  assert.equal(m.active(),fast)
})
test('separate HTML/JS requests are generation-bound; switch rejects stale sessions instead of mixing',()=>{
  const m=model(),a=install(m,'A'),old=m.open('A')
  assert.equal(m.read(old,'html'),fixtures.A.html)
  const b=install(m,'B')
  assert.equal(m.read(old,'js'),undefined)
  assert.equal(m.open('A'),null)
  const current=m.open('B')
  for(const name of assets)assert.equal(m.read(current,name),fixtures.B[name])
  assert.ok(m.retained(a))
  assert.equal(m.active(),b)
})
test('runtime eviction makes a pair unavailable; delayed old generation and wrong content repairs reject',()=>{
  const m=model(),a=install(m,'A'),b=install(m,'B'),session=m.open('B')
  m.evict(b,'js')
  assert.equal(m.open('B'),null)
  assert.equal(m.read(session,'html'),undefined)
  assert.equal(m.repair(a,'js',fixtures.A.js),false)
  assert.equal(m.repair(b,'js',fixtures.A.js),false)
  assert.equal(m.open('B'),null)
  assert.ok(m.retained(a))
  assert.ok(m.repair(b,'js',fixtures.B.js))
  const recovered=m.open('B')
  for(const name of assets)assert.equal(m.read(recovered,name),fixtures.B[name])
})
test('no silent downgrade; explicit synthetic rollback still requires a full verified pair and new epoch',()=>{
  const m=model(),a=install(m,'A'),b=install(m,'B'),old=m.open('B')
  m.evict(b,'js')
  assert.ok(m.retained(a))
  assert.equal(m.open('A'),null)
  assert.equal(m.begin('A'),null)
  assert.equal(m.active(),b)
  const r=m.begin('A',{approvedRollback:true})
  assert.ok(m.stage(r,'html',fixtures.A.html))
  assert.equal(m.publish(r),false)
  assert.equal(m.active(),b)
  assert.ok(m.stage(r,'js',fixtures.A.js))
  assert.ok(m.publish(r))
  assert.notEqual(r,a)
  assert.equal(m.read(old,'js'),undefined)
  assert.equal(m.repair(b,'js',fixtures.B.js),false)
  assert.equal(m.read(m.open('A'),'js'),fixtures.A.js)
})
test('negative controls: MIME/presence and version-only sessions cannot establish coherent epoch',()=>{
  const mixed={html:fixtures.B.html,js:fixtures.A.js}
  assert.ok(assets.every(name=>typeof mixed[name]==='string'))
  assert.equal(complete('B',mixed),false)
  const m=model()
  install(m,'A')
  install(m,'B')
  const old=m.open('B')
  install(m,'B')
  assert.equal(old.version,m.open('B').version)
  assert.notEqual(old.epoch,m.open('B').epoch)
  assert.equal(m.read(old,'js'),undefined)
})
