import {parseCompanionProfiles,type CompanionProfile} from "./companion-profiles"
// Immutable historical display inputs, delivered only inside the authorized
// baseline. Public fixture has none. Never put actual values in this file.
type Pair=[string,string]
export type ProfilePresentation={
 companionProfiles?:CompanionProfile[],
 initialDisplayDate:string,travelPrefix:Pair,badgeLabels:[string,string,string,string][],garageService:[string,string,string,string,number][],garageMods:[string,string,string,string][],garageFuel:[string,string,string,string,string][],
 memoirMarks:[string,string,string][],memoirChapters:[string,string,string],adapterMarks:Pair[],
 vehicleFuelPoints:[number,number][],vehicleFuelStart:number,vehicleFuelCutoff:number,vehicleMonthlyHistory:[string,number][],vehicleAnnualBaseYear:string,vehicleCostStart:number,
 fuelCost:{priorCost:number,cutoff:number,endFloor:number,start:number},
 chronicleCards:[string[],string[]],chronicleUnlockIds:string[],chronicleBikeDate:string,
 chartInitialDate:string,ageBirthYear:number,ageBirthMonthDay:string,yearHistory:{year:number,distance:number,cost:number},
 titleOverride:{id:string,title:string},jpSpecial:{id:string,key:"title"|"note"|"next",original:string,translation:string},
 vehicleIdentity:{label:string,name:string,model:string,description:string,descriptionTail:Pair},
 garageOilNote:string,garageMemo:{title:Pair,body:Pair,checks:[string,string,string][]},
 maintenanceHistory:Pair[],garageFooter:Pair[],
 garageSummary?:{modsNote:string,costNote:Pair,fuelTitle:string,fuelBody:string,fuelChartNote:Pair,distanceNote:Pair,fuelDistanceNote:Pair}
}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
// Bound historical configuration before it reaches the client or storage.
const MAX_TEXT=4096,MAX_ROWS=512,MAX_NUMBER=1e12
const str=(x:unknown):x is string=>typeof x==="string"&&x.length<=MAX_TEXT
const num=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=MAX_NUMBER
const yearNumber=(x:unknown):x is number=>num(x)&&Number.isInteger(x)&&x>=1&&x<=9999
const day=(x:unknown):x is string=>{if(!str(x)||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const d=new Date(x+"T00:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===x}
const month=(x:unknown):x is string=>str(x)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x)
const year=(x:unknown):x is string=>str(x)&&/^\d{4}$/.test(x)
type Check=(x:unknown)=>boolean
const tuple=(x:unknown,...checks:Check[])=>Array.isArray(x)&&x.length===checks.length&&checks.every((f,i)=>f(x[i]))
const rows=(x:unknown,...checks:Check[])=>Array.isArray(x)&&x.length<=MAX_ROWS&&Array.from(x).every(r=>tuple(r,...checks))
const pair=(x:unknown)=>tuple(x,str,str)
const strings=(x:unknown)=>Array.isArray(x)&&x.length<=MAX_ROWS&&Array.from(x).every(str)
export function parseProfilePresentation(value:unknown):ProfilePresentation|null{
 if(!obj(value))return null
 const v=value
 if(!day(v.initialDisplayDate)||!pair(v.travelPrefix)||!rows(v.badgeLabels,str,str,str,str)||!rows(v.garageService,str,str,str,str,num)||!rows(v.garageMods,str,str,str,str)||!rows(v.garageFuel,str,str,str,str,str)||!rows(v.memoirMarks,day,str,str)||!tuple(v.memoirChapters,day,day,day)||!rows(v.adapterMarks,day,str)||!rows(v.vehicleFuelPoints,num,num)||!num(v.vehicleFuelStart)||!num(v.vehicleFuelCutoff)||!rows(v.vehicleMonthlyHistory,month,num)||!year(v.vehicleAnnualBaseYear)||!num(v.vehicleCostStart)||!obj(v.fuelCost)||!tuple(v.chronicleCards,strings,strings)||!strings(v.chronicleUnlockIds)||!day(v.chronicleBikeDate)||!day(v.chartInitialDate)||!yearNumber(v.ageBirthYear)||!str(v.ageBirthMonthDay)||!day("2000-"+v.ageBirthMonthDay)||!obj(v.yearHistory)||!obj(v.jpSpecial)||!obj(v.titleOverride)||!obj(v.vehicleIdentity)||!str(v.garageOilNote)||!obj(v.garageMemo)||!rows(v.maintenanceHistory,str,str)||!rows(v.garageFooter,str,str))return null
 const checks=v as unknown as ProfilePresentation
 // Fixed presentation indices match the three BADGES and seven maintenance slots.
 if(checks.badgeLabels.length!==3||checks.memoirChapters[0]>checks.memoirChapters[1]||checks.memoirChapters[1]>checks.memoirChapters[2]||checks.chronicleCards[0].length!==9||checks.chronicleCards[1].length!==9||checks.chronicleUnlockIds.length!==9||checks.maintenanceHistory.length!==7||checks.garageFooter.length!==3)return null
 const {priorCost,cutoff,endFloor,start}=v.fuelCost
 const {year:y,distance,cost}=v.yearHistory
 const {id,key,original,translation}=v.jpSpecial
 const {id:titleId,title:titleText}=v.titleOverride
 const {label,name,model,description,descriptionTail}=v.vehicleIdentity
 const {title,body,checks:reminders}=v.garageMemo
 if(!num(priorCost)||!num(cutoff)||!num(endFloor)||!num(start)||!yearNumber(y)||!num(distance)||!num(cost)||!str(titleId)||!str(titleText)||!str(id)||!(key==="title"||key==="note"||key==="next")||!str(original)||!str(translation)||!str(label)||!str(name)||!str(model)||!str(description)||!pair(descriptionTail)||!pair(title)||!pair(body)||!rows(reminders,str,str,str))return null
 const summary=v.garageSummary
 if(summary!==undefined&&(!obj(summary)||!str(summary.modsNote)||!pair(summary.costNote)||!str(summary.fuelTitle)||!str(summary.fuelBody)||!pair(summary.fuelChartNote)||!pair(summary.distanceNote)||!pair(summary.fuelDistanceNote)))return null
 const garageSummary=summary as ProfilePresentation["garageSummary"]
 const companionProfiles=v.companionProfiles===undefined?undefined:parseCompanionProfiles(v.companionProfiles)
 // Malformed optional presentation data cannot block access to the existing baseline.
 // Project only explicitly supported properties, including nested objects.
 const {initialDisplayDate,travelPrefix,badgeLabels,garageService,garageMods,garageFuel,memoirMarks,memoirChapters,adapterMarks,vehicleFuelPoints,vehicleFuelStart,vehicleFuelCutoff,vehicleMonthlyHistory,vehicleAnnualBaseYear,vehicleCostStart,chronicleCards,chronicleUnlockIds,chronicleBikeDate,chartInitialDate,ageBirthYear,ageBirthMonthDay,garageOilNote,maintenanceHistory,garageFooter}=checks
 return {initialDisplayDate,travelPrefix,badgeLabels,garageService,garageMods,garageFuel,memoirMarks,memoirChapters,adapterMarks,vehicleFuelPoints,vehicleFuelStart,vehicleFuelCutoff,vehicleMonthlyHistory,vehicleAnnualBaseYear,vehicleCostStart,chronicleCards,chronicleUnlockIds,chronicleBikeDate,chartInitialDate,ageBirthYear,ageBirthMonthDay,garageOilNote,maintenanceHistory,garageFooter,
 ...(companionProfiles?{companionProfiles}:{}),
 ...(garageSummary?{garageSummary:{modsNote:garageSummary.modsNote,costNote:garageSummary.costNote,fuelTitle:garageSummary.fuelTitle,fuelBody:garageSummary.fuelBody,fuelChartNote:garageSummary.fuelChartNote,distanceNote:garageSummary.distanceNote,fuelDistanceNote:garageSummary.fuelDistanceNote}}:{}),
 fuelCost:{priorCost,cutoff,endFloor,start},yearHistory:{year:y,distance,cost},titleOverride:{id:titleId,title:titleText},jpSpecial:{id,key,original,translation},vehicleIdentity:{label,name,model,description,descriptionTail:descriptionTail as Pair},garageMemo:{title:title as Pair,body:body as Pair,checks:reminders as [string,string,string][]}}
}
// A subtotal excluding the purchase price must not display the full cost.
export function expenseWithoutPurchase(total:number,purchase:number=0){return total-purchase}
export function memoirChapter(day:string,bounds?:readonly string[]):number{
 return bounds?bounds.reduce((n,b)=>n+Number(day>=b),0):Math.floor((Number(day.slice(5,7))-1)/3)
}

// Read-only projection shared by the historical garage view and tests.
type VehicleRecord= {kind:number,km:number,litres:number,full:boolean,date:string,cost:number}
export function vehicleHistory(car:{km:number,cost:number,entries:VehicleRecord[]},today:string,selectedYear:string,p?:ProfilePresentation){
 // Private historical mode deliberately preserves legacy cutoff and record
 // inclusion rules (including zero-volume or undated records).
 const points=[...(p?.vehicleFuelPoints??[]),...car.entries.filter(t=>t.kind===2&&(p?t.km>p.vehicleFuelCutoff:t.km>0&&t.litres>0)).sort((a,b)=>a.km-b.km).map(t=>[t.km,t.litres,+t.full])]
 let start=p?.vehicleFuelStart??points[0]?.[0]??0,volume=0
 const rates:{km:number,x:number}[]=[]
 for(const [km,lt,full] of points.slice(1)){
  volume+=lt
  if(p?full===0:!full)continue
  const x=(km-start)/volume
  start=km;volume=0
  if(x>0&&Number.isFinite(x))rates.push({km,x})
 }
 const monthly=new Map<string,number[]>()
 for(const [m,km] of [...(p?.vehicleMonthlyHistory??[]),...car.entries.filter(t=>p?!!t.km:t.km>0&&!!t.date).map(t=>[t.date.slice(0,7),t.km])] as [string,number][])monthly.set(m,[...monthly.get(m)||[],km])
 const years=Array.from(new Set([p?.vehicleAnnualBaseYear??"",today.slice(0,4),...car.entries.map(t=>t.date.slice(0,4))].filter(Boolean))).sort().reverse()
 const costs=car.entries.filter(t=>t.date.startsWith(selectedYear))
 const total=costs.reduce((a,t)=>a+t.cost,selectedYear===p?.vehicleAnnualBaseYear?car.cost-car.entries.reduce((a,t)=>a+t.cost,0):0)
 const distance=car.km-(p?.vehicleCostStart??0),fc=p?.fuelCost
 const fuelDistance=fc?Math.max(fc.endFloor,...car.entries.filter(t=>t.kind===2).map(t=>t.km))-fc.start:car.km
 const fuelTotal=(fc?.priorCost??0)+car.entries.filter(t=>t.kind===2&&(!fc||t.km>fc.cutoff)).reduce((a,t)=>a+t.cost,0)
 return {data:rates.slice(-6),monthly,years,total,distance,fuelDistance,fuelTotal}
}
