import test from "node:test"
import assert from "node:assert/strict"
import {blank,fixtureBaseline,bike,funds,maintenance,school,dailyPlan} from "../sites-v23/app/data.ts"
import {parseBaseline} from "../sites-v23/app/baseline-contract.ts"
import {garageData,moduleData} from "../sites-v23/app/module-adapter.ts"
import {parseProfileDefaults} from "../sites-v23/app/profile-defaults.ts"
const profileDefaults={
 accounts:Array.from({length:6},(_,i)=>"Fictional account "+i),banksJa:Array.from({length:6},(_,i)=>"架空口座 "+i),
 expenses:Array.from({length:11},(_,i)=>i),fundsStart:[100,200,null,null,40,null],fundsDates:["2035-01-02","2035-01-02","","","2035-01-02",""],
 mileageMinimum:100,vehicleStartKm:120,vehicleOilKm:100,vehicleStartDate:"2035-01-02",
 maintenance:{from:[100,0,0,0,0,0,0],last:["2035-01-02","","","","","",""],target:[200,0,0,0,0,0,0],insuranceDue:"2035-02-01"},
 school:{specialUnknown:["2035-01-04"],unknownAfter:"2035-02-01",breakStart:"2035-01-08",breakEnd:"2035-01-12"}
}
const base={...fixtureBaseline,profileDefaults}
const payload={version:1,date:"2035-01-01",...base}
test("optional validated defaults round-trip together with independent language table",()=>{
 const data={...payload,jaTranslations:{"r1-0":{jTitle:"架空"}}}
 assert.deepEqual(parseBaseline(data),data)
 assert.deepEqual(parseProfileDefaults({...profileDefaults,extraMetadata:"omit this field"}),profileDefaults)
 const {profileDefaults:ignored,...plain}=payload
 assert.deepEqual(parseBaseline(plain),plain)
 for(const bad of [null,[],{...profileDefaults,accounts:[]},{...profileDefaults,fundsDates:["bad"]},{...profileDefaults,vehicleOilKm:-10},{...profileDefaults,maintenance:{...profileDefaults.maintenance,last:["not a date"]}},{...profileDefaults,school:{...profileDefaults.school,breakEnd:"2035-02-30"}}])assert.equal(parseBaseline({...payload,profileDefaults:bad}),null)
})
test("financial baseline is immutable and newer ledger records override correct dated buckets",()=>{
 const log=[{...blank,id:"fixture-row",section:10,kind:0,date:"2035-01-01",cost:999}]
 assert.equal(funds(log,"2035-01-03",base).amounts[0],100)
 log[0].date="2035-01-03";assert.equal(funds(log,"2035-01-03",base).amounts[0],999)
 assert.deepEqual(funds([],"2035-01-03",base).amounts,profileDefaults.fundsStart)
 assert.deepEqual(funds([],"2035-01-03").amounts,[null,null,null,null,null,null])
})
test("historical vehicle fallback, mileage floor, maintenance override and public defaults",()=>{
 const b=bike([],base)
 assert.equal(b.km,120);assert.equal(b.oil,100);assert.equal(b.date,"2035-01-02");assert.equal(b.cost,55)
 assert.equal(bike([{...blank,id:"small",section:7,km:99,date:"2035-01-03"}],base).km,120)
 const rec={...blank,id:"km",section:7,km:150,date:"2035-01-03"}
 assert.equal(bike([rec],base).km,150)
 const checks=maintenance([rec],"2035-01-03",base)
 assert.equal(checks[0].left,50);assert.equal(checks[6].due,"2035-02-01")
 assert.equal(maintenance([{...blank,id:"maint-0",section:11,date:"2035-01-04",km:150,cost:300}],"2035-01-05",base)[0].target,300)
 assert.equal(bike([]).km,0)
})
test("school policy keeps explicit override first and daily focus in sync",()=>{
 assert.equal(school("2035-01-04",[],base),2)
 assert.equal(school("2035-01-09",[],base),0)
 assert.equal(school("2035-02-05",[],base),2)
 const override={...blank,id:"cal-2035-01-04",kind:1,section:13}
 assert.equal(school("2035-01-04",[override],base),1)
 const quest={...blank,id:"q8",date:"2035-01-04",priority:true}
 assert.deepEqual(dailyPlan([quest],"2035-01-04",base).ids,[])
 assert.deepEqual(dailyPlan([quest,override],"2035-01-04",base).ids,["q8"])
})

test("read-only outlooks share injected vehicle defaults, no invented unready panel",()=>{
 const log=[{task:{...blank,id:"test-entry"},stamp:"2035-01-03T00:00:00Z"}]
 assert.equal(garageData([],log,base).km,120)
 assert.equal(moduleData([],log,null,base).nowKm,120)
 assert.equal(garageData([],[],base),undefined)
 assert.equal(moduleData([],[],null,base),undefined)
})
