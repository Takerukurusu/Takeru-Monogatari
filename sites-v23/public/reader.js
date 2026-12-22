const form=document.querySelector("form"),out=document.querySelector("main"),p=document.querySelector("input"),key="mou-offline-1"
let gen=0,gone=false
function cleared(){gen++;gone=true;p.value="";out.textContent="本机没有离线快照。联网后可在存档中心启用。 / オフラインの記録はありません。";form.hidden=true}
if(!localStorage.getItem(key))cleared()
// A new typing action invalidates any pending unlock, independently of submit.
p.oninput=()=>{gen++}
window.addEventListener("storage",e=>{if(e.key!==key)return;if(!e.newValue)cleared();else if(gone){gone=false;out.textContent="";form.hidden=false}})
form.onsubmit=async e=>{
 e.preventDefault()
 const g=++gen,snapshot=localStorage.getItem(key),submitted=p.value
 const stale=()=>g!==gen||p.value!==submitted
 try{
  const {salt,iv,data}=JSON.parse(snapshot)
  const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(submitted),"PBKDF2",false,["deriveKey"])
  const secret=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:new Uint8Array(salt),iterations:600000},k,{name:"AES-GCM",length:256},false,["decrypt"])
  if(stale())return
  const raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(iv)},secret,new Uint8Array(data))
  if(stale())return
  if(localStorage.getItem(key)!==snapshot){if(localStorage.getItem(key)){out.textContent="";gone=false;form.hidden=false}else cleared();return}
  const a=JSON.parse(new TextDecoder().decode(raw))
  out.textContent=a.when+" · Lv."+a.lv+" · "+a.exp+" EXP"
  for(const line of [["V161S",a.km+" / "+a.due+" km"],...a.rows]){const b=document.createElement("article");b.textContent=line.filter(Boolean).join("\n");out.append(b)}
  form.hidden=true
 }catch{if(!stale()&&localStorage.getItem(key)===snapshot)out.textContent="无法解锁 / 解除できません"}finally{if(!stale())p.value=""}
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)return;gen++;p.value="";out.textContent="";if(localStorage.getItem(key)){gone=false;form.hidden=false}else cleared()})
