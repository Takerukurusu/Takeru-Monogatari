import test from "node:test"
import assert from "node:assert/strict"
import {blank,fixtureBaseline} from "../sites-v23/app/data.ts"
import {parseBaseline} from "../sites-v23/app/baseline-contract.ts"
import {memoirChapter,parseProfilePresentation,vehicleHistory,expenseWithoutPurchase} from "../sites-v23/app/profile-presentation.ts"
import {memoirData} from "../sites-v23/app/module-adapter.ts"
import {memoirOutlook} from "../sites-v23/app/memoir-logic.ts"
import {jp} from "../sites-v23/app/language.ts"
const pair=["fictional","架空"]
const presentation={
 initialDisplayDate:"2035-01-02",travelPrefix:["fictional prefix ","架空 "],
 badgeLabels:Array.from({length:3},()=>["fixture","架空","fixture hint","架空ヒント"]),
 garageService:[["2035-01-02","100","fixture","架空",20]],garageMods:[["fixture","架空","detail","詳細"]],garageFuel:[["2035-01-01","100","3","20","10"]],
 memoirMarks:[["2035-01-02","fictional","架空"]],memoirChapters:["2035-01-03","2035-02-01","2035-03-01"],adapterMarks:[["2035-01-02","fictional"]],
 vehicleFuelPoints:[[100,0],[150,3]],vehicleFuelStart:100,vehicleFuelCutoff:150,vehicleMonthlyHistory:[["2035-01",150]],vehicleAnnualBaseYear:"2035",vehicleCostStart:100,fuelCost:{priorCost:20,cutoff:150,endFloor:150,start:100},
 chronicleCards:[Array(9).fill("fictional"),Array(9).fill("架空")],chronicleUnlockIds:Array(9).fill(""),chronicleBikeDate:"2035-01-01",
 chartInitialDate:"2035-01-01",ageBirthYear:2000,ageBirthMonthDay:"01-01",yearHistory:{year:2035,distance:50,cost:20},
 titleOverride:{id:"r1-0",title:"fictional title"},jpSpecial:{id:"r1-0",key:"title",original:"fictional",translation:"架空訳"},
 vehicleIdentity:{label:"fictional",name:"fictional vehicle",model:"example",description:"fixture",descriptionTail:pair},
 garageOilNote:"fixture",garageMemo:{title:pair,body:pair,checks:[["fixture","架空","20 km"]]},maintenanceHistory:Array.from({length:7},()=>pair),garageFooter:Array.from({length:3},()=>pair)
}
const base={...fixtureBaseline,profilePresentation:presentation}
test("authorized optional historical profile validates and projects only known fields",()=>{
 const data={version:1,date:"2035-01-01",...base}
 assert.deepEqual(parseBaseline(data),data)
 const extra={...presentation,ignoredField:"fixture",vehicleIdentity:{...presentation.vehicleIdentity,other:"fixture"}}
 assert.deepEqual(parseProfilePresentation(extra),presentation)
 for(const bad of [null,[],{...presentation,memoirChapters:["2035-02-30","2035-01-01","2035-02-01"]},{...presentation,garageService:[["date",100,"bad","bad",0]]},{...presentation,vehicleFuelPoints:[[100,-1]]},{...presentation,ageBirthMonthDay:"02-30"},{...presentation,chronicleCards:[[],[]]},{...presentation,jpSpecial:{...presentation.jpSpecial,key:"unknown"}}])assert.equal(parseBaseline({...data,profilePresentation:bad}),null)
 const {profilePresentation,...plain}=data
 assert.deepEqual(parseBaseline(plain),plain)
})
test("timeline and outlook agree on authorized chapter boundaries and old dates",()=>{
 const log=[{task:{...blank,id:"sample"},stamp:"2035-01-02T00:00:00Z"}]
 const data=memoirData([],log,base)
 assert.deepEqual(data.chapterBounds,presentation.memoirChapters)
 assert.equal(data.events.length,1)
 assert.deepEqual(memoirOutlook(data,"2035-03-15").chapters,[1,0,0,0])
 assert.equal(memoirChapter("2035-02-01",presentation.memoirChapters),2)
 assert.equal(memoirChapter("2035-02-01"),0)
 assert.equal(memoirOutlook({...data,chapterBounds:["2035-03-01","2035-01-01","2035-02-01"]},"2035-03-15"),null)
})
test("old exact-text translation override is limited to configured ID and value",()=>{
 const t={...blank,id:"r1-0",title:"fictional",jTitle:"explicit"}
 assert.equal(jp(t,"title",base),"架空訳")
 assert.equal(jp({...t,title:"edited"},"title",base),"explicit")
 assert.equal(jp(t,"title"),"explicit")
})

