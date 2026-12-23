import {blank,fixtureBaseline,PUBLIC_FIXTURE_DATE,type Baseline} from "./data"

// Versioned transport contract; private deployments must keep their configured
// source server-side. The default public build remains unconfigured.
export type BaselinePayload = Baseline & {version:1, date:string}
export type BaselineSource = {ownerId:string, load:()=>BaselinePayload|Promise<BaselinePayload>}
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}
type Resolution={ok:true,payload:BaselinePayload}|{ok:false,status:401|403|503}
// Public fixture builds preserve legacy API behavior. Once a private source is
// configured, every storage request must resolve the same owner-only baseline.
export async function resolveBaseline(userId:string|null,source:BaselineSource|null,allowPublicFixture=false):Promise<Resolution>{
 if(!userId)return {ok:false,status:401}
 if(!source&&allowPublicFixture)return {ok:true,payload:{version:1,date:PUBLIC_FIXTURE_DATE,...fixtureBaseline}}
 // Exact, nonempty platform user ID only; never email, query, or client input.
 if(!source||!source.ownerId||userId!==source.ownerId)return {ok:false,status:403}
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
  return {ok:true,payload:{version:1,date:payload.date,xp:payload.xp,tasks:payload.tasks}}
 }catch{return {ok:false,status:503}}
}
export async function baselineResponse(userId:string|null,source:BaselineSource|null):Promise<Response>{
 const result=await resolveBaseline(userId,source)
 return result.ok?Response.json(result.payload,{headers}):new Response(null,{status:result.status,headers})
}
