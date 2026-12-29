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
  assert.match(s, /createAssetPredecodeCache\(decodeImage,\{limit:24,byteLimit:64\*1024\*1024\}\)/)
  assert.match(s, /actorArtCache\.nextGeneration\(\)/)
  assert.match(s, /actorArtCache\.acquire\(src\)/)
  assert.match(s, /actorArtCache\.acquire\(optional\.src\)/)
  // Per-walker texture ownership: cached image must not resolve through
  // Pixi's shared resource cache, or one walker's release() destroy(true)
  // would destroy an overlapping walker's texture source.
  assert.equal((s.match(/Texture\.from\(img,true\)/g) || []).length, 2)
  assert.doesNotMatch(s, /Texture\.from\(img\)/)
  // Optional art failure still preserves the already-loaded assets.
  assert.match(s, /Keep the previous verified artwork/)
})

test('pending load re-acquired by next generation is retained (HOLD repro)', async () => {
  let release
  const loads = []
  const cache = createAssetPredecodeCache((url) => { loads.push(url); return new Promise((resolve) => { release = () => resolve(url) }) }, 4)
  const first = cache.acquire('same.webp')
  cache.nextGeneration()
  const second = cache.acquire('same.webp')
  assert.equal(first, second)
  release()
  assert.equal(await second, 'same.webp')
  assert.equal(cache.has('same.webp'), true)
  assert.equal(await cache.acquire('same.webp'), 'same.webp')
  assert.deepEqual(loads, ['same.webp'])
})

test('byte budget evicts older generation, current required set is protected', async () => {
  const sizes = {a: 60, b: 60, c: 60}
  const cache = createAssetPredecodeCache(async (url) => ({url}), {limit: 10, byteLimit: 100, estimateBytes: (v) => sizes[v.url]})
  await cache.acquire('a')
  cache.nextGeneration()
  await cache.acquire('b')
  // a (older generation) evicted to meet the byte budget; b stays.
  assert.equal(cache.has('a'), false)
  assert.equal(cache.has('b'), true)
  await cache.acquire('c')
  // b+c are the current required set: kept even though 120 > 100.
  assert.equal(cache.has('b'), true)
  assert.equal(cache.has('c'), true)
  assert.equal(cache.bytes, 120)
  cache.nextGeneration()
  await cache.acquire('a')
  // Now b/c are older generation and evicted under byte pressure.
  assert.equal(cache.has('b'), false)
  assert.equal(cache.has('c'), false)
  assert.equal(cache.has('a'), true)
})

test('oversize single asset resolves but is not retained', async () => {
  const cache = createAssetPredecodeCache(async (url) => ({url, naturalWidth: 100, naturalHeight: 100}), {limit: 4, byteLimit: 1000})
  const value = await cache.acquire('huge.webp') // 100*100*4 = 40000 estimated bytes
  assert.equal(value.url, 'huge.webp')
  assert.equal(cache.has('huge.webp'), false)
  assert.equal(cache.bytes, 0)
})

test('repeated adjacent scene switches decode each atlas once', async () => {
  const loads = []
  const cache = createAssetPredecodeCache(async (url) => { loads.push(url); return {url, naturalWidth: 10, naturalHeight: 10} }, {limit: 24, byteLimit: 64 * 1024 * 1024})
  for (const scene of [['hero.webp', 'cat-a.webp'], ['hero.webp', 'cat-b.webp'], ['hero.webp', 'cat-a.webp'], ['hero.webp', 'cat-b.webp']]) {
    cache.nextGeneration()
    await Promise.all(scene.map((url) => cache.acquire(url)))
  }
  assert.deepEqual([...loads].sort(), ['cat-a.webp', 'cat-b.webp', 'hero.webp'])
})

test('predecode browser regression is executed by the WebKit gate', () => {
  // quality-gate.yml runs an explicit script list that includes
  // scene-motion-browser; it chains asset-predecode-browser as a child
  // process (connector cannot edit workflows). Guard the linkage so the
  // regression cannot silently drop out of the gate.
  const s = readFileSync(new URL('./scene-motion-browser.cjs', import.meta.url), 'utf8')
  assert.match(s, /spawnSync\(process\.execPath,\[path\.join\(__dirname,"asset-predecode-browser\.cjs"\)\]/)
  assert.match(s, /asset-predecode-browser regression failed/)
})
