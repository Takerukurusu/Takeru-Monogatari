"use client"
import {useEffect,useRef,useState} from "react"
import type {L} from "./language"

const URL_VEHICLE="/media?asset=vehicle"
const MAX_PHOTO=3000000
async function jpegFile(file:File){
 if(!file.size||file.size>25000000)throw Error("size")
 let source:ImageBitmap|HTMLImageElement|undefined, cleanup=()=>{}
 try{
  try{const bitmap=await createImageBitmap(file);source=bitmap;cleanup=()=>bitmap.close()}
  catch{
   const url=URL.createObjectURL(file);cleanup=()=>URL.revokeObjectURL(url)
   const img=new Image();img.src=url;await img.decode();source=img
  }
  const w=source instanceof HTMLImageElement?source.naturalWidth:source.width
  const h=source instanceof HTMLImageElement?source.naturalHeight:source.height
  if(!w||!h)throw Error("decode")
  const scale=Math.min(1,1500/Math.max(w,h)),canvas=document.createElement("canvas")
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("canvas")
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(source,0,0,canvas.width,canvas.height)
  const b=await new Promise<Blob>((res,rej)=>canvas.toBlob(v=>v?res(v):rej(),"image/jpeg",.85))
  if(!b.size||b.size>MAX_PHOTO||b.type!=="image/jpeg")throw Error("size")
  return b
 }finally{cleanup()}
}
async function identical(a:Blob,b:Blob){
 if(a.size!==b.size||b.type!=="image/jpeg")return false
 const [x,y]=await Promise.all([crypto.subtle.digest("SHA-256",await a.arrayBuffer()),crypto.subtle.digest("SHA-256",await b.arrayBuffer())])
 const expected=new Uint8Array(y)
 return new Uint8Array(x).every((v,i)=>v===expected[i])
}

// Separate UI path from ordinary save records and rewards. Selecting a
// file never writes; only the explicit replacement button does.
export function GarageVehicleUpload({l,onVerified}:{l:L,onVerified:()=>void}){
 const [file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[status,setStatus]=useState("")
 const input=useRef<HTMLInputElement>(null),active=useRef<AbortController|null>(null)
 useEffect(()=>()=>active.current?.abort(),[])
 async function replace(){
  if(!file||active.current)return
  const operation=new AbortController();active.current=operation;setBusy(true);setStatus(l("正在处理照片…","写真を処理中…"))
  const current=()=>active.current===operation&&!operation.signal.aborted
  // Bound each request on a slow network so busy cannot hang forever.
  // A timeout aborts only that request: a timed-out POST may still have
  // landed, so it falls through to the readback verify below with its
  // own fresh bound. Only unmount aborts the whole operation.
  const bounded=async(init:RequestInit)=>{
   const req=new AbortController();let expired=false
   const timer=setTimeout(()=>{expired=true;req.abort()},30000)
   const relay=()=>req.abort()
   operation.signal.addEventListener("abort",relay,{once:true})
   try{return await fetch(URL_VEHICLE,{...init,signal:req.signal})}
   catch(error){if(expired)throw Error("timeout");throw error}
   finally{clearTimeout(timer);operation.signal.removeEventListener("abort",relay)}
  }
  try{
   const photo=await jpegFile(file)
   if(!current())return
   let definiteFailure=false
   try{
    const result=await bounded({method:"POST",headers:{"Content-Type":"image/jpeg","x-mou":"vehicle-photo"},body:photo})
    definiteFailure=result.status===400||result.status===401||result.status===403
   }catch{/* The request may have reached storage; verify instead of retrying. */}
   if(!current())return
   if(definiteFailure){setStatus(l("照片未接受，请确认身份或重选文件。","写真を受け付けられません。再選択してください。"));return}
   const r=await bounded({cache:"no-store"})
   if(r.ok&&await identical(photo,await r.blob())&&current()){
    onVerified();setFile(null);if(input.current)input.current.value=""
    setStatus(l("实车照片已更新，服务器核对一致。","実車写真を更新・確認しました。"))
   }else if(current()){onVerified();setStatus(l("未能确认替换结果，已刷新当前照片。","更新結果を確認できません。現在の写真を再表示しました。"))}
  }catch{if(current())setStatus(l("照片处理或核对失败，请检查当前照片后重试。","写真の処理・確認に失敗しました。"))}
  finally{if(current()){active.current=null;setBusy(false)}}
 }
 return <section>
  <h3>{l("实车照片","実車写真")}</h3>
  <label>{l("选择新照片","新しい写真を選択")}<input ref={input} type="file" accept="image/*" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]??null);setStatus("")}}/></label>
  <div className="chips"><button type="button" disabled={!file||busy} onClick={()=>void replace()}>{l("确认替换","写真を更新")}</button><a href={URL_VEHICLE} download="vehicle.jpg" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",minHeight:44,padding:"0 12px",color:"#f5d78a",border:"1px solid #806337",borderRadius:8,textDecoration:"none"}}>{l("保存原图","写真を保存")}</a></div>
  <small role="status">{status||l("仅本人可查看、替换；车照可单独下载备份。不会改动任务存档。","本人のみ閲覧・変更できます。写真は個別保存でき、セーブデータは変更しません。")}</small>
 </section>
}
