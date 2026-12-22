'use strict'
const {test, after} = require('node:test')
const assert = require('node:assert/strict')
const {mkdtempSync, writeFileSync, rmSync} = require('node:fs')
const {join, resolve} = require('node:path')
const {tmpdir} = require('node:os')
const {inspect, compare} = require('./lock-review.cjs')
const npm = resolve(process.argv[2])
const dir = mkdtempSync(join(tmpdir(), 'lock-control-'))
after(() => rmSync(dir, {recursive:true,force:true}))
async function sample(edit) {
  const root = {name:'fixture',version:'1.0.0',dependencies:{alpha:'1.0.0',beta:'1.0.0'}}
  const a = {version:'1.0.0',integrity:'sha512-AAAA'}
  const rows = {'':structuredClone(root),'node_modules/alpha':a,'node_modules/beta':{...a}}
  edit?.(root,rows,a)
  writeFileSync(join(dir,'package.json'), JSON.stringify(root))
  writeFileSync(join(dir,'package-lock.json'), JSON.stringify({lockfileVersion:3,packages:rows}))
  return inspect(npm,dir)
}
test('matching metadata and absent optional peer',async()=>{
  const {stats:s} = await sample((r,p,a)=>{
    a.peerDependencies = {extra:'1'}
    a.peerDependenciesMeta = {extra:{optional:true}}
  })
  assert.deepEqual([s.paths,s.rootDrift,s.invalid,s.noIntegrity],[2,0,0,0])
})
test('stale root declaration',async()=>{
  assert.equal((await sample((r,p)=>delete p[''].dependencies.beta)).stats.rootDrift,1)
})
test('locked version outside range',async()=>{
  assert.equal((await sample((r,p,a)=>a.version='2.0.0')).stats.invalid,1)
})
test('unsatisfied peer',async()=>{
  assert.equal((await sample((r,p,a)=>a.peerDependencies={beta:'2'})).stats.peerInvalid,1)
})
test('missing integrity, bundled exception and lifecycle flag',async()=>{
  const {stats:s} = await sample((r,p,a)=>{
    delete a.integrity
    a.hasInstallScript = true
    p['node_modules/beta'] = {version:'1.0.0',inBundle:true}
  })
  assert.deepEqual([s.noIntegrity,s.bundledWithoutIntegrity,s.installFlags],[1,1,1])
})
test('engine mismatch only skipped for excluded optional target',async()=>{
  const {stats:s} = await sample((r,p,a)=>{
    a.engines = {node:'<1'}
    Object.assign(p['node_modules/beta'],{engines:a.engines,optional:true,os:['!'+process.platform]})
  })
  assert.deepEqual([s.engineMismatch,s.skippedEngine],[1,1])
})
test('multiple versions, changed paths and planned overlap',async()=>{
  const before = await sample()
  const after = await sample((r,p,a)=>{
    a.dependencies={beta:'2'}
    p['node_modules/alpha/node_modules/beta']={version:'2.0.0',integrity:'sha512-AAAA'}
    r.dependencies.alpha = p[''].dependencies.alpha = a.version = '1.0.1'
  })
  const d = compare(before,after,['alpha','beta','alpha'])
  assert.deepEqual([d.added,d.removed,d.changed,d.selected[0],d.overlap[0],d.after.multiVersion],[1,0,1,2,1,1])
  assert.equal(compare(after,before).removed,1)
})
test('reject linked entries',async()=>{
  await assert.rejects(sample((r,p,a)=>a.link=true),/unsupported/)
})
