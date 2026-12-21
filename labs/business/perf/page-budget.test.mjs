// Synthetic graphs only. Supply the #74 probe via QA_PROBE.
import test from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {analyze,panels,within,getProbe} from './page-budget.mjs'
const measure=await getProbe(process.env.QA_PROBE)
const entry='virtual:vinext-app-browser-entry',page='app/page.tsx'
function fixture(){
  const m={
    [entry]:{file:'start.js',imports:['common'],dynamicImports:[page],isEntry:true},
    [page]:{file:'home.js',imports:['common','common'],dynamicImports:[...panels]},
    common:{file:'shared.js',imports:[entry]},
    utility:{file:'util.js',imports:['common']}
  }
  for(const [i,id] of panels.entries())m[id]={file:'panel'+i+'.js',imports:['utility']}
  return m
}
const chunk=name=>Buffer.from('/* 架空 '+name+' */')
const check=(m,read=chunk)=>analyze(m,read,measure)
test('cycle, diamond and multibyte contents counted once per file',()=>{
  const r=check(fixture())
  assert.deepEqual([r.boot.chunks,r.home.chunks,r.all.chunks],[2,3,7])
  const files=['start.js','home.js','shared.js'].map(chunk)
  assert.equal(r.home.bytes,Buffer.concat(files).length)
  assert.equal(r.home.gzip,files.reduce((n,x)=>n+gzipSync(x).length,0))
  assert.equal(r.unreached,0)
})
test('three panels share one deferred dependency',()=>{
  const r=check(fixture())
  assert.deepEqual(r.panels.map(x=>x.chunks),[2,2,2])
  assert.equal(r.combinedExtra.chunks,4)
  assert.equal(r.home.gzip+r.combinedExtra.gzip,r.all.gzip)
})
test('duplicate content at separate paths counts as separate transfers',()=>{
  const r=check(fixture(),()=>chunk('same'))
  assert.equal(r.identicalExtraFiles,6)
  assert.equal(r.home.gzip,3*gzipSync(chunk('same')).length)
})
test('indirect promotion into the home graph is rejected',()=>{
  const m=fixture()
  m.common.imports.push(panels[1])
  assert.throws(()=>check(m),/Deferred boundary/)
})
test('dangling import, unreachable page and absent panel are rejected',()=>{
  const m=fixture()
  m[entry].dynamicImports=[]
  assert.throws(()=>check(m),/not reachable/)
  const n=fixture()
  n[page].imports.push('missing')
  assert.throws(()=>check(n),/Unresolved/)
  const p=fixture()
  p[page].dynamicImports.pop()
  assert.throws(()=>check(p),/Deferred boundary/)
})
test('missing bytes and aliases fail closed',()=>{
  assert.throws(()=>check(fixture(),()=>Buffer.alloc(0)),/Missing chunk/)
  const m=fixture()
  m[page].file=m[entry].file
  assert.throws(()=>check(m),/Duplicate chunk/)
})
test('independent comparison catches inconsistent measurement',()=>{
  assert.throws(()=>analyze(fixture(),chunk,bundle=>{
    const r=measure(bundle)
    r.entry.gzip++
    return r
  }),/Probe closure/)
})
test('opt-in ceiling accepts equality and rejects one byte over budget',()=>{
  const r=check(fixture())
  assert.ok(within(r,r.home.gzip))
  assert.ok(!within(r,r.home.gzip-1))
  for(const v of [0,-1,NaN,Infinity,0.5])assert.throws(()=>within(r,v))
})
