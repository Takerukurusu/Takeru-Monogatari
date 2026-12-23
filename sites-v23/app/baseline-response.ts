import {fixtureBaseline,PUBLIC_FIXTURE_DATE} from "./data"
import {parseBaseline,type BaselinePayload} from "./baseline-contract"
export type {BaselinePayload} from "./baseline-contract"

// Versioned transport contract; private deployments must keep their configured
// source server-side. The default public build remains unconfigured.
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
  const payload=parseBaseline(await source.load())
  if(!payload)throw Error("baseline")
  // Never serialize the source object or owner ID.
  return {ok:true,payload}
 }catch{return {ok:false,status:503}}
}
export async function baselineResponse(userId:string|null,source:BaselineSource|null):Promise<Response>{
 const result=await resolveBaseline(userId,source)
 return result.ok?Response.json(result.payload,{headers}):new Response(null,{status:result.status,headers})
}
