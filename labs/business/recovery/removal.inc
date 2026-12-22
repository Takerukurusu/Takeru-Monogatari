
// Appended to the pinned QA06 fixture only. No original QA06 tests are registered.
const replay = mode === 'replay'
const actions = [...vault.matchAll(/<button onClick=\{(\(\)=>\{localStorage\.removeItem\(key\);Z\(""\)\})\}>/g)]
assert.equal(actions.length, 1)
const removeAction = actions[0][1]
async function seeded(){
  const d = device()
  await d.install()
  assert.equal(await d.save(),true)
  assert.equal(d.local.size,1)
  return d
}
function revision(d){
  assert.equal(d.local.size,1)
  return Number(JSON.parse([...d.local.values()][0]).when.split('REV ')[1])
}
function erase(d,t){
  const [[key,oldValue]] = d.local
  d.remove()
  t?.notify({key,oldValue,newValue:null})
}
const visible = t => t.output.textContent.includes(marker)
test('idle removal leaves a fresh reader empty, explicit recreation works',async()=>{
  const d = await seeded()
  erase(d)
  const t = d.open()
  assert.ok(t.form.hidden && !visible(t))
  assert.ok(await d.save(true,3))
  assert.equal(revision(d),3)
  const reopened = d.open()
  await reopened.unlock()
  assert.ok(visible(reopened))
})
test('failed pending update does not recreate removed storage',async()=>{
  const d = await seeded(), pause = d.pauseNext()
  const saving = d.save(true,3)
  await pause.entered
  erase(d)
  d.full = true
  pause.resume()
  assert.equal(await saving,false)
  assert.equal(d.local.size,0)
  assert.equal(d.updates,1)
})
test('remove while updating, then release the delayed cache response',async()=>{
  const d = await seeded(), pause = d.pauseNext()
  const saving = d.save(true,3)
  await pause.entered
  erase(d)
  pause.resume()
  const reported = await saving
  const t = d.open()
  if (!t.form.hidden) await t.unlock()
  assert.deepEqual([reported,d.local.size,visible(t),d.updates],
    replay ? [true,1,true,2] : [false,0,false,1])
})
test('two writers sharing storage, older update finishes last',async()=>{
  const d = await seeded(), pause = d.pauseNext()
  const older = d.save(true,3)
  await pause.entered
  assert.ok(await d.save(true,4))
  assert.equal(revision(d),4)
  pause.resume()
  const reported = await older
  assert.deepEqual([revision(d),reported], replay ? [3,true] : [4,false])
})
test('other visible reader receives a removal event',async()=>{
  const d = await seeded(), t = d.open()
  await t.unlock()
  assert.ok(visible(t))
  erase(d,t)
  assert.equal(t.input.value.length,0)
  const remained = visible(t)
  t.visibility(true)
  t.visibility(false)
  assert.ok(!visible(t))
  assert.equal(remained,replay)
})
test('removal delivered while another reader is opening',async()=>{
  const d = await seeded(), t = d.open()
  const opening = t.unlock()
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(!visible(t) && !t.form.hidden)
  erase(d,t)
  await opening
  assert.equal(t.input.value.length,0)
  assert.equal(d.local.size,0)
  assert.equal(visible(t),replay)
})
test('remove on the next turn without delaying cache access',async()=>{
  const d = await seeded()
  const saving = d.save(true,3)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(d.updates,1)
  assert.equal(revision(d),2)
  erase(d)
  const reported = await saving
  const restored = d.local.size === 1
  if (restored) assert.equal(revision(d),3)
  // A second removal after all writes settle should leave storage empty.
  if (restored) erase(d)
  assert.ok(d.open().form.hidden)
  assert.deepEqual([restored,reported],[replay,replay])
})
