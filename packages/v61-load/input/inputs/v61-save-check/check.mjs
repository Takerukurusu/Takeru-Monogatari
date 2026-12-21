import test from "node:test"
import assert from "node:assert/strict"
import {lab} from "./fixture.mjs"

async function interleave(hold){
  const m=lab(), a=await m.client()
  m.io.hold=hold
  // B reads A's committed revision and completes a different task before A's response.
  m.io.after=()=>m.write([m.make("c",{status:2})])
  await a.save(a.plan(["a"]))
  return {m,a}
}
if(process.env.CONTROL==="1"){
  test("original #70: reproduce combined credit and cross-batch undo",async()=>{
    const {a}=await interleave(true)
    assert.match(a.fx.at(-1),/530 EXP/)
    assert.deepEqual(a.undo,{rev:2,source:0})
    await a.reverse()
    assert.equal(a.gain(),0)
  })
}else{
  for(const same of [true,false]){
    test("foreign tail: retain both commits, no false reward or undo, same timestamp="+same,async()=>{
      const {m,a}=await interleave(same)
      assert.equal(a.gain(),530)
      assert.equal(a.undo,null)
      assert.ok(!a.fx.some(Boolean))
      assert.match(a.toasts.at(-1),/其他更新/)
      await a.reverse()
      assert.equal(m.io.posts,1)
      assert.equal((await m.log()).length,2)
    })
  }
  test("exact two-task completion produces one reversible batch",async()=>{
    const m=lab(),a=await m.client()
    await a.save(a.plan(["a","b"]))
    assert.equal(a.gain(),110)
    assert.deepEqual(a.undo,{rev:2,source:0})
    await a.reverse()
    assert.equal(a.gain(),0)
    assert.equal(a.log.length,3)
    assert.deepEqual(a.log[2].snap,[])
    assert.equal(a.undo,null)
    await a.reverse()
    assert.equal(m.io.posts,2)
  })
  test("server rejects a partial version inside a batch",async()=>{
    const m=lab(),a=await m.client()
    await a.save(a.plan(["a","b"]))
    await assert.rejects(m.server.recover(m.owner,2,"version",1),/invalid/)
    assert.equal((await m.log()).length,2)
  })
  test("equal previous timestamp suppresses an unusable shortcut",async()=>{
    const m=lab()
    m.io.hold=true
    await m.write([m.make("a",{status:2})])
    const b=await m.client()
    await b.save(b.plan(["b"]))
    assert.equal(b.undo,null)
    assert.equal(b.gain(),110)
  })
  test("same revision race has exactly one winner and one conflict",async()=>{
    const m=lab(),a=await m.client(),b=await m.client()
    await Promise.all([a.save(a.plan(["a","b"])),b.save(b.plan(["a","b"]))])
    assert.deepEqual([a.err,b.err].sort(),["","conflict"])
    assert.equal((await m.log()).length,2)
    const loser=a.err?a:b
    await loser.save(loser.plan(["a"]))
    assert.equal(m.io.posts,2)
    assert.equal((await m.client()).gain(),110)
  })
  test("stale undo after second writer cannot overwrite another revision",async()=>{
    const m=lab(),a=await m.client()
    await a.save(a.plan(["a"]))
    const b=await m.client()
    await b.save(b.plan(["c"]))
    await a.reverse()
    assert.match(a.toasts.at(-1),/未确认/)
    assert.equal(a.undo,null)
    assert.equal((await m.client()).gain(),530)
    assert.equal((await m.log()).length,2)
  })
  test("double click and double undo each send only once",async()=>{
    const m=lab(),a=await m.client(),items=a.plan(["a"])
    await Promise.all([a.save(items),a.save(items)])
    assert.equal(m.io.posts,1)
    await Promise.all([a.reverse(),a.reverse()])
    assert.equal(m.io.posts,2)
    assert.equal((await m.client()).gain(),0)
  })
  for(const fault of ["timeout","before"]){
    test(fault+": no automatic retry, manual review before retry",async()=>{
      const m=lab(),a=await m.client(),items=a.plan(["a"])
      m.io.fault=fault
      await a.save(items)
      assert.equal(a.err,"network")
      assert.equal(a.saving.current,false)
      assert.equal(a.busy,false)
      await a.save(items)
      assert.equal(m.io.posts,1)
      assert.equal((await m.log()).length,0)
      await a.check()
      assert.equal(a.err,"review")
      assert.equal(m.io.gets,1)
      await a.save(items)
      assert.equal(a.gain(),30)
      assert.equal(m.io.posts,2)
    })
  }
  for(const fault of ["after","short","wrong"]){
    test(fault+": committed but unconfirmed, read-only check blocks duplicate submission",async()=>{
      const m=lab(),a=await m.client(),items=a.plan(["a","b"])
      m.io.fault=fault
      await a.save(items)
      assert.equal(a.err,"network")
      assert.equal(a.undo,null)
      await a.check()
      assert.match(a.receipt,/版本已变化/)
      await a.save(items)
      assert.equal(m.io.posts,1)
      assert.equal(m.io.gets,1)
      assert.equal((await m.client()).gain(),110)
    })
  }
  test("atomic storage error leaves no rows",async()=>{
    const m=lab(),a=await m.client()
    m.io.fail=true
    await a.save(a.plan(["a","b"]))
    assert.equal(a.err,"storage")
    assert.equal((await m.log()).length,0)
    assert.equal(a.undo,null)
  })
  test("repeated settlement on a newer revision adds no XP",async()=>{
    const m=lab(),a=await m.client(),items=a.plan(["a"])
    await a.save(items)
    await m.write(items)
    assert.deepEqual((await m.log()).map(e=>e.award),[30,0])
    assert.equal((await m.client()).gain(),30)
  })
  test("mixed recurring and ordinary tasks undo together",async()=>{
    const m=lab(),a=await m.client()
    await a.save(a.plan(["daily","a"]))
    assert.equal(a.gain(),30)
    assert.deepEqual(a.log.map(e=>e.award),[0,30])
    await a.reverse()
    assert.equal(a.gain(),0)
    assert.ok(m.restore(a.log).all.every(t=>t.status===0))
  })
  for(const op of ["archive","delay"]){
    test(op+": no settlement, reversible as one operation",async()=>{
      const m=lab(),a=await m.client()
      await a.save(a.plan(["a","b"],op,"2032-06-20"))
      assert.equal(a.gain(),0)
      assert.ok(a.log.every(e=>op==="archive"?e.task.arch:e.task.date==="2032-06-20"))
      await a.reverse()
      assert.deepEqual(m.restore(a.log).all,m.seed)
    })
  }
  test("60 accepted, 61 rejected with no partial commit",async()=>{
    const m=lab()
    const rows=Array.from({length:61},(_,i)=>m.make("case-"+i,{status:2}))
    await assert.rejects(m.write(rows),/invalid/)
    assert.equal((await m.log()).length,0)
    assert.equal((await m.write(rows.slice(0,60))).length,60)
  })
  test("duplicate ID invalidates the whole request",async()=>{
    const m=lab()
    await assert.rejects(m.write([m.make("a"),m.make("a")]),/invalid/)
    assert.equal((await m.log()).length,0)
  })
  test("lost undo response is never retried automatically",async()=>{
    const m=lab(),a=await m.client()
    await a.save(a.plan(["b"]))
    m.io.fault="after"
    await a.reverse()
    await a.reverse()
    assert.equal(m.io.posts,2)
    assert.equal((await m.client()).gain(),0)
    assert.match(a.toasts.at(-1),/未确认/)
  })
}
