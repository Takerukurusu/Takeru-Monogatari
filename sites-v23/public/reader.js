const form=document.querySelector("form"),out=document.querySelector("main"),p=document.querySelector("input")
if(!localStorage.getItem("mou-offline-1")){form.hidden=true;out.textContent="本机没有离线快照。联网后可在存档中心启用。 / オフラインの記録はありません。"}
form.onsubmit=async e=>{
 e.preventDefault()
 try{
 const {salt,iv,data}=JSON.parse(localStorage.getItem("mou-offline-1"))
 const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(p.value),"PBKDF2",false,["deriveKey"])
 const secret=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:new Uint8Array(salt),iterations:600000},k,{name:"AES-GCM",length:256},false,["decrypt"])
 const raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(iv)},secret,new Uint8Array(data))
 const a=JSON.parse(new TextDecoder().decode(raw))
 out.textContent=a.when+" · Lv."+a.lv+" · "+a.exp+" EXP"
 for(const line of [["V161S",a.km+" / "+a.due+" km"],...a.rows]){const b=document.createElement("article");b.textContent=line.filter(Boolean).join("\n");out.append(b)}
 form.hidden=true
 }catch{out.textContent="无法解锁 / 解除できません"}finally{p.value=""}
}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&form.hidden){out.textContent="";form.hidden=false}})