test("old fuel series, historical monthly mileage and annual cost use authorized inputs",()=>{
 const car={km:200,cost:100,entries:[{kind:2,km:200,litres:2,full:true,date:"2035-01-03",cost:30}]}
 const out=vehicleHistory(car,"2035-01-04","2035",presentation)
 assert.deepEqual(out.data,[{km:150,x:50/3},{km:200,x:25}])
 assert.deepEqual(out.monthly.get("2035-01"),[150,200])
 assert.equal(out.total,100);assert.equal(out.distance,100);assert.equal(out.fuelDistance,100);assert.equal(out.fuelTotal,50)
 const publicData=vehicleHistory(car,"2035-01-04","2035")
 assert.deepEqual(publicData.data,[]);assert.equal(publicData.total,30);assert.equal(publicData.distance,200)
})

test("presentation rejects excessive text, row counts, and numeric values",()=>{
 const cases=[
  {...presentation,garageOilNote:"a".repeat(4097)},
  {...presentation,vehicleIdentity:{...presentation.vehicleIdentity,description:"a".repeat(4097)}},
  {...presentation,garageFuel:Array.from({length:513},()=>presentation.garageFuel[0])},
  {...presentation,garageMemo:{...presentation.garageMemo,checks:Array.from({length:513},()=>["a","b","c"])}},
  {...presentation,vehicleFuelStart:1e12+1},
  {...presentation,fuelCost:{...presentation.fuelCost,priorCost:1e12+1}},
  {...presentation,ageBirthYear:10000},
  {...presentation,yearHistory:{...presentation.yearHistory,year:10000}},
  {...presentation,ageBirthYear:0},
  {...presentation,vehicleMonthlyHistory:Array(1)},
  {...presentation,badgeLabels:Array(3)}
 ]
 for(const value of cases)assert.equal(parseBaseline({version:1,date:"2035-01-01",...base,profilePresentation:value}),null)
 assert.ok(parseProfilePresentation({...presentation,garageOilNote:"a".repeat(4096),vehicleFuelStart:1e12,garageFuel:Array.from({length:512},()=>presentation.garageFuel[0])}))
})
test("historical record projection preserves legacy undated and zero-volume inclusion",()=>{
 const car={km:200,cost:100,entries:[{kind:2,km:200,litres:0,full:true,date:"",cost:0}]}
 const legacy=vehicleHistory(car,"2035-01-04","2035",presentation)
 assert.deepEqual(legacy.monthly.get(""),[200])
 assert.equal(legacy.data.every(point=>Number.isFinite(point.x)),true)
 assert.equal(vehicleHistory(car,"2035-01-04","2035").monthly.has(""),false)
})

test("legacy garage summary is optional, bounded and projected without extra fields",()=>{
 const summary={modsNote:"fictional",costNote:pair,fuelTitle:"fixture",fuelBody:"fixture body",fuelChartNote:pair,distanceNote:pair,fuelDistanceNote:pair}
 const p={...presentation,garageSummary:summary}
 assert.deepEqual(parseProfilePresentation(p),p)
 assert.deepEqual(parseProfilePresentation({...p,garageSummary:{...summary,unused:"fixture"}}),p)
 for(const bad of [null,{}, {...summary,modsNote:"a".repeat(4097)}, {...summary,costNote:["a"]}, {...summary,fuelBody:3}])assert.equal(parseProfilePresentation({...p,garageSummary:bad}),null)
 assert.equal(expenseWithoutPurchase(400,100),300)
 assert.equal(expenseWithoutPurchase(400),400)
})
