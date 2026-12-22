
// Residual QA06 controls on the changed implementation plus one cross-context event case.
const known=mode==='replay'
test('cache has HTML but not script',async()=>{
  const d=device()
  d.dropScript=true
  await d.install()
  assert.equal(await d.navigate(),503)
  assert.equal(await d.save(),known)
})
for(const fast of [false,true])test('background during unlock, early return='+fast,async()=>{
  const d=await seeded(),t=d.open()
  const pending=t.unlock()
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(!visible(t) && !t.form.hidden)
  t.visibility(true)
  if(fast)t.visibility(false)
  await pending
  const whilePending=visible(t)
  if(!fast)t.visibility(false)
  assert.deepEqual([whilePending,visible(t),t.form.hidden],[known,known,known])
})
test('completed unlock relocks normally',async()=>{
  const d=await seeded(),t=d.open()
  await t.unlock()
  assert.ok(visible(t))
  t.visibility(true)
  t.visibility(false)
  assert.ok(!visible(t) && !t.form.hidden)
})
test('removal from another writer invalidates pending request',async()=>{
  const d=await seeded(),pause=d.pauseNext()
  const saving=d.save(true,3,1)
  await pause.entered
  erase(d)
  pause.resume()
  assert.equal(await saving,false)
  assert.equal(d.local.size,0)
})
test('two queued writes in one writer stop after removal',async()=>{
  const d=await seeded(),pause=d.pauseNext()
  const first=d.save(true,3),second=d.save(true,4)
  await pause.entered
  erase(d)
  pause.resume()
  assert.deepEqual(await Promise.all([first,second]),[false,false])
  assert.equal(d.local.size,0)
})
