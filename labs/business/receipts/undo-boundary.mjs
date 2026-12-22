// Node 24. Reuse the isolated #71 fixture with pinned page variants.
// Only fake records, in-memory transactions and an injected transport.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import test from 'node:test'

const [file,variant,mode='strict',...extra]=process.argv.slice(2)
assert.ok(['main','qa04'].includes(variant)&&['strict','replay'].includes(mode)&&!extra.length)
const main=variant==='main'
const historical=mode==='replay'
const fixture=readFileSync(file,'utf8')
assert.equal(createHash('sha256').update(fixture).digest('hex'),
  '31dc520519bdbc791cb88e2fdff4276561284a6434f0e97c2690679cd280d910')
const page=main?'cf95d768e37ad3aacd3e36bf0ec99126c96b3cc90a4851f428b8fc81d4147837':
  '2223b4aac992ba456720dba7c3b87316f5926dcb8da4d80648b87857e8d6a225'
assert.ok(!process.env.CONTROL)
// Update only the expected page digest and expose two more existing pure functions.
// The actual write, restore, rewind, POST and client functions remain unchanged.
const adapted=fixture
  .replace('9295a5ad696fdb0e93a1c77838fa42b3fb64ec9d25bd2c8b3307d2956de411ef',page)
  .replace('restore,rewind,recurring','restore,rewind,lastAward,recurring')
  .replace('restore:d.restore,seed','restore:d.restore,rewind:d.rewind,last:d.lastAward,seed')
const {lab}=await import('data:text/javascript;base64,'+Buffer.from(adapted).toString('base64'))
const total=rows=>rows.reduce((n,r)=>n+(r.award||0),0)
const gain=(m,rows)=>m.restore(rows).exp-m.restore([]).exp
const done=(m,id)=>m.make(id,{status:2})
const undo=(m,rev)=>m.server.recover(m.owner,rev,'undo',null)

test('control: a single two-item batch reverses together',async()=>{
  const m=lab()
  await m.write([done(m,'a'),done(m,'c')])
  assert.equal(total(m.last(await m.log())),530)
  assert.equal(gain(m,await undo(m,2)),0)
})
test('control: stale manual confirmation cannot erase a later revision',async()=>{
  const m=lab()
  await m.write([done(m,'a')])
  await m.write([done(m,'c')])
  await assert.rejects(undo(m,1),/conflict/)
  assert.equal(gain(m,await m.log()),530)
})
test('control: lost acknowledgement and second writer, no blind retry',async()=>{
  const m=lab(),a=await m.client()
  m.io.fault='after'
  await a.save(a.plan(['a']))
  assert.equal(a.err,'network')
  await m.write([done(m,'c')])
  await a.check()
  assert.ok(a.receipt)
  await a.save(a.plan(['a']))
  assert.deepEqual([m.io.posts,m.io.gets,(await m.log()).length],[1,1,2])
  assert.equal(gain(m,await m.log()),530)
})
for(const same of [false,true]){
  const gap=same?'0ms':'1ms'
  test('manual undo scope across two commits, '+gap,async()=>{
    const m=lab()
    m.io.hold=same
    await m.write([done(m,'a')])
    await m.write([done(m,'c')])
    const log=await m.log()
    assert.equal(log[0].stamp===log[1].stamp,same)
    const preview=m.last(log)
    const result=await undo(m,2)
    assert.equal(result.length,3)
    assert.ok(result[2].snap)
    assert.deepEqual([preview.length,total(preview),gain(m,result)],
      historical&&same?[2,530,0]:[1,500,30])
  })
  test('quick undo and animation across two commits, '+gap,async()=>{
    const m=lab(),a=await m.client()
    m.io.hold=same
    m.io.after=()=>m.write([done(m,'c')])
    await a.save(a.plan(['a']))
    assert.equal(a.gain(),530)
    const combined=a.fx.some(s=>s.includes('530 EXP'))
    const offered=!!a.undo
    await a.reverse()
    const observed=[combined,offered,m.io.posts,gain(m,await m.log())]
    assert.deepEqual(observed,historical&&main?[true,same,same?2:1,same?0:530]:[false,false,1,530])
  })
}
test('control: duplicate ID in a synthetic old log is credited once',()=>{
  const m=lab(),row={task:done(m,'a'),award:30,stamp:'2032-04-01T00:00:00.000Z'}
  assert.equal(gain(m,[row,{...row}]),30)
})
for(const tied of [false,true]){
  test('old log: preview must match the actual deduction, tied='+tied,()=>{
    const m=lab(),row={task:done(m,'a'),award:30,stamp:'2032-04-01T00:00:00.000Z'}
    const rows=[row,{...row,stamp:tied?row.stamp:'2032-04-02T00:00:00.000Z'}]
    const preview=total(m.last(rows))
    const delta=gain(m,rows)-gain(m,m.rewind(rows))
    if(historical)assert.deepEqual([preview,delta],tied?[60,30]:[30,0])
    else assert.equal(preview,delta)
  })
}

test('evidence: tied independent commits and a single batch have identical event rows',async()=>{
  const one=lab(),two=lab()
  one.io.hold=two.io.hold=true
  await one.write([done(one,'a'),done(one,'c')])
  await two.write([done(two,'a')])
  await two.write([done(two,'c')])
  assert.deepEqual(await one.log(),await two.log())
  await assert.rejects(two.server.recover(two.owner,2,'version',1),/invalid/)
  assert.equal(gain(two,await two.log()),530)
})
test('control: a second writer invalidates a stale quick undo',async()=>{
  const m=lab(),a=await m.client()
  await a.save(a.plan(['a']))
  assert.deepEqual(a.undo,{rev:1,source:0})
  await m.write([done(m,'c')])
  await a.reverse()
  assert.equal(a.undo,null)
  assert.equal(m.io.posts,2)
  assert.equal(gain(m,await m.log()),530)
  assert.equal((await m.log()).length,2)
})
