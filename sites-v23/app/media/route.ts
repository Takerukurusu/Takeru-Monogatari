import {env} from "cloudflare:workers"
import {getChatGPTUser} from "../chatgpt-auth"
import {configuredBaseline} from "../baseline/source"
import {configuredVehiclePhoto} from "./source"
import {newSafeMediaId} from "../safe-text"
export const dynamic="force-dynamic"
async function access(){
 const source=configuredBaseline()
 const who=(await getChatGPTUser())?.userId||(!source&&process.env.NODE_ENV==="development"?"preview":null)
 return {who:source&&(!source.ownerId||who!==source.ownerId)?null:who,privateMode:source!==null}
}
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
const imageHeaders={...headers,"Content-Type":"image/jpeg"}
export async function GET(r:Request){
 const {who,privateMode}=await access(),query=new URL(r.url).searchParams,file=query.get("id")||""
 if(query.has("asset")){
  if(!who||!privateMode)return new Response(null,{status:403,headers})
  if(query.get("asset")!=="vehicle"||query.has("id"))return new Response(null,{status:404,headers})
  try{
   const photo=await configuredVehiclePhoto()
   if(!photo)return new Response(null,{status:404,headers})
   if(!(photo instanceof Uint8Array)||photo.length>3000000||photo[0]!==255||photo[1]!==216||photo[2]!==255)throw Error("media")
   return new Response(photo,{headers:imageHeaders})
  }catch{return new Response(null,{status:503,headers})}
 }
 if(!who||!/^[a-f0-9-]{36}$/.test(file))return new Response(null,{status:403,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const data=await env.BUCKET?.get(who+"/"+file)
 return data?new Response(data.body,{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}}):new Response(null,{status:404,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
}
export async function POST(r:Request){
 const {who}=await access()
 if(new URL(r.url).searchParams.has("asset")||!who||!env.BUCKET||r.headers.get("content-type")!=="image/jpeg"||r.headers.get("x-mou")!=="photo")return new Response(null,{status:403,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const b=new Uint8Array(await r.arrayBuffer())
 if(b.length>3000000||b[0]!==255||b[1]!==216||b[2]!==255)return new Response(null,{status:400,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const id=newSafeMediaId()
 if(!id)return new Response(null,{status:503,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 await env.BUCKET.put(who+"/"+id,b)
 return Response.json({id},{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
}
