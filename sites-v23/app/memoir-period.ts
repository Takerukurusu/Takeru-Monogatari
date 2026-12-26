// Compare the timeline's Tokyo calendar days, never the browser clock.
function validDay(day:string){
  if(!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)) return false
  const ms=Date.parse(day+"T00:00:00Z")
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10)===day
}

export function memoirPeriod<T extends {d:string}>(eligible:readonly T[],today:string,period:string){
  const lookingBack=period==="day" || period==="month"
  const year=today.slice(0,4), month=today.slice(5,7), day=today.slice(8)
  const ready=validDay(today)
  let monthCount=0, dayCount=0
  const rows=eligible.filter(({d})=>{
    const pastMonth=ready && d.slice(0,4)<year && d.slice(5,7)===month && validDay(d)
    const sameDay=pastMonth && d.slice(8)===day
    if(pastMonth) monthCount++
    if(sameDay) dayCount++
    if(period==="day") return sameDay
    if(period==="month") return pastMonth
    return !period || d.startsWith(period)
  })
  return {rows,dayCount,monthCount,lookingBack}
}
