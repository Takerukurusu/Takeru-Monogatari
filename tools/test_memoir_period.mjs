import test from "node:test"
import assert from "node:assert/strict"
import {memoirPeriod} from "../sites-v23/app/memoir-period.ts"

const today="2026-12-26"
const events=["2024-12-26","2025-12-01","2025-12-26","2025-11-26","2026-12-25",
  "2026-12-26","2027-12-26","2025-12-26"].map((d,id)=>({d,id}))
const ids=(period,rows=events)=>memoirPeriod(rows,today,period).rows.map(e=>e.id)

test("same day keeps distinct entries and excludes the current year and future",()=>{
  assert.deepEqual(ids("day"),[0,2,7])
  assert.deepEqual(ids("month"),[0,1,2,7])
})
test("counts only include events already eligible for the selected chapter and kind",()=>{
  const subset=Object.freeze(events.slice(0,2))
  const result=memoirPeriod(subset,today,"day")
  assert.equal(result.dayCount,1)
  assert.equal(result.monthCount,2)
  assert.equal(result.rows[0],subset[0])
  assert.equal(memoirPeriod([],today,"month").monthCount,0)
})
test("reset and ordinary month keep existing timeline semantics",()=>{
  assert.deepEqual(ids(""),events.map(e=>e.id))
  assert.deepEqual(ids("2026-12"),[4,5])
  assert.equal(memoirPeriod(events,today,"2026-12").lookingBack,false)
  assert.deepEqual(ids("2024-12"),[0])
})
test("leap day is exact, never substituted with February 28 or March 1",()=>{
  const dates=["2020-02-29","2023-02-29","2023-02-28","2023-03-01","2024-02-29"].map(d=>({d}))
  const result=memoirPeriod(dates,"2024-02-29","day")
  assert.deepEqual(result.rows,[dates[0]])
  assert.equal(result.monthCount,2)
})
test("invalid calendar dates do not become anniversaries",()=>{
  const rows=["","2024-12","2025-12-32","2025-12-26T00:00:00Z","2025-12-00"].map(d=>({d}))
  assert.deepEqual(ids("month",rows),[])
  assert.deepEqual(memoirPeriod(events,"2026-13-26","day").rows,[])
})
test("January 1 uses supplied civil day and crosses years",()=>{
  const rows=[{d:"2024-01-01"},{d:"2024-12-31"}]
  assert.deepEqual(memoirPeriod(rows,"2025-01-01","day").rows,[rows[0]])
})
