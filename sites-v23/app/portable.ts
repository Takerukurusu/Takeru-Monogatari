import {hash,snapshot,type EventRow} from "./data"
const photoIds=(rows:EventRow[])=>[...new Set(rows.map(e=>e.task).filter(t=>[15,16].includes(t.section)&&/^[a-f0-9-]{36}$/.test(t.next)).map(t=>t.next))]
async function digest(b:Blob){
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await b.arrayBuffer())),v=>v.toString(16).padStart(2,"0")).join("")
}
export async function pack(log:EventRow[]){
 const backup=await snapshot(log),parts:Blob[]=[],photos=[]
 for(const id of photoIds(backup.data.log)){
 const r=await fetch("/media?id="+id,{cache:"no-store"})
 if(!r.ok)throw Error()
 const b=await r.blob()
 if(!b.size||b.type!=="image/jpeg")throw Error()
 photos.push({id,size:b.size,sha:await digest(b)});parts.push(b)
 }
 const header=new Blob([JSON.stringify({backup,photos})])
 const len=new DataView(new ArrayBuffer(4));len.setUint32(0,header.size)
 return new Blob(["MOU2",len.buffer,header,...parts],{type:"application/octet-stream"})
}
export async function unpack(f:File){
 if(await f.slice(0,4).text()!=="MOU2")return JSON.parse(await f.text())
 let pos=8+new DataView(await f.slice(4,8).arrayBuffer()).getUint32(0)
 if(pos>f.size)throw Error()
 const {backup,photos}=JSON.parse(await f.slice(8,pos).text())
 const ids=photoIds(backup.data.log)
 if(!Array.isArray(backup.data.records)||!Array.isArray(photos)||photos.length!==ids.length)throw Error()
 const files=[]
 for(const [i,p] of photos.entries()){
 if(p.id!==ids[i]||!Number.isInteger(p.size)||p.size<3||p.size>3000000)throw Error()
 const b=f.slice(pos,pos+p.size,"image/jpeg");pos+=p.size
 const magic=new Uint8Array(await b.slice(0,3).arrayBuffer())
 if(b.size!==p.size||magic[0]!==255||magic[1]!==216||magic[2]!==255||await digest(b)!==p.sha)throw Error()
 files.push({id:p.id,b,sha:p.sha})
 }
 if(pos!==f.size)throw Error()
 return {...backup,files}
}
export async function restorePhotos(source:{files?:{id:string,b:Blob,sha:string}[],data:{records:{section:number,next:string}[],log:EventRow[]}}){
 if(!source.files)return source
 const data=structuredClone(source.data)
 for(const {id,b,sha} of source.files){
 const r=await fetch("/media?id="+id,{cache:"no-store"})
 if(r.ok&&await digest(await r.blob())===sha)continue
 if(!r.ok&&r.status!==404)throw Error()
 let upload=await fetch("/media",{method:"POST",headers:{"Content-Type":"image/jpeg","x-mou":"photo"},body:b})
 if(!upload.ok)upload=await fetch("/media",{method:"POST",headers:{"Content-Type":"image/jpeg","x-mou":"photo"},body:b})
 if(!upload.ok)throw Error()
 const next=(await upload.json() as {id:string}).id
 for(const t of [...data.records,...data.log.map((e:EventRow)=>e.task)])if([15,16].includes(t.section)&&t.next===id)t.next=next
 }
 return {data,digest:await hash(data)}
}
