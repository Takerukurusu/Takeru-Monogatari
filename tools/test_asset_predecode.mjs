import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createAssetPredecodeCache} from '../sites-v23/app/asset-predecode.mjs'

test('repeated and concurrent acquires decode each URL once', async () => {
  const loads = []
  const cache = createAssetPredecodeCache(async (url) => { loads.push(url); return {url} }, 4)
  const [a, b] = await Promise.all([cache.acquire('hero.webp'), cache.acquire('hero.webp')])
  assert.equal(a, b)
  assert.equal(await cache.acquire('hero.webp'), a)
  assert.deepEqual(loads, ['hero.webp'])
})

test('LRU bound evicts least recently used, refreshed entries survive', async () => {
  const cache = createAssetPredecodeCache(async (url) => url, 3)
  await cache.acquire('a'); await cache.acquire('b'); await cache.acquire('c')
  await cache.acquire('a') // refresh a; b is now oldest
  await cache.acquire('d')
  assert.equal(cache.size, 3)
  assert.equal(cache.has('b'), false)
  assert.equal(cache.has('a'), true)
})

test('stale generation load resolves for caller but is not retained', async () => {
  let release
  const cache = createAssetPredecodeCache((url) => new Promise((resolve) => { release = () => resolve(url) }), 4)
  const pending = cache.acquire('old-scene.webp')
  cache.nextGeneration()
  release()
  assert.equal(await pending, 'old-scene.webp')
  assert.equal(cache.has('old-scene.webp'), false)
})

test('failure propagates and is not retained, retry can succeed', async () => {
  let attempts = 0
  const cache = createAssetPredecodeCache(async (url) => {
    attempts += 1
    if (attempts === 1) throw new Error('offline')
    return url
  }, 4)
  await assert.rejects(cache.acquire('cat.webp'), /offline/)
  assert.equal(cache.has('cat.webp'), false)
  assert.equal(await cache.acquire('cat.webp'), 'cat.webp')
})

test('walker runtime loads current actor art through the shared cache', () => {
  const s = readFileSync(new URL('../sites-v23/app/walk-scene-runtime.ts', import.meta.url), 'utf8')
  assert.match(s, /createAssetPredecodeCache\(decodeImage\)/)
  assert.match(s, /actorArtCache\.nextGeneration\(\)/)
  assert.match(s, /actorArtCache\.acquire\(src\)/)
  assert.match(s, /actorArtCache\.acquire\(optional\.src\)/)
  // Optional art failure still preserves the already-loaded assets.
  assert.match(s, /Keep the previous verified artwork/)
})
