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
 const data=await env.BUCKET?.get(owner+"/vehicle-photo")
 if(!data)return new Response(null,{status:404,headers})
 return new Response(data.body,{headers:{...headers,"Content-Type":"image/jpeg"}})
}
export async function POST(r:Request){
 const user=await getChatGPTUser()
 const owner=ownerOnly(user?.userId)
 if(!owner)return new Response(null,{status:user?403:401,headers})
 if(!env.BUCKET||r.headers.get("content-type")!=="image/jpeg")return new Response(null,{status:400,headers})
 const declared=Number(r.headers.get("content-length"))
 if(Number.isFinite(declared)&&(declared<3||declared>3000000))return new Response(null,{status:400,headers})
 const b=new Uint8Array(await r.arrayBuffer())
 if(b.length<3||b.length>3000000||b[0]!==255||b[1]!==216||b[2]!==255)return new Response(null,{status:400,headers})
 await env.BUCKET.put(owner+"/vehicle-photo",b)
 return Response.json({ok:true},{headers})
}
