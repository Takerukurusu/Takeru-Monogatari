import {ownerOnly} from "../owner"
import {getChatGPTUser} from "../chatgpt-auth"
import {read,write,checkpoint,daily,recover,verifyDay} from "../store"
export const dynamic="force-dynamic"
async function id(){return ownerOnly((await getChatGPTUser())?.userId)}
const json=(x:unknown)=>Response.json(x,{headers:{"Cache-Control":"no-store"}})
export async function GET(req:Request){
 const owner=await id()
 if(!owner)return new Response(null,{status:401})
 const after=Number(new URL(req.url).searchParams.get("after"))
 if(Number.isSafeInteger(after)&&after>0){
 const delta=await read(owner,after)
 return json({after,delta})
 }
 const log=await read(owner)
 if(new URL(req.url).searchParams.has("backups")){
  try{
   await checkpoint(owner,log).catch(()=>{})
   const days=await daily(owner)
   // Bound object reads for long histories. Unchecked dates remain selectable;
   // recover always verifies the selected snapshot before a restore.
   const checked=await Promise.all(days.slice(0,7).map(async d=>({...d,state:await verifyDay(owner,d.day).then(()=>"verified",()=>"unavailable")})))
   return json([...checked,...days.slice(7).map(d=>({...d,state:"unchecked"}))])
  }catch{return new Response("storage",{status:503,headers:{"Cache-Control":"no-store"}})}
 }
 await checkpoint(owner,log).catch(()=>{})
 return json(log)
}
export async function POST(r:Request){
 const owner=await id()
 if(!owner||!r.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403})
 try{
  const {rev,changes,settle,op,source}=await r.json() as {rev:number,changes:never[],settle?:boolean,op?:string,source?:unknown}
  return json(op?await recover(owner,rev,op,source):await write(owner,rev,changes,settle===true))
 }catch(e){const message=(e as Error).message;const headers={"Cache-Control":"no-store"};if(message==="storage")return new Response("storage",{status:503,headers});return new Response(message==="sp"?"sp":"invalid",{status:message==="conflict"?409:400,headers})}
}
