// Input order matches Garage: highest odometer first, adjacent full tanks only.
type Fill = {km:number; litres:number; cost:number; date:string; full:boolean}

export function tripDefaults(logs:readonly Fill[]){
  let distance=0, litres=0, intervals=0
  for(let i=0;i+1<logs.length && intervals<3;i++){
    const a=logs[i], b=logs[i+1]
    if(!a.full || !b.full || !a.date || !b.date || a.date<b.date ||
       !(b.km>0 && a.km>b.km && a.litres>0) ||
       !Number.isFinite(a.km) || !Number.isFinite(a.litres)) continue
    distance+=a.km-b.km
    litres+=a.litres
    intervals++
  }
  // Odometer order is only a tie-breaker for fills on the same day.
  let priced:Fill|undefined
  for(const t of logs){
    if(!(t.cost>0 && t.litres>0) || !Number.isFinite(t.cost) || !Number.isFinite(t.litres))continue
    if(typeof t.date!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(t.date))continue
    const day=new Date(t.date+"T00:00:00Z")
    if(!Number.isFinite(day.getTime()) || day.toISOString().slice(0,10)!==t.date)continue
    if(!priced || t.date>priced.date)priced=t
  }
  const rate=distance/litres
  const price=priced ? priced.cost/priced.litres : 0
  return {
    rate:rate>=0.01 && rate<=999 ? String(+rate.toFixed(2)) : "",
    price:price>=0.01 && price<=9999 ? String(+price.toFixed(2)) : "",
    intervals
  }
}

export type TripFields = {km:string; budget:string; rate:string; price:string}
export const limits={km:99999,budget:9999999,rate:999,price:9999}

export function tripNumber(raw:string, field:keyof TripFields){
  const value=raw.trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296)).replace(/[．,，]/g,".")
  const valid=field==="budget" ? /^\d+$/ : /^(?:\d+\.?\d{0,2}|\.\d{1,2})$/
  const n=Number(value)
  return valid.test(value) && n>0 && n<=limits[field] ? n : null
}

export function planTrip(fields:TripFields, round:boolean, oilRemaining:number|null){
  const one=tripNumber(fields.km,"km"), budget=tripNumber(fields.budget,"budget")
  const rate=tripNumber(fields.rate,"rate"), price=tripNumber(fields.price,"price")
  const legs=round?2:1
  const km=one===null ? null : Math.round(one*100)*legs/100
  const litres=km && rate ? km/rate : null
  // Work in hundredths before rounding up to whole yen or down to whole km.
  const yen=km && rate && price ?
    Math.ceil(Math.round(km*100)*Math.round(price*100)/(100*Math.round(rate*100))) : null
  const reach=budget && rate && price ?
    Math.floor(budget*Math.round(rate*100)/(legs*Math.round(price*100))) : null
  const after=km && oilRemaining!==null && Number.isFinite(oilRemaining) ?
    Math.round((oilRemaining-km)*100)/100 : null
  return {km,litres,yen,reach,after,balance:budget && yen ? budget-yen : null}
}
