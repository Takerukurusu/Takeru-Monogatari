import {env} from "cloudflare:workers"
import {getChatGPTUser} from "../chatgpt-auth"
import {newSafeMediaId} from "../safe-text"
export const dynamic="force-dynamic"
async function key(){return (await getChatGPTUser())?.userId||(process.env.NODE_ENV==="development"?"preview":null)}
export async function GET(r:Request){
 const who=await key(),file=new URL(r.url).searchParams.get("id")||""
 if(!who||!/^[a-f0-9-]{36}$/.test(file))return new Response(null,{status:403,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const data=await env.BUCKET?.get(who+"/"+file)
 return data?new Response(data.body,{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}}):new Response(null,{status:404,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
}
export async function POST(r:Request){
 const who=await key()
 if(!who||!env.BUCKET||r.headers.get("content-type")!=="image/jpeg"||r.headers.get("x-mou")!=="photo")return new Response(null,{status:403,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const b=new Uint8Array(await r.arrayBuffer())
 if(b.length>3000000||b[0]!==255||b[1]!==216||b[2]!==255)return new Response(null,{status:400,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const id=newSafeMediaId()
 if(!id)return new Response(null,{status:503,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 await env.BUCKET.put(who+"/"+id,b)
 return Response.json({id},{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
}
