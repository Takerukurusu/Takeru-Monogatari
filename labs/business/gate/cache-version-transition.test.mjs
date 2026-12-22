// Two exact worker sources, a shared fictional profile and controlled network.
// No browser, real cache, app data, service registration or external requests.
// SW62=/path/old/mou-sw.js SW63=/path/new/mou-sw.js node --test this-file
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const readPinned = (env, expected) => {
  assert.ok(process.env[env], 'missing ' + env)
  const bytes = readFileSync(process.env[env])
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
  assert.equal(blob, expected)
  return bytes.toString('utf8')
}
const sources = {
  old: readPinned('SW62', 'b97c3318ef4c07734f1fea0cab97f323eb538e9b'),
  next: readPinned('SW63', 'db18831a101c737e9fc06bf2a39f02954b9a2be6'),
}
const names = {
  old: 'mou-art-takeru-monogatari-v62-assets1',
  next: 'mou-art-takeru-monogatari-v63-1',
}
const reader = ['/reader.html', '/reader.js']
const origin = 'https://fixture.invalid'
const label = (version, path) => 'fictional-' + version + path

function profile() {
  const stores = new Map([['unrelated', new Map([['/fixture', new Response('keep')]])]])
  const net = { version: 'old', offline: false, unavailable: new Set(), requests: [] }
  let active
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async key => stores.delete(key),
    open: async key => {
      if (!stores.has(key)) stores.set(key, new Map())
      const store = stores.get(key)
      return {
        match: async path => store.get(path)?.clone(),
        put: async (path, response) => { store.set(path, response.clone()) },
      }
    },
  }
  async function fetchMock(request) {
    const url = new URL(typeof request === 'string' ? request : request.url, origin)
    assert.equal(url.origin, origin)
    // Strictly constrain the offline model to its two resources and root.
    assert.ok(['/'].concat(reader).includes(url.pathname))
    net.requests.push([net.version, url.pathname])
    if (net.offline || net.unavailable.has(url.pathname)) throw Error('fictional unavailable')
    return new Response(label(net.version, url.pathname), {
      headers: { 'Content-Type': url.pathname.endsWith('.js') ? 'application/javascript' : 'text/html',
        'Cache-Control': url.pathname === '/' ? 'private, no-store' : 'public' },
    })
  }
  function worker(version) {
    const events = {}, lifecycle = { skipped: false, claimed: false }
    const self = {
      addEventListener: (name, fn) => { events[name] = fn },
      skipWaiting: async () => { lifecycle.skipped = true },
      clients: { claim: async () => { lifecycle.claimed = true } },
    }
    runInNewContext(sources[version], { URL, Response, self, location: { origin }, caches, fetch: fetchMock },
      { timeout: 1000, codeGeneration: { strings: false, wasm: false } })
    const event = async name => {
      let pending
      events[name]({ waitUntil: value => { pending = value } })
      assert.ok(pending)
      await pending
    }
    const get = async (path, mode = 'same-origin') => {
      let pending
      const request = { url: origin + path, method: 'GET', mode }
      events.fetch({ request, respondWith: value => { pending = value } })
      assert.ok(pending, 'expected interception for fixture path')
      return await pending
    }
    return { event, get, lifecycle }
  }
  async function install(version, unavailable = []) {
    net.version = version
    net.offline = false
    net.unavailable = new Set(unavailable)
    const candidate = worker(version)
    await candidate.event('install')
    return candidate
  }
  async function activate(candidate) {
    await candidate.event('activate')
    active = candidate
  }
  async function warm(version) {
    const candidate = await install(version)
    await activate(candidate)
    return candidate
  }
  return { net, stores, install, activate, warm,
    get: (...args) => active.get(...args),
    offline: () => { net.offline = true },
    reconnect: () => { net.offline = false; net.unavailable.clear() },
  }
}
async function expectPair(f, version) {
  f.offline()
  const root = await f.get('/', 'navigate')
  assert.equal(root.status, 200)
  assert.equal(await root.text(), label(version, '/reader.html'))
  const script = await f.get('/reader.js')
  assert.equal(await script.text(), label(version, '/reader.js'))
}
async function expectIncomplete(f) {
  f.offline()
  const root = await f.get('/', 'navigate')
  assert.equal(root.status, 503)
  assert.equal(root.headers.get('cache-control'), 'no-store')
  assert.ok([...f.stores.values()].every(cache => !cache.has('/')))
}

test('complete forward installation and activation preserve a working new offline pair', async () => {
  const f = profile()
  await f.warm('old')
  await expectPair(f, 'old')
  const next = await f.install('next')
  assert.equal(next.lifecycle.skipped, true)
  assert.ok(f.stores.has(names.old))
  await f.activate(next)
  assert.equal(next.lifecycle.claimed, true)
  assert.equal(f.stores.has(names.old), false)
  assert.ok(f.stores.has('unrelated'))
  await expectPair(f, 'next')
})
for (const missing of [['/reader.js'], ['/reader.html'], reader]) {
  test('negative control: upgrade with unavailable ' + missing.join(',') + ' loses prior complete offline pair', async () => {
    const f = profile()
    await f.warm('old')
    await expectPair(f, 'old')
    const next = await f.install('next', missing)
    // The installed old worker still reads a complete cache before activation.
    await expectPair(f, 'old')
    assert.equal(next.lifecycle.skipped, true)
    await f.activate(next)
    assert.equal(next.lifecycle.claimed, true)
    assert.equal(f.stores.has(names.old), false)
    assert.ok(f.stores.has('unrelated'))
    await expectIncomplete(f)
    assert.equal(f.stores.get(names.next).size, 2 - missing.length)
  })
}
test('online root alone does not heal the missing reader script; explicit online fetch does', async () => {
  const f = profile()
  await f.warm('old')
  await f.activate(await f.install('next', ['/reader.js']))
  await expectIncomplete(f)
  f.reconnect()
  assert.equal((await f.get('/', 'navigate')).status, 200)
  assert.equal(f.stores.get(names.next).size, 1)
  await expectIncomplete(f)
  f.reconnect()
  assert.equal(await (await f.get('/reader.js')).text(), label('next', '/reader.js'))
  await expectPair(f, 'next')
})
test('complete rollback rehydrates the old pair and deletes only the obsolete public cache', async () => {
  const f = profile()
  await f.warm('old')
  await f.activate(await f.install('next'))
  await expectPair(f, 'next')
  const old = await f.install('old')
  await f.activate(old)
  assert.equal(f.stores.has(names.next), false)
  assert.equal(await f.stores.get('unrelated').get('/fixture').text(), 'keep')
  await expectPair(f, 'old')
})
test('negative control: interrupted rollback also loses the previously complete pair', async () => {
  const f = profile()
  await f.warm('old')
  await f.activate(await f.install('next'))
  await expectPair(f, 'next')
  const old = await f.install('old', ['/reader.html'])
  assert.equal(old.lifecycle.skipped, true)
  await f.activate(old)
  assert.equal(f.stores.has(names.next), false)
  await expectIncomplete(f)
  f.reconnect()
  assert.equal(await (await f.get('/reader.html')).text(), label('old', '/reader.html'))
  await expectPair(f, 'old')
})
