import {hash,snapshot,type Baseline,type EventRow} from "./data"
import {safeText} from "./safe-text"
const photoIds=(rows:EventRow[])=>[...new Set(rows.map(e=>e.task).filter(t=>[15,16].includes(t.section)&&/^[a-f0-9-]{36}$/.test(t.next)).map(t=>t.next))]
async function digest(b:Blob){
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await b.arrayBuffer())),v=>v.toString(16).padStart(2,"0")).join("")
}
// Keep callers on the same authorized session across the photo/record requests.
export function guardedVaultFetch(fetcher:typeof fetch,active:()=>boolean,deny:()=>void):typeof fetch{
 return async (url,init)=>{
  if(!active())throw Error()
  const r=await fetcher(url,init)
  if(!active())throw Error()
  if(r.status===401||r.status===403){deny();throw Error()}
  return r
 }
}
export async function pack(log:EventRow[],baseline:Baseline,request:typeof fetch=fetch){
 const backup=await snapshot(log,baseline),parts:Blob[]=[],photos=[]
 for(const id of photoIds(backup.data.log)){
 const r=await request("/media?id="+id,{cache:"no-store"})
 if(!r.ok)throw Error()
 const b=await r.blob()
 if(!b.size||b.type!=="image/jpeg")throw Error()
 photos.push({id,size:b.size,sha:await digest(b)});parts.push(b)
 }
 const header=new Blob([JSON.stringify({backup,photos})])
 const len=new DataView(new ArrayBuffer(4));len.setUint32(0,header.size)
 return new Blob(["MOU2",len.buffer,header,...parts],{type:"application/octet-stream"})
}
export type BackupSource=Awaited<ReturnType<typeof snapshot>>&{files?:{id:string;b:Blob;sha:string}[]}
export async function unpack(f:File):Promise<BackupSource>{
 if(await f.slice(0,4).text()!=="MOU2")return JSON.parse(await f.text())
 let pos=8+new DataView(await f.slice(4,8).arrayBuffer()).getUint32(0)
 if(pos>f.size)throw Error()
 const {backup,photos}=JSON.parse(await f.slice(8,pos).text())
 const ids=photoIds(backup.data.log)
 if(!Array.isArray(photos)||photos.length!==ids.length)throw Error()
 const files=[]
 for(const [i,p] of photos.entries()){
 if(p.id!==ids[i]||!Number.isInteger(p.size)||p.size<3||p.size>3000000)throw Error()
 const b=f.slice(pos,pos+p.size,"image/jpeg");pos+=p.size
 if(await digest(b)!==p.sha)throw Error()
 files.push({id:p.id,b,sha:p.sha})
 }
 if(pos!==f.size)throw Error()
 return {...backup,files}
}
export async function restorePhotos(source:BackupSource,request:typeof fetch=fetch){
 if(!source.files)return source
 const data=structuredClone(source.data)
 for(const {id,b,sha} of source.files){
 const r=await request("/media?id="+id,{cache:"no-store"})
 // Keep an existing object only when its id can also be saved as text;
 // an older id the safe-text rule rejects is re-uploaded under a new
 // safe id below and remapped, instead of failing the whole restore.
 if(r.ok&&safeText(id)&&await digest(await r.blob())===sha)continue
 if(!r.ok&&r.status!==404)throw Error()
 const upload=await request("/media",{method:"POST",headers:{"Content-Type":"image/jpeg","x-mou":"photo"},body:b})
 if(!upload.ok)throw Error()
 const next=(await upload.json() as {id:string}).id
 for(const t of [...data.records,...data.log.map((e:EventRow)=>e.task)])if([15,16].includes(t.section)&&t.next===id)t.next=next
 }
 return {data,digest:await hash(data)}
}
