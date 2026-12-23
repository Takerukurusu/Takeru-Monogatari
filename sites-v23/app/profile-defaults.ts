// Optional immutable presentation/computation defaults from the authorized
// baseline. They are never persisted as new journal records or rewards.
export type ProfileDefaults={
 accounts:string[],banksJa:string[],expenses:number[],fundsStart:(number|null)[],fundsDates:string[],mileageMinimum:number,vehicleStartKm:number,vehicleStartDate:string,vehicleOilKm:number,
 maintenance:{from:number[],last:string[],target:number[],insuranceDue:string},
 school:{specialUnknown:string[],unknownAfter:string,breakStart:string,breakEnd:string}
}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v)
const validNumber=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0
const validDate=(v:unknown):v is string=>{
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false
 const d=new Date(v+"T00:00:00Z")
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v
}
const optionalDate=(v:unknown):v is string=>v===""||validDate(v)
const labels=(v:unknown):v is string[]=>Array.isArray(v)&&v.length===6&&v.every(x=>typeof x==="string"&&x.length>0)
const numbers=(v:unknown,length:number):v is number[]=>Array.isArray(v)&&v.length===length&&v.every(validNumber)
export function parseProfileDefaults(v:unknown):ProfileDefaults|null{
 if(!record(v))return null
 const {accounts,banksJa,expenses,fundsStart,fundsDates,mileageMinimum,vehicleStartKm,vehicleStartDate,vehicleOilKm,maintenance,school}=v
 if(!labels(accounts)||!labels(banksJa)||!numbers(expenses,11)||!Array.isArray(fundsStart)||fundsStart.length!==6||!fundsStart.every(x=>x===null||validNumber(x))||!Array.isArray(fundsDates)||fundsDates.length!==6||!fundsDates.every(optionalDate)||!validNumber(mileageMinimum)||!validNumber(vehicleStartKm)||!optionalDate(vehicleStartDate)||!validNumber(vehicleOilKm)||!record(maintenance)||!record(school))return null
 const {from,last,target,insuranceDue}=maintenance
 if(!numbers(from,7)||!numbers(target,7)||!Array.isArray(last)||last.length!==7||!last.every(optionalDate)||!optionalDate(insuranceDue))return null
 const {specialUnknown,unknownAfter,breakStart,breakEnd}=school
 if(!Array.isArray(specialUnknown)||!specialUnknown.every(validDate)||!validDate(unknownAfter)||!validDate(breakStart)||!validDate(breakEnd)||breakStart>breakEnd)return null
 // Project known keys only; extra provider metadata must never travel.
 return {accounts,banksJa,expenses,fundsStart,fundsDates,mileageMinimum,vehicleStartKm,vehicleStartDate,vehicleOilKm,maintenance:{from,last,target,insuranceDue},school:{specialUnknown,unknownAfter,breakStart,breakEnd}}
}
