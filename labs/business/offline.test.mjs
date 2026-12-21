// Synthetic fault model. No transport, persistence, file inputs or wall clock.
import test from 'node:test'
import assert from 'node:assert/strict'

const event = (id, stamp, award = 7) => ({
  task: { id: 'fixture-' + id, section: 0, status: 2, kind: 0 }, stamp, award
})
const sun = event('a', '2030-01-06T14:59:59Z')
const mon = event('b', '2030-01-06T15:00:00Z')
const retry = event('a', '2030-01-06T15:00:02Z')
const day = '2030-01-07'
const model = rows => {
  const seen = new Map()
  for (const row of rows) {
    if (!seen.has(row.task.id)) seen.set(row.task.id, row.award)
  }
  return [...seen.values()].reduce((a, b) => a + b, 0)
}
// One lost acknowledgement, another device writes, then both retry.
// A stale revision must be refreshed before replay. Model policy only.
function replay(order) {
  const log = [], rev = [0, 0], queue = [[sun], [mon]]
  let lost = true, stale = 0
  for (const client of order) {
    const op = queue[client][0]
    if (!op) continue
    if (rev[client] !== log.length) {
      rev[client] = log.length
      stale++
      continue
    }
    if (!log.some(row => row.task.id === op.task.id)) log.push(op)
    if (lost) { lost = false; continue }
    rev[client] = log.length
    queue[client].shift()
  }
  return { log, stale, pending: queue.flat().length }
}
test('partition keeps unsent work, both reconnect orders converge after lost ACK', () => {
  assert.equal(replay([]).pending, 2)
  for (const first of [0, 1]) {
    const cycle = [first, 1 - first]
    const out = replay([...cycle, ...cycle, ...cycle, ...cycle])
    assert.ok(out.stale > 0)
    assert.equal(out.pending, 0)
    assert.equal(out.log.length, 2)
    assert.equal(model(out.log), 14)
  }
})
test('negative controls retain the duplicate and stale-overwrite counterexamples', () => {
  const rows = [sun, mon, retry]
  assert.equal(rows.reduce((n, r) => n + r.award, 0), 21)
  assert.equal(model(rows), 14)
  const old = [sun]
  assert.equal(model(old), 7)
  assert.equal(model([...old, ...rows]), 14)
})

// Optional isolated integration on the candidate with both read-only views.
if (process.env.QA_VIEWS === '1') {
  const { restore } = await import('../../sites-v23/app/data.ts')
  const { weeklyData, levelData } = await import('../../sites-v23/app/module-adapter.ts')
  const { weeklyReview } = await import('../../sites-v23/app/weekly-logic.ts')
  const { levelOutlook } = await import('../../sites-v23/app/level-logic.ts')
  const baseline = restore([], day).exp
  test('Tokyo week rollover and duplicate award after a missing receipt', () => {
    const log = [sun, mon, retry]
    const week = weeklyReview(weeklyData([], log), day)
    assert.equal(week.exp, 7)
    assert.equal(week.completions, 1)
    const level = levelData([], log)
    assert.equal(level.exp - baseline, 14)
    assert.equal(levelOutlook(level, day).recent7, 14)
  })
  test('an explicit old snapshot drops the tail until replay, then no double payment', () => {
    const log = [sun, mon, { snap: [sun] }]
    assert.equal(restore(log, day).exp - baseline, 7)
    const replayed = [...log, mon, retry, mon]
    assert.equal(restore(replayed, day).exp - baseline, 14)
    assert.equal(weeklyReview(weeklyData([], replayed), day).exp, 7)
    assert.equal(levelData([], replayed).awards.length, 2)
  })
  for (const years of [10, 20]) test(years + ' calendar years with duplicate deliveries', () => {
    const start = Date.UTC(2000, 0, 1), end = Date.UTC(2000 + years, 0, 1)
    const log = []
    for (let t = start; t < end; t += 86400000) {
      const row = event(t, new Date(t).toISOString(), 1)
      log.push(row, structuredClone(row))
    }
    const n = years === 10 ? 3653 : 7305
    const today = new Date(end - 86400000).toISOString().slice(0, 10)
    assert.equal(log.length, 2 * n)
    const level = levelData([], log)
    assert.equal(level.exp - baseline, n)
    assert.equal(level.awards.length, n)
    assert.equal(levelOutlook(level, today).recent28, 28)
    const week = weeklyReview(weeklyData([], log), today)
    assert.equal(week.exp, new Date(end - 86400000).getUTCDay() || 7)
    assert.equal(week.completions, week.exp)
  })
}
