import {blank,type Baseline} from "./data"

// Versioned transport contract; private deployments must keep their configured
// source server-side. The default public build remains unconfigured.
export type BaselinePayload = Baseline & {version:1, date:string}
export type BaselineSource = {ownerId:string, load:()=>BaselinePayload|Promise<BaselinePayload>}
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}
export async function baselineResponse(userId:string|null,source:BaselineSource|null):Promise<Response>{
 if(!userId)return new Response(null,{status:401,headers})
 // Exact, nonempty platform user ID only; never email, query, or client input.
 if(!source||!source.ownerId||userId!==source.ownerId)return new Response(null,{status:403,headers})
 try{
  const payload=await source.load()
  if(payload.version!==1||!Number.isSafeInteger(payload.xp)||payload.xp<0||!Array.isArray(payload.tasks)||!payload.tasks.length||!/^\d{4}-\d{2}-\d{2}$/.test(payload.date))throw Error("baseline")
  const date=new Date(payload.date+"T00:00:00Z")
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==payload.date)throw Error("baseline")
  const ids=new Set<string>()
  for(const task of payload.tasks){
   if(!task||typeof task.id!=="string"||!task.id||ids.has(task.id))throw Error("baseline")
   for(const [key,value] of Object.entries(blank)){
    const field=task[key as keyof typeof blank]
    if(typeof field!==typeof value||(typeof field==="number"&&!Number.isFinite(field)))throw Error("baseline")
   }
   if(task.prerequisiteId!==undefined&&typeof task.prerequisiteId!=="string")throw Error("baseline")
   ids.add(task.id)
  }
  // Never serialize the source object or owner ID.
  return Response.json({version:1,date:payload.date,xp:payload.xp,tasks:payload.tasks},{headers})
 }catch{return new Response(null,{status:503,headers})}
}
