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
const PHOTO_LIMIT=3000000
// Fixed owner-scoped slot is separate from UUID-linked album/task photos.
// A single atomic put replaces the display image without mutating a save.
const vehicleKey=(owner:string)=>owner+"/vehicle/current.jpg"
function jpeg(b:Uint8Array){return b.length>5&&b.length<=PHOTO_LIMIT&&b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217}
async function boundedPhoto(r:Request){
 const size=r.headers.get("content-length")
 if(size!==null&&(!/^\d+$/.test(size)||Number(size)>PHOTO_LIMIT))return null
 if(!r.body)return null
 const reader=r.body.getReader(),chunks:Uint8Array[]=[]
 let n=0
 try{
  for(;;){const next=await reader.read();if(next.done)break
   n+=next.value.byteLength
   if(n>PHOTO_LIMIT){await reader.cancel();return null}
   chunks.push(next.value)
  }
 }finally{reader.releaseLock()}
 const b=new Uint8Array(n)
 let pos=0
 for(const chunk of chunks){b.set(chunk,pos);pos+=chunk.byteLength}
 return jpeg(b)?b:null
}
export async function GET(r:Request){
 const {who,privateMode}=await access(),query=new URL(r.url).searchParams,file=query.get("id")||""
 if(query.has("asset")){
  if(!who||!privateMode)return new Response(null,{status:403,headers})
  if(query.get("asset")!=="vehicle"||query.getAll("asset").length!==1||query.has("id"))return new Response(null,{status:404,headers})
  try{
   const stored=await env.BUCKET?.get(vehicleKey(who))
   if(stored){
    if(stored.size>PHOTO_LIMIT)throw Error("media")
    const b=new Uint8Array(await stored.arrayBuffer())
    if(!jpeg(b))throw Error("media")
    return new Response(b,{headers:imageHeaders})
   }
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
 const {who,privateMode}=await access(),query=new URL(r.url).searchParams
 if(query.has("asset")){
  if(!who||!privateMode||!env.BUCKET||query.get("asset")!=="vehicle"||query.getAll("asset").length!==1||query.has("id")||r.headers.get("content-type")!=="image/jpeg"||r.headers.get("x-mou")!=="vehicle-photo")return new Response(null,{status:403,headers})
  try{
   const photo=await boundedPhoto(r)
   if(!photo)return new Response(null,{status:400,headers})
   const result=await env.BUCKET.put(vehicleKey(who),photo,{httpMetadata:{contentType:"image/jpeg"}})
   if(!result)return new Response(null,{status:503,headers})
   return Response.json({ok:true},{headers})
  }catch{return new Response(null,{status:503,headers})}
 }
 if(!who||!env.BUCKET||r.headers.get("content-type")!=="image/jpeg"||r.headers.get("x-mou")!=="photo")return new Response(null,{status:403,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const b=new Uint8Array(await r.arrayBuffer())
 if(b.length>3000000||b[0]!==255||b[1]!==216||b[2]!==255)return new Response(null,{status:400,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 const id=newSafeMediaId()
 if(!id)return new Response(null,{status:503,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
 await env.BUCKET.put(who+"/"+id,b)
 return Response.json({id},{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
}
