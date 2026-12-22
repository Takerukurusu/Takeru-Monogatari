// Offline model of cross-version reader resource mixing.
// Only the pinned public worker code is executed. All HTTP bodies are fictional.
// SW63=/path/to/pinned/mou-sw.js node --test this-file
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(process.env.SW63)
assert.equal(createHash('sha1').update('blob ' + source.length + '\0').update(source).digest('hex'),
  'db18831a101c737e9fc06bf2a39f02954b9a2be6')
const paths = ['/reader.html','/reader.js']
const origin = 'https://fixture.invalid'
const name = 'mou-art-takeru-monogatari-v63-1'
const body = (version, path) => 'fictional-' + version + path
const mime = p => p.endsWith('.js') ? 'application/javascript' : 'text/html'
const digest = value => createHash('sha256').update(value).digest('hex')
const pinPair = version => Object.fromEntries(paths.map(p=>[p,digest(body(version,p))]))
const expected = pinPair('new')

function fixture() {
  const handlers = {}, stores = new Map()
  const responseVersion = new Map(paths.map(p=>[p,'new']))
  const state = { offline: false, claimed: false, skipped: false }
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async key => stores.delete(key),
    open: async key => {
      if (!stores.has(key)) stores.set(key,new Map())
      const cache = stores.get(key)
      return { match: async p=>cache.get(p)?.clone(), put: async(p,r)=>cache.set(p,r.clone()) }
    },
  }
  async function fetchMock(request) {
    const url = new URL(typeof request==='string'?request:request.url,origin)
    assert.equal(url.origin,origin)
    assert.ok(paths.includes(url.pathname)||url.pathname==='/')
    if(state.offline)throw Error('fictional offline')
    return new Response(body(responseVersion.get(url.pathname)??'new',url.pathname),{
      headers:{'Content-Type':mime(url.pathname),'Cache-Control':url.pathname==='/'?'private, no-store':'public'},
    })
  }
  const self = {addEventListener:(k,v)=>handlers[k]=v,skipWaiting:async()=>{state.skipped=true},
    clients:{claim:async()=>{state.claimed=true}}}
  runInNewContext(source.toString('utf8'),{URL,Response,self,location:{origin},caches,fetch:fetchMock},
    {timeout:1000,codeGeneration:{strings:false,wasm:false}})
  const event=async name=>{let p;handlers[name]({waitUntil:v=>{p=v}});assert.ok(p);await p}
  const get=async(path,mode='same-origin')=>{
    let p
    handlers.fetch({request:{method:'GET',mode,url:origin+path},respondWith:v=>{p=v}})
    assert.ok(p);return await p
  }
  const activate=async()=>{await event('install');await event('activate');assert.ok(state.skipped&&state.claimed)}
  const pair=async()=>{
    state.offline=true
    const html=await get('/','navigate'),js=await get('/reader.js')
    return {status:html.status, bodies:{'/reader.html':await html.text(),'/reader.js':await js.text()}}
  }
  return {state,stores,responseVersion,activate,pair,get}
}
// Proposed acceptance oracle only: content identity, not a product implementation.
// Require both independently pinned resource digests, not just MIME or presence.
const matchesPinnedPair = pair => pair?.status===200 && paths.every(p=>
  typeof pair.bodies?.[p]==='string' && digest(pair.bodies[p])===expected[p])

test('control: current worker serves a coherent fictional new pair when responses agree',async()=>{
  const f=fixture();await f.activate()
  const pair=await f.pair()
  assert.equal(pair.status,200)
  assert.equal(matchesPinnedPair(pair),true)
})
for (const stale of paths) {
  test('negative control: install accepts a valid MIME stale version of '+stale,async()=>{
    const f=fixture();f.responseVersion.set(stale,'old');await f.activate()
    const pair=await f.pair()
    assert.equal(pair.status,200)
    assert.equal(pair.bodies[stale],body('old',stale))
    assert.equal(pair.bodies[paths.find(p=>p!==stale)],body('new',paths.find(p=>p!==stale)))
    assert.equal(matchesPinnedPair(pair),false)
  })
}
test('negative control: after single-entry eviction, runtime fetch can fill with stale script',async()=>{
  const f=fixture();await f.activate()
  assert.equal(matchesPinnedPair(await f.pair()),true)
  f.state.offline=false
  f.stores.get(name).delete('/reader.js')
  f.responseVersion.set('/reader.js','old')
  assert.equal((await f.get('/reader.js')).status,200)
  const mixed=await f.pair()
  assert.equal(mixed.status,200)
  assert.equal(mixed.bodies['/reader.js'],body('old','/reader.js'))
  assert.equal(matchesPinnedPair(mixed),false)
})
test('acceptance oracle rejects both stale, corrupted or unsuccessful pairs',()=>{
  const coherent={status:200,bodies:Object.fromEntries(paths.map(p=>[p,body('new',p)]))}
  assert.equal(matchesPinnedPair(coherent),true)
  assert.equal(matchesPinnedPair({...coherent,status:503}),false)
  assert.equal(matchesPinnedPair({status:200,bodies:{'/reader.html':body('new','/reader.html')}}),false)
  assert.equal(matchesPinnedPair(null),false)
  assert.equal(matchesPinnedPair({status:200,bodies:Object.fromEntries(paths.map(p=>[p,body('old',p)]))}),false)
  assert.equal(matchesPinnedPair({status:200,bodies:{...coherent.bodies,'/reader.js':'fictional malformed content'}}),false)
})
