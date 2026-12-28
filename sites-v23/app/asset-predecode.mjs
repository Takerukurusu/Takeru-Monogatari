// Bounded pre-decode cache for current actor assets (#257, 6.8).
// Pure logic with an injected loader so tests run without a browser.
// - Dedupes concurrent and repeated loads of the same URL: scene, suit or
//   companion switches reuse the already-decoded image instead of decoding
//   the same atlas again on every walker recreation.
// - Bounded by entry count AND estimated decoded bytes (RGBA w*h*4 for
//   images), LRU eviction. A single asset larger than the byte budget
//   resolves for its caller but is not retained.
// - Generation token: an entry last touched by an older generation is not
//   retained once it settles, so a stale scene cannot pin assets. An entry
//   re-acquired by the current generation while still pending IS retained
//   (adjacent scene switches sharing an atlas must not re-decode it).
// - Entries touched by the current generation are protected from eviction
//   pressure by other loads: the current scene's required assets stay
//   resident even if their estimated total exceeds the byte budget, while
//   older-generation entries are evicted first to get back under budget.
// - Failures propagate to the caller (required art keeps its existing
//   failure notice, optional art keeps its fallback) and are not retained,
//   so a later retry can succeed.
function estimateDecodedBytes(value) {
  const width = value?.naturalWidth || value?.width || 0
  const height = value?.naturalHeight || value?.height || 0
  if (width > 0 && height > 0) return width * height * 4
  if (typeof value?.byteLength === 'number') return value.byteLength
  if (typeof value?.bytes === 'number') return value.bytes
  return 0
}

export function createAssetPredecodeCache(load, options = {}) {
  const opts = typeof options === 'number' ? {limit: options} : options
  const limit = opts.limit ?? 24
  const byteLimit = opts.byteLimit ?? 64 * 1024 * 1024
  const estimate = opts.estimateBytes ?? estimateDecodedBytes
  const entries = new Map()
  let generation = 0
  let retainedBytes = 0

  function drop(url, entry) {
    if (entries.get(url) !== entry) return
    entries.delete(url)
    if (entry.settled && entry.counted) retainedBytes -= entry.bytes
    entry.counted = false
  }

  // Evict least-recently-used entries that the current generation is not
  // using, until both budgets hold or only protected entries remain.
  function trim() {
    for (const [url, entry] of [...entries]) {
      if (entries.size <= limit && retainedBytes <= byteLimit) break
      if (entry.generation === generation) continue
      drop(url, entry)
    }
    // Entry count is a hard bound even within one generation; the byte
    // budget is soft for the current scene's required set (above).
    while (entries.size > limit) {
      const [url, entry] = entries.entries().next().value
      drop(url, entry)
    }
  }

  return {
    nextGeneration() {
      generation += 1
      trim()
      return generation
    },
    get size() {
      return entries.size
    },
    get bytes() {
      return retainedBytes
    },
    has(url) {
      return entries.has(url)
    },
    acquire(url) {
      const hit = entries.get(url)
      if (hit) {
        // Refresh LRU position and mark as used by the current
        // generation, so a pending load shared across a scene switch
        // is retained when it settles instead of being discarded as stale.
        hit.generation = generation
        entries.delete(url)
        entries.set(url, hit)
        return hit.job
      }
      const entry = {generation, settled: false, counted: false, bytes: 0, job: null}
      let loading
      try { loading = Promise.resolve(load(url)) } catch (error) { loading = Promise.reject(error) }
      entry.job = loading.then(
        (value) => {
          entry.settled = true
          entry.bytes = Math.max(0, estimate(value, url) || 0)
          if (entries.get(url) === entry) {
            if (entry.generation !== generation || entry.bytes > byteLimit) {
              // Stale-only or oversize: caller still gets the value,
              // but it does not stay resident.
              drop(url, entry)
            } else {
              entry.counted = true
              retainedBytes += entry.bytes
              trim()
            }
          }
          return value
        },
        (error) => {
          entry.settled = true
          drop(url, entry)
          throw error
        },
      )
      entries.set(url, entry)
      trim()
      return entry.job
    },
  }
}
