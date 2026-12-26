import Dexie from "dexie"
import {mapRevision} from "./scene-map-art"

// One disposable preview of the public, unlabelled background. No DOM capture.
export async function preview(image?:HTMLImageElement):Promise<string|undefined>{
 const db=new Dexie("narita-map-art")
 db.version(1).stores({art:"id"})
 try{
  const table=db.table("art")
  const row=await table.get("overview")
  if(row?.revision===mapRevision&&typeof row.url==="string"&&row.url.length<=240000&&
     /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(row.url))return row.url
  if(!image||image.naturalWidth!==1600||image.naturalHeight!==1200)return
  const c=document.createElement("canvas")
  c.width=640;c.height=480
  const ctx=c.getContext("2d")
  if(!ctx)return
  ctx.drawImage(image,0,0,c.width,c.height)
  const url=c.toDataURL("image/webp",.72)
  if(url.startsWith("data:image/webp;")&&url.length<=240000)
   await table.put({id:"overview",revision:mapRevision,url})
 }finally{db.close()}
}
