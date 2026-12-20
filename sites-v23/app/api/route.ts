import {ownerOnly} from "../owner"
import {getChatGPTUser} from "../chatgpt-auth"
import {read,write,checkpoint,daily,recover,verifyDay} from "../store"
export const dynamic="force-dynamic"
async function id(){return ownerOnly((await getChatGPTUser())?.userId)}
const headers={"Cache-Control":"no-store"}
const json=(x:unknown)=>Response.json(x,{headers})
export async function GET(req:Request){
 try{
 const owner=await id()
 if(!owner)return new Response(null,{status:401,headers})
 const params=new URL(req.url).searchParams
 const offset=params.get("after"),after=offset===null?0:Number(offset)
 if(offset!==null&&(!/^\d+$/.test(offset)||!Number.isSafeInteger(after)||after<0))return new Response("invalid",{status:400,headers})
 if(after>0){
 const delta=await read(owner,after)
 return json({after,delta})
 }
 const log=await read(owner)
 if(params.has("backups")){
   await checkpoint(owner,log).catch(()=>{})
   const days=await daily(owner)
   // Bound object reads for long histories. Unchecked dates remain selectable.
   const checked=await Promise.all(days.slice(0,7).map(async d=>({...d,state:await verifyDay(owner,d.day).then(()=>"verified",()=>"unavailable")})))
   return json([...checked,...days.slice(7).map(d=>({...d,state:"unchecked"}))])
 }
 await checkpoint(owner,log).catch(()=>{})
 return json(log)
 }catch{return new Response("storage",{status:503,headers})}
}
export async function POST(r:Request){
 let owner:string|null|undefined
 try{owner=await id()}catch{return new Response("storage",{status:503,headers})}
 try{
 if(!owner||!r.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403,headers})
  const {rev,changes,settle,op,source}=await r.json() as {rev:number,changes:never[],settle?:boolean,op?:string,source?:unknown}
  return json(op?await recover(owner,rev,op,source):await write(owner,rev,changes,settle===true))
 }catch(e){const message=(e as Error).message;if(message==="storage")return new Response("storage",{status:503,headers});return new Response(message==="sp"?"sp":"invalid",{status:message==="conflict"?409:400,headers})}
}
