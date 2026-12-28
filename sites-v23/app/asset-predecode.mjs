// Bounded pre-decode cache for current actor assets (#257, 6.8).
// Pure logic with an injected loader so tests run without a browser.
// - Dedupes concurrent and repeated loads of the same URL: scene, suit or
//   companion switches reuse the already-decoded image instead of decoding
//   the same atlas again on every walker recreation.
// - LRU eviction past `limit` entries; evicted entries may reload later.
// - Generation token: a load started under an older generation still
//   resolves for its caller, but is not retained once it settles, so a
//   stale scene cannot pin assets the current scene no longer uses.
// - Failures propagate to the caller (required art keeps its existing
//   failure notice, optional art keeps its fallback) and are not retained,
//   so a later retry can succeed.
export function createAssetPredecodeCache(load, limit = 24) {
  const entries = new Map()
  let generation = 0
  return {
    nextGeneration() {
      generation += 1
      return generation
    },
    get size() {
      return entries.size
    },
    has(url) {
      return entries.has(url)
    },
    acquire(url) {
      const hit = entries.get(url)
      if (hit) {
        // Refresh LRU position.
        entries.delete(url)
        entries.set(url, hit)
        return hit
      }
      const started = generation
      let loading
      try { loading = Promise.resolve(load(url)) } catch (error) { loading = Promise.reject(error) }
      const job = loading.then(
          (value) => {
            if (started !== generation && entries.get(url) === job) entries.delete(url)
            return value
          },
          (error) => {
            if (entries.get(url) === job) entries.delete(url)
            throw error
          },
        )
      entries.set(url, job)
      while (entries.size > limit) entries.delete(entries.keys().next().value)
      return job
    },
  }
}
