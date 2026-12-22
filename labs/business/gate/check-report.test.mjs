// Existing runner, invented files only. No candidate suite is executed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {assess} from './check-report.mjs'

const gate=resolve(process.env.QA_GATE)
assert.equal(createHash('sha256').update(readFileSync(gate)).digest('hex'),
  '628d5259b0ad54800870f25ad25a85508ef8c415649f3968547e313b9b038817')
const {runGate,discoverTests}=await import(pathToFileURL(gate))
const root=mkdtempSync(join(tmpdir(),'qa-gate-'))
const write=(name,src)=>writeFileSync(join(root,name),src)
const suite=()=>discoverTests(root).map(path=>path.slice(root.length+1))
const run=opts=>({dir:root,...runGate({dir:root,...opts})})
const check=(report,expected=suite())=>assess(report,root,expected)
try{
  write('ts-resolve-hook.mjs','export {}')
  for(const name of ['one','two'])write('test_'+name+'.mjs',"import test from 'node:test';test('synthetic',()=>{})")
  const names=suite()
  const good=run()
  await test('complete clean file evidence',()=>assert.deepEqual(check(good),[]))
  await test('valid filtered success is incomplete for the full inventory',()=>{
    const few=run({only:'one'})
    assert.equal(few.summary.failed,0)
    assert.ok(check(few).includes('incomplete'))
  })
  await test('same count but repeated path',()=>{
    const copy=structuredClone(good)
    copy.results[1]=copy.results[0]
    assert.ok(check(copy).includes('unexpected-or-duplicate'))
  })
  await test('unrelated root and mismatched totals',()=>{
    assert.ok(check({...good,dir:'other'}).length)
    assert.ok(check({...good,summary:{...good.summary,passed:1}}).includes('counts'))
  })
  await test('counter missing or displaced by diagnostic output',()=>{
    const copy=structuredClone(good)
    copy.results[0].tail='synthetic'
    assert.ok(check(copy).includes('unverified-tail'))
  })
  await test('native timeout remains a rejection',()=>{
    write('test_slow.mjs','setTimeout(()=>{},5000)')
    const r=run({only:'slow',timeoutMs:120})
    assert.equal(r.results[0].timedOut,true)
    assert.ok(check(r,['test_slow.mjs']).includes('exit'))
    rmSync(join(root,'test_slow.mjs'))
  })
  for(const [label,method] of [['skipped','skip'],['todo','todo']]){
    await test(label+' file can exit successfully and must be flagged',()=>{
      write(names[1],"import test from 'node:test';test."+method+"('deferred',()=>{})")
      const report=run()
      assert.equal(report.summary.passed,2)
      assert.deepEqual(check(report),[label])
    })
  }
  await test('nonzero cancellation and failure contradict an exit-only pass',()=>{
    for(const kind of ['fail','cancelled']){
      const copy=structuredClone(good)
      copy.results[0].tail=copy.results[0].tail.replace(kind+' 0',kind+' 1')
      assert.deepEqual(check(copy),[kind])
    }
  })
  await test('duplicate counter is inconclusive',()=>{
    const copy=structuredClone(good)
    copy.results[0].tail+='\n# skipped 0'
    assert.deepEqual(check(copy),['unverified-tail'])
  })
  await test('empty inventory is never accepted',()=>{
    assert.ok(check({dir:root,results:[],summary:{total:0,passed:0,failed:0}},[]).includes('inventory'))
  })
}finally{rmSync(root,{recursive:true,force:true})}
