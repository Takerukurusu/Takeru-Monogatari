import {env} from "cloudflare:workers"
import {getChatGPTUser} from "../chatgpt-auth"
import {configuredBaseline} from "../baseline/source"
import {requestAdvice,type AdvisorModel} from "../advisor-provider"
export const dynamic="force-dynamic"
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}
const reply=(x:unknown,status=200)=>Response.json(x,{status,headers})
const LIMIT=6000

// The active production gateway must authenticate the actual owner. Never use
// a caller-supplied owner ID, fixture fallback, or development identity here.
async function ownerAllowed(){
 const source=configuredBaseline(),who=await getChatGPTUser()
 return !!source?.ownerId&&who?.userId===source.ownerId
}
function model(){
 const bindings=env as unknown as {AI?:AdvisorModel;MOU_ADVISOR_FREE_ONLY?:string}
 return bindings.MOU_ADVISOR_FREE_ONLY==="1"&&bindings.AI&&typeof bindings.AI.run==="function"?bindings.AI:null
}
async function boundedJson(r:Request){
 const size=r.headers.get("content-length")
 if(size!==null&&(!/^\d+$/.test(size)||Number(size)>LIMIT))return null
 if(!r.body)return null
 const reader=r.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true})
 let bytes=0,text=""
 try{
  for(;;){
   const next=await reader.read()
   if(next.done)break
   bytes+=next.value.byteLength
   if(bytes>LIMIT){await reader.cancel();return null}
   text+=decoder.decode(next.value,{stream:true})
  }
  return JSON.parse(text+decoder.decode())
 }catch{return null}
}
export async function GET(){
 if(!await ownerAllowed())return reply({available:false},403)
 return reply({available:!!model()})
}
export async function POST(r:Request){
 if(!await ownerAllowed())return reply({ok:false,reason:"disabled"},403)
 if(r.headers.get("x-mou")!=="advisor"||r.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({ok:false,reason:"invalid"},400)
 const provider=model()
 if(!provider)return reply({ok:false,reason:"disabled"},503)
 const input=await boundedJson(r)
 const result=await requestAdvice(input,provider)
 return reply(result,result.ok?200:result.reason==="invalid"?400:503)
}
