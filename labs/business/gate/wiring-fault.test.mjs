/**
 * Offline regression for the exact 6.3 candidate wiring tool.
 * Uses fictional source and manifest; never reads any application data.
 * node --test labs/business/gate/wiring-fault.test.mjs
 * Set WIRING_TOOL to the path of the pinned original apply_v63_practical.mjs.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const hash = b => createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex')
const toolPath = process.env.WIRING_TOOL
assert.ok(toolPath, 'WIRING_TOOL must point to the pinned, unmodified candidate tool')
const source = readFileSync(resolve(toolPath))
assert.equal(hash(source), '27ea43c827e637eedcbff7a7bdb92970802f1bd9')

const targets = [
  ['sites-v23/app/data.ts', 1],
  ['sites-v23/app/finance-outlook.tsx', 7],
  ['sites-v23/app/garage-outlook.tsx', 7],
  ['sites-v23/app/life.tsx', 2],
  ['sites-v23/app/modules.tsx', 3],
  ['sites-v23/app/page.tsx', 22],
  ['sites-v23/app/store.ts', 3],
  ['sites-v23/app/weekly-review.tsx', 3],
  ['tools/test_panel_wire.mjs', 2],
  ['tools/test_v62_finance_outlook.mjs', 1],
  ['tools/test_v62_garage_outlook.mjs', 1],
  ['tools/test_v62_weekly_review.mjs', 1],
]
assert.equal(targets.reduce((n, [, count]) => n + count, 0), 53)

const faultHook = `
const fs = require('node:fs')
const { syncBuiltinESMExports } = require('node:module')
const original = fs.writeFileSync
let count = 0
fs.writeFileSync = function(path, ...args) {
  const affected = typeof path === 'string' &&
    (path.includes('/sites-v23/app/') || path.includes('/tools/test_'))
  if (!affected) return original.call(this, path, ...args)
  count++
  if (process.env.SYNTH_FAULT === 'rollback-fails' && count === 6)
    throw Error('synthetic rollback failure')
  const result = original.call(this, path, ...args)
  if (count === 5) {
    if (process.env.SYNTH_FAULT === 'interrupt') process.exit(97)
    if (process.env.SYNTH_FAULT === 'throw' || process.env.SYNTH_FAULT === 'rollback-fails')
      throw Error('synthetic write failure')
  }
  return result
}
syncBuiltinESMExports()
`

function fixture(t, tweak = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'qa-wiring-fiction-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const put = (path, data) => {
    const full = join(root, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, data)
  }
  const read = path => readFileSync(join(root, path))
  const states = targets.map(([path, n], i) => {
    const pairs = Array.from({ length: n }, (_, j) =>
      [`[fixture-old-${i}-${j}]`, `[fixture-new-${i}-${j}]`])
    const before = Buffer.from(pairs.map(x => x[0]).join('\n') + '\n')
    const after = Buffer.from(pairs.map(x => x[1]).join('\n') + '\n')
    put(path, before)
    return { path, before, after, pairs }
  })
  const manifest = states.map(f => ({
    path: f.path, before: hash(f.before), after: hash(f.after), replacements: f.pairs,
  }))
  tweak(manifest)
  const auxiliary = [
    ['packages/v63-practical/wiring.json', Buffer.from(JSON.stringify(manifest))],
    ['sites-v23/app/practical-logic.ts', Buffer.from('// fictional helper A\n')],
    ['sites-v23/app/prerequisite-picker.ts', Buffer.from('// fictional helper B\n')],
  ]
  // Adapt ONLY pinned fixture hash constants, never the tool's algorithms.
  let adapted = source.toString('utf8')
  for (const [i, oldHash] of [
    '609b1c1ecdf4cc544853ce32de1d0d57b4bbbe0b',
    '8fc52f580283b2f118856ea1ba45913d2eb8e41b',
    '4866ffc96752dd7967607840f99677dc40dfed49',
  ].entries()) {
    assert.equal(adapted.split(oldHash).length, 2)
    put(...auxiliary[i])
    adapted = adapted.replace(oldHash, hash(auxiliary[i][1]))
  }
  put('apply.mjs', adapted)
  put('fault.cjs', faultHook)
  const run = (mode, fault) => {
    const args = [...(fault ? ['--require', join(root, 'fault.cjs')] : []), join(root, 'apply.mjs')]
    if (mode !== undefined) args.push(mode)
    const result = spawnSync(process.execPath, args, {
      cwd: root, env: { SYNTH_FAULT: fault ?? '' }, encoding: 'utf8', timeout: 10000,
    })
    assert.ifError(result.error)
    return result
  }
  const snapshot = () => states.map(f => read(f.path))
  const classify = () => states.map(f => {
    const b = read(f.path)
    return b.equals(f.before) ? 'before' : b.equals(f.after) ? 'after' : 'drift'
  })
  return { root, put, read, states, run, snapshot, classify }
}
function pass(result) { assert.equal(result.status, 0, result.stderr) }
function reject(result, pattern) {
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, pattern)
}
function unchanged(f, before) { assert.deepEqual(f.snapshot(), before) }

test('default preflight is read-only; 12 files and 53 anchors', t => {
  const f = fixture(t), before = f.snapshot()
  pass(f.run())
  unchanged(f, before)
})
test('exact apply and reverse recover every original byte', t => {
  const f = fixture(t), before = f.snapshot()
  pass(f.run('--apply'))
  assert.deepEqual(f.classify(), Array(12).fill('after'))
  pass(f.run('--reverse'))
  unchanged(f, before)
})
test('repeat apply refuses without changing any applied file', t => {
  const f = fixture(t)
  pass(f.run('--apply'))
  const before = f.snapshot()
  reject(f.run('--apply'), /Source drift/)
  unchanged(f, before)
})
test('reverse on preflight refuses without writes', t => {
  const f = fixture(t), before = f.snapshot()
  reject(f.run('--reverse'), /Source drift/)
  unchanged(f, before)
})
test('late target drift stops before writing the first target', t => {
  const f = fixture(t)
  f.put(targets.at(-1)[0], 'fictional drift\n')
  const before = f.snapshot()
  reject(f.run('--apply'), /Source drift/)
  unchanged(f, before)
})
test('late invalid expected output hash stops before any write', t => {
  const f = fixture(t, m => { m.at(-1).after = '0'.repeat(40) })
  const before = f.snapshot()
  reject(f.run('--apply'), /Output hash mismatch/)
  unchanged(f, before)
})
test('late missing anchor stops before any write', t => {
  const f = fixture(t, m => { m.at(-1).replacements[0][0] = 'fictional missing anchor' })
  const before = f.snapshot()
  reject(f.run('--apply'), /Nonunique wiring anchor/)
  unchanged(f, before)
})
test('changed candidate artifact is rejected', t => {
  const f = fixture(t), before = f.snapshot()
  f.put('sites-v23/app/practical-logic.ts', '// fictional tampering\n')
  reject(f.run('--apply'), /Candidate hash mismatch/)
  unchanged(f, before)
})
test('symlink to another fixture file is rejected; neither file is edited', t => {
  const f = fixture(t)
  const path = targets.at(-1)[0]
  const before = f.snapshot()
  f.put('fictional-target', before.at(-1))
  rmSync(join(f.root, path))
  symlinkSync(join(f.root, 'fictional-target'), join(f.root, path))
  reject(f.run('--apply'), /Unsafe path/)
  unchanged(f, before)
  assert.deepEqual(f.read('fictional-target'), before.at(-1))
})
test('single write exception restores all touched files', t => {
  const f = fixture(t), before = f.snapshot()
  reject(f.run('--apply', 'throw'), /synthetic write failure/)
  unchanged(f, before)
})
test('known limitation: interruption leaves five applied; both modes reject mixed state', t => {
  const f = fixture(t)
  assert.equal(f.run('--apply', 'interrupt').status, 97)
  assert.deepEqual(f.classify(), [...Array(5).fill('after'), ...Array(7).fill('before')])
  const mixed = f.snapshot()
  reject(f.run('--apply'), /Source drift/)
  reject(f.run('--reverse'), /Source drift/)
  unchanged(f, mixed)
  // Safe recovery rehearsal: reconstruct a disposable copy from the verified
  // fictional baseline, rather than attempting to repair ambiguous mixed files.
  const fresh = fixture(t)
  pass(fresh.run('--check'))
  pass(fresh.run('--apply'))
  pass(fresh.run('--reverse'))
  assert.deepEqual(fresh.classify(), Array(12).fill('before'))
})
test('known limitation: failed rollback write leaves mixed state; no claimed recovery', t => {
  const f = fixture(t)
  reject(f.run('--apply', 'rollback-fails'), /synthetic rollback failure/)
  assert.deepEqual(f.classify(), [...Array(5).fill('after'), ...Array(7).fill('before')])
  const mixed = f.snapshot()
  reject(f.run('--reverse'), /Source drift/)
  unchanged(f, mixed)
})
