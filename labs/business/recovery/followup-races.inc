
// Gate only the completion of native cryptographic decryption, preserving its real outcome.
const reproduce=mode==='replay'
async function ready(tab,n){
  for(let i=0;i<2500 && tab.pending.length<n;i++)
    await new Promise(r=>setTimeout(r,2))
  assert.equal(tab.pending.length,n)
}
test('two submits without visibility change: older wrong reply after newer success',async()=>{
  const d=await seeded(),t=d.open(true)
  const older=t.unlock('fixture-wrong')
  await ready(t,1)
  const newer=t.unlock()
  await ready(t,2)
  t.pending[1].resolve()
  await newer
  assert.ok(visible(t)&&t.form.hidden)
  t.pending[0].resolve()
  await older
  assert.deepEqual([visible(t),t.form.hidden],reproduce&&!currentGuard?[false,true]:[true,true])
})
test('two submits without visibility change: older success after newer wrong reply',async()=>{
  const d=await seeded(),t=d.open(true)
  const older=t.unlock()
  await ready(t,1)
  const newer=t.unlock('fixture-wrong')
  await ready(t,2)
  t.pending[1].resolve()
  await newer
  assert.ok(!visible(t)&&!t.form.hidden)
  t.pending[0].resolve()
  await older
  assert.deepEqual([visible(t),t.form.hidden],reproduce&&!currentGuard?[true,true]:[false,false])
})
test('older failed decrypt completion cannot erase freshly typed input',async()=>{
  const d=await seeded(),t=d.open(true)
  const pending=t.unlock('fixture-wrong')
  await ready(t,1)
  t.input.value='fixture-new-input'
  t.pending[0].resolve()
  await pending
  assert.equal(t.input.value,reproduce?'':'fixture-new-input')
})
