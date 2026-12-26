import assert from "node:assert/strict"
import {test} from "node:test"
import {planTrip,tripDefaults,tripNumber} from "../sites-v23/app/garage-trip.ts"

const fields={km:"60",rate:"30",price:"175",budget:"600"}
const fill=(km,litres=5,cost=875,full=true,date="2026-11-01")=>({km,litres,cost,full,date})

test("one way and return use the same one-way input",()=>{
  assert.deepEqual(planTrip(fields,false,105),{km:60,litres:2,yen:350,reach:102,after:45,balance:250})
  assert.deepEqual(planTrip(fields,true,105),{km:120,litres:4,yen:700,reach:51,after:-15,balance:-100})
})
test("latest three valid intervals use total distance / total litres",()=>{
  const logs=Object.freeze([fill(900,4,720),fill(800,6),fill(600),fill(450),fill(100)])
  assert.deepEqual(tripDefaults(logs),{rate:"30",price:"180",intervals:3})
})
test("partial fills break both intervals but can supply price",()=>{
  assert.deepEqual(tripDefaults([fill(900,4,0),fill(800,2,355,false),fill(750)]),
    {rate:"",price:"177.5",intervals:0})
})
test("no invented defaults from missing or contradictory readings",()=>{
  assert.deepEqual(tripDefaults([]),{rate:"",price:"",intervals:0})
  for(const pair of [[fill(500),fill(0)],[fill(500),fill(500)],[fill(200,0),fill(100)],
    [fill(200),fill(100,2,300,true,"2026-11-02")],[fill(Infinity),fill(100)]])
    assert.equal(tripDefaults(pair).rate,"")
})
test("mobile decimal and full-width digits",()=>{
  assert.equal(tripNumber(" ６０．５ ","km"),60.5)
  assert.equal(tripNumber("0,75","rate"),0.75)
  assert.equal(tripNumber("６００","budget"),600)
  for(const value of ["","0","1e3","0x10","-1","Infinity","1,000","0.001","100000"])
    assert.equal(tripNumber(value,"km"),null)
  assert.equal(tripNumber("10.2","budget"),null)
})
test("budget works without distance and maintenance works without price",()=>{
  const p=planTrip({...fields,km:""},true,200)
  assert.equal(p.reach,51)
  assert.equal(p.yen,null)
  assert.equal(p.after,null)
  const q=planTrip({...fields,price:""},true,120)
  assert.equal(q.after,0)
  assert.equal(q.litres,4)
  assert.equal(q.balance,null)
  assert.equal(planTrip(fields,true,null).after,null)
})
test("whole yen round up only for fractional costs",()=>{
  assert.equal(planTrip({...fields,km:"0.07",rate:"0.01",price:"10"},false,5).yen,70)
  assert.equal(planTrip({...fields,km:"1"},false,5).yen,6)
})
test("maximum affordable leg agrees with cost in both modes",()=>{
  for(const round of [true,false]) for(const rate of ["23.77","30","41.2"]) {
    for(const budget of ["19","350","600","1200","4999"]){
      const f={...fields,rate,budget}
      const {reach}=planTrip(f,round,null)
      if(reach>0)assert.ok(planTrip({...f,km:String(reach)},round,null).balance>=0)
      assert.ok(planTrip({...f,km:String(reach+1)},round,null).balance<0)
    }
  }
})
test("price follows valid dates independently of descending odometers",()=>{
  const records=Object.freeze([fill(1000,2,400),fill(900,2,300,true,"2026-12-01")])
  assert.deepEqual(tripDefaults(records),{price:"150",rate:"",intervals:0})
  for(const date of ["","2026-02-29","2026-13-01","2026-1-02",undefined]){
    const invalid={...fill(1100),date}
    assert.equal(tripDefaults([invalid]).price,"")
    assert.equal(tripDefaults([invalid,...records]).price,"150")
  }
  assert.equal(tripDefaults([fill(800,2,312,true,"2024-02-29")]).price,"156")
})
