
// Append to QA11 only in an isolated, temporary copy. No media input or TSX execution.
const strict = process.env.QA_STRICT === '1'
const currentID = 'b2d0c06c20eebef0f55dd3c805c4e9b086f5b438'
const selected = readInventory(load('current'), currentID)
const omitted = paths.filter(p => !selected.has(p))
const included = paths.filter(p => selected.has(p))
function checkPlan(files) {
  if (files.size !== 52 || omitted.length !== 1) throw Error('scope')
  for (const [p,id] of files) {
    if (omitted.includes(p) || donor.get(p) !== id) throw Error('unexpected')
  }
  for (const [p,id] of main) if (files.get(p) !== id) throw Error('baseline')
  for (const p of included) if (files.get(p) !== base.get(p)) throw Error('image')
}
test('selected exact restoration and legacy coverage',()=>{
  checkPlan(selected)
  assert.equal(included.length,44)
  assert.equal(new Set(included.map(p=>selected.get(p))).size,40)
  assert.equal(aliases.length,4)
  assert.ok(aliases.every(p=>selected.has(p) && selected.get(p)===selected.get(p.replace('gatari','monogatari'))))
  assert.ok(icons.length===2 && icons.every(p=>included.includes(p)))
})
test('selected reject count-preserving substitutions, extra entry and source drift',()=>{
  const swap = new Map(selected)
  swap.delete(aliases[0])
  swap.set(omitted[0], donor.get(omitted[0]))
  assert.throws(()=>checkPlan(swap),/unexpected/)
  assert.throws(()=>checkPlan(donor),/scope/)
  assert.throws(()=>checkPlan(new Map(selected).set(included[0],'0'.repeat(40))),/unexpected/)
  assert.throws(()=>readInventory(load('main'),currentID),/mismatch/)
})
test('selected two static references to the excluded path, no local error handler',()=>{
  const read = (file,id)=>{
    const bytes=readFileSync(resolve(publicDir,'../app',file))
    if(gitId('blob',bytes)!==id) throw Error('component drift')
    return bytes.toString()
  }
  const garage=read('garage.tsx','f5d2a57e6f26a0d4d3ba72342cf572f0492aa460')
  const album=read('collection.tsx','39c4cce66871c544993fd48e105e9f9482f10e9c')
  const page=read('page.tsx','4a1f3a4f19e3e59cd634652483bf217af9b34d15')
  assert.ok(page.includes('<Garage ') && page.includes('extras={<GarageExtras '))
  assert.ok(garage.includes('Real(true)') && garage.includes('tab===5&&extras'))
  assert.ok(album.includes('group===3&&<img'))
  let unresolved = 0
  for (const component of [garage,album]){
    const matches=[...component.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"[^>]*>/g)]
      .filter(m=>m[1]===omitted[0])
    unresolved += matches.filter(m=>!(/\bonError\b/.test(m[0]))).length
  }
  assert.equal(unresolved,strict ? 0 : 2)
})
test('selected covered paths after a cold start, disconnect and reconnect',async()=>{
  const visit = await profile(selected)
  const online = {...full,ok:44}
  assert.deepEqual(await visit(selected,included),online)
  assert.deepEqual(await visit(selected,included,true),{...warm,missing:16})
  assert.deepEqual(await visit(selected,included),{...online,hits:28})
})
test('selected excluded path misses even after a synthetic full prime',async()=>{
  const visit = await profile(donor)
  assert.deepEqual(await visit(donor),full)
  const miss={...cold,missing:1}
  assert.deepEqual(await visit(selected,omitted),miss)
  assert.deepEqual(await visit(selected,omitted,true),miss)
  assert.deepEqual(await visit(selected),{...full,ok:44,missing:1,hits:28})
})
test('selected warm metadata rollback can mask absence, fresh rollback exposes it',async()=>{
  const visit = await profile(selected)
  await visit(selected)
  assert.deepEqual(await visit(main),warm)
  assert.deepEqual(await (await profile(main))(main),cold)
  assert.deepEqual(await visit(selected,included),{...full,ok:44,hits:28})
  assert.equal(treeId(selected),currentID)
})
test('selected compare literal instruction list without executing it',()=>{
  const bytes = readFileSync(resolve(folder,'instructions.md'))
  if(gitId('blob',bytes)!=='3628dc11360d7190d56fbd1c8368a86fe18a7297') throw Error('instruction drift')
  const commands = bytes.toString().split('\n').filter(l=>l.startsWith('git checkout 960229f6 -- '))
  assert.equal(commands.length,1)
  const list = commands[0].trim().split(/\s+/).slice(4)
  assert.equal(new Set(list).size,list.length)
  const declared = list.map(s=>{
    if(!s.startsWith('sites-v23/public/')) throw Error('scope drift')
    return s.slice('sites-v23/public'.length)
  })
  assert.ok(included.every(p=>declared.includes(p)))
  const extra = declared.filter(p=>!selected.has(p))
  assert.ok(extra.every(p=>omitted.includes(p)))
  assert.equal(extra.length,strict ? 0 : 1)
})
