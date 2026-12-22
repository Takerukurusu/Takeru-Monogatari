
// Append to the pinned cache-rehearsal.mjs in a temporary directory only.
// All responses are synthetic. A deliberately omitted path is never read.
for (const omitLegacy of [false, true]) {
  for (const primed of [false, true]) {
    test('subset legacy=' + !omitLegacy + ' primed=' + primed, async () => {
      const files = restore(main, donor)
      const deferred = paths.filter(p => p.endsWith('.jpg'))
      assert.equal(deferred.length, 1)
      for (const path of [...deferred, ...(omitLegacy ? aliases : [])]) {
        assert.ok(files.delete(path))
      }
      const missing = omitLegacy ? 5 : 1
      assert.equal(files.size, donor.size - missing)
      const visit = await profile(primed ? donor : files)
      if (primed) assert.deepEqual(await visit(donor), full)
      assert.deepEqual(await visit(files), {
        ok: paths.length - missing, missing, hits: primed ? 28 : 0,
        icons: 2, aliases: omitLegacy ? 0 : 4
      })
      assert.deepEqual(await visit(files, deferred), {
        ok: 0, missing: 1, hits: 0, icons: 0, aliases: 0
      })
      assert.deepEqual(await visit(donor), {...full, hits: 28})
      assert.equal(treeId(main), pins.main)
    })
  }
}
