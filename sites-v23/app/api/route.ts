import type {Task} from "../data"
import {getChatGPTUser} from "../chatgpt-auth"
import {read,write,checkpoint,daily,recover} from "../store"
import {resolveBaseline} from "../baseline-response"
import {configuredBaseline} from "../baseline/source"
import {isRecord} from "../request-shape"
export const dynamic="force-dynamic"
async function id(){return (await getChatGPTUser())?.userId || (process.env.NODE_ENV==="development"?"local":null)}
const json=(x:unknown)=>Response.json(x,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
export async function GET(req:Request){
 const owner=await id()
 if(!owner)return new Response(null,{status:401,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const sourceConfig=configuredBaseline()
 const access=await resolveBaseline(owner,sourceConfig,true)
 if(!access.ok)return new Response(null,{status:access.status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const query=new URL(req.url).searchParams
 if(query.has("bootstrap")){
  const log=await read(owner)
  await checkpoint(owner,log).catch(()=>{})
  return json({baseline:access.payload,log,publicFixture:sourceConfig===null})
 }
 const after=Number(query.get("after"))
 if(Number.isSafeInteger(after)&&after>0){
 const delta=await read(owner,after)
 return json({after,delta})
 }
 const log=await read(owner)
 if(new URL(req.url).searchParams.has("backups")){await checkpoint(owner,log);return json(await daily(owner))}
 await checkpoint(owner,log).catch(()=>{})
 return json(log)
}
export async function POST(r:Request){
 const owner=await id()
 if(!owner||!r.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 let parsed:unknown
 try{parsed=await r.json()}catch{return new Response("invalid",{status:400,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})}
 if(!isRecord(parsed))return new Response("invalid",{status:400,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const {rev,changes,settle,op,source}=parsed as {rev:number;changes:Partial<Task>[];settle?:boolean;op?:string;source?:unknown}
 const access=await resolveBaseline(owner,configuredBaseline(),true)
 if(!access.ok)return new Response(null,{status:access.status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 try{return json(op?await recover(owner,rev,op,source,access.payload):await write(owner,rev,changes,settle===true,access.payload))}catch(e){const message=(e as Error).message;if(message==="storage")return new Response("storage",{status:503,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});return new Response(message==="sp"?"sp":"invalid",{status:message==="conflict"?409:400,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})}
}
