import {getChatGPTUser} from "../chatgpt-auth"
import {ownerOnly} from "../owner"
import {env} from "cloudflare:workers"
export const dynamic="force-dynamic"
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
// The vehicle photo lives in private object storage, not in the build
// bundle, so artifact access cannot bypass route authentication.
// Migration: the owner uploads once via POST; GET serves the stored object.
export async function GET(){
 const user=await getChatGPTUser()
 const owner=ownerOnly(user?.userId)
 if(!owner)return new Response(null,{status:user?403:401,headers})
 if(!env.BUCKET)return new Response(null,{status:503,headers})
 try{
  const data=await env.BUCKET.get(owner+"/vehicle-photo")
  if(!data)return new Response(null,{status:404,headers})
  return new Response(data.body,{headers:{...headers,"Content-Type":"image/jpeg"}})
 }catch{return new Response(null,{status:503,headers})}
}
const MAX_PHOTO_BYTES=3000000
export async function POST(r:Request){
 const user=await getChatGPTUser()
 const owner=ownerOnly(user?.userId)
 if(!owner)return new Response(null,{status:user?403:401,headers})
 if(!env.BUCKET)return new Response(null,{status:503,headers})
 if(r.headers.get("content-type")!=="image/jpeg")return new Response(null,{status:415,headers})
 const raw=r.headers.get("content-length")
 const declared=raw===null?null:Number(raw)
 if(raw!==null&&(!/^\d+$/.test(raw)||declared===null||!Number.isSafeInteger(declared)||declared<4))return new Response(null,{status:400,headers})
 if(declared!==null&&declared>MAX_PHOTO_BYTES)return new Response(null,{status:413,headers})
 if(!r.body)return new Response(null,{status:400,headers})
 const reader=r.body.getReader(),chunks:Uint8Array[]=[]
 let size=0
 try{
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   size+=value.length
   if(size>MAX_PHOTO_BYTES){await reader.cancel().catch(()=>{});return new Response(null,{status:413,headers})}
   chunks.push(value)
  }
 }catch{return new Response(null,{status:400,headers})}
 finally{reader.releaseLock()}
 if(size<4||declared!==null&&size!==declared)return new Response(null,{status:400,headers})
 const b=new Uint8Array(size);let offset=0
 for(const chunk of chunks){b.set(chunk,offset);offset+=chunk.length}
 // Basic JPEG signature and end marker check, not a full decoder.
 if(b[0]!==255||b[1]!==216||b[2]!==255||b[size-2]!==255||b[size-1]!==217)return new Response(null,{status:400,headers})
 const key=owner+"/vehicle-photo"
 try{
  await env.BUCKET.put(key,b)
  const saved=await env.BUCKET.get(key)
  if(!saved||saved.size!==size)throw Error("storage")
  const bytes=new Uint8Array(await saved.arrayBuffer())
  if(bytes.length!==size||!bytes.every((v,i)=>v===b[i]))throw Error("storage")
 }catch{return new Response(null,{status:503,headers})}
 return Response.json({ok:true},{headers})
}
