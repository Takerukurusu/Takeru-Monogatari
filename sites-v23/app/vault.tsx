import {coverage,validDays,mergeRead,type Daily} from "./read-state"
import {pack,unpack,restorePhotos} from "./portable"
import {useState,useEffect,useRef} from "react"
import {Download,Upload,Undo2,Lock,Clock,ShieldCheck} from "lucide-react"
import {EventRow,restore,lastAward,snapshot,hash,tokyo,bike,school,seed} from "./data"
import {L,dateJ,jp,n} from "./language"
const key="mou-offline-1"
export function Vault({l,log,done,refresh,ja,onDenied}:{l:L,log:EventRow[],done:(a:EventRow[])=>void,refresh:()=>void,ja:boolean,onDenied:()=>void}){
 const [days,B]=useState<Daily[]>([]),[note,N]=useState(""),[pending,P]=useState<{op:string,source:unknown,label:string,rev:number}|null>(null),[working,W]=useState(false),[pin,K]=useState(""),[cached,Z]=useState(""),[version,V]=useState(""),[status,H]=useState(0)
 const file=useRef<HTMLInputElement>(null)
 const rev=log.length,last=lastAward(log),latest=days.find(d=>d.state==="verified")
 useEffect(()=>{let live=true;queueMicrotask(()=>{if(live){H(0);B([])}});fetch("/api?backups=1",{cache:"no-store"}).then(async r=>{if(r.status===401||r.status===403){if(live)onDenied();return}if(!r.ok)throw Error();const b:unknown=await r.json();if(!validDays(b))throw Error();if(live){B(b);H(1)}}).catch(()=>{if(live)H(-1)})
 try{const when=JSON.parse(localStorage.getItem(key)||"null")?.when||"";queueMicrotask(()=>{if(live)Z(when)})}catch{}return()=>{live=false}},[rev,onDenied])
 const ask=(op:string,source:unknown,label:string)=>{N("");P({op,source,label,rev})}
 async function confirm(){
 if(!pending||working)return
 if(pending.rev!==rev){P(null);N(l("版本已更新，请重新选择。","版が更新されました。選択し直してください。"));return}
 W(true)
 try{
 const r=await fetch("/api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(pending.op==="import"?{...pending,source:await restorePhotos(pending.source as Parameters<typeof restorePhotos>[0])}:pending)})
 if(r.status===401||r.status===403){onDenied();return}
 if(r.status===409){refresh();throw Error("conflict")}
 if(r.status>=500)throw Error("storage")
 if(!r.ok){if(await r.text()==="sp")throw Error("sp");throw Error("invalid")}
 const x=await r.json() as EventRow[];done(x);N(l("已恢复，原版本仍可找回。","復元しました。以前の版も残ります。"))
  }catch(e){
 const message=(e as Error).message
 N(message==="conflict"?l("存档有新变动，已停止。请重新核对。","更新があります。もう一度確認してください。"):message==="storage"?l("存储服务不可用，请重新读取后核对。","保存先に接続できません。再読込してください。"):message==="sp"?l("请先收回超出原等级的 SP 再撤销。","先に余分なSPを戻してください。"):message==="invalid"?l("恢复失败，请检查备份格式或网络。","復元できません。形式や接続をご確認ください。"):l("恢复结果未确认，请先重新读取。","復元結果を確認できません。再読込してください。"))
 }finally{P(null);W(false)}
 }
 async function download(full=false){
 W(true);N("");try{
 const data=full?null:await snapshot(log)
 const url=URL.createObjectURL(full?await pack(log):new Blob([JSON.stringify(data)],{type:"application/json"}))
 const el=document.createElement("a");el.href=url;el.download="Takeru_Monogatari_SLOT001_REV"+rev+(full?".tgbackup":".json");document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),45000)
 }catch{N(l("导出未完成，请检查网络和照片。","書き出しに失敗しました。"))}finally{W(false)}
 }
 async function inspect(f:File){
 try{W(true)
 const b=await unpack(f),s=b.data
 if(s?.format!=="MOU-001/1"||!Number.isSafeInteger(s.revision)||s.revision<0||await hash(s)!==b.digest||!Array.isArray(s.records)||!Array.isArray(s.log)||s.log.some((e:EventRow)=>e.snap!==undefined))throw Error()
 const rows=mergeRead([],0,s.log),paid=new Set(seed.filter(t=>!t.section&&t.status===2).map(t=>t.id))
 for(const e of rows)if(e.award){if(paid.has(e.task.id))throw Error();paid.add(e.task.id)}
 const result=restore(rows),ids=new Set(s.records.map((t:{id:string})=>t?.id))
 if(result.exp!==s.exp||result.lv!==s.lv||result.sp!==s.sp||ids.size!==s.records.length||result.all.length!==ids.size||result.all.some(t=>!ids.has(t.id)))throw Error()
 ask("import",b,(b.files?l("含照片 ","写真付き ")+b.files.length:l("仅记录，照片依赖原站点","記録のみ"))+" REV "+s.revision+" · "+s.records.length+l(" 条"," 件")+" · "+n(s.exp)+" EXP")
 }catch{P(null);N(l("无法验证文件。请检查备份格式和完整性。","ファイルが不正です。SLOT 001のバックアップを確認してください。"))}finally{W(false)}
 }
 async function offline(){
 W(true)
 try{
 if(!("serviceWorker" in navigator)||!navigator.serviceWorker.controller)throw Error()
 const readerCache="mou-art-takeru-monogatari-2"
 const [html,script]=await Promise.all([caches.match("/reader.html",{cacheName:readerCache}),caches.match("/reader.js",{cacheName:readerCache})])
 const eligible=(r:Response|undefined,types:string[])=>!!r?.ok&&!r.redirected&&!/(?:^|,)\s*(?:private|no-store)(?:\s|,|=|$)/i.test(r.headers.get("cache-control")||"")&&types.includes((r.headers.get("content-type")||"").split(";")[0].trim().toLowerCase())
 if(!eligible(html,["text/html"])||!eligible(script,["text/javascript","application/javascript"]))throw Error()
 const {all,exp,lv}=restore(log),b=bike(all)
 const rows=all.filter(t=>!t.arch&&t.section===0&&t.kind!==7&&t.status!==2&&(t.id!=="q8"||school(tokyo(),all)===1)).map(t=>[t.code,ja?jp(t,"title"):t.title,t.due||t.date,ja?jp(t,"next"):t.next])
 const when=tokyo()+" · REV "+rev,plain={when,exp,lv,km:b.km,due:b.due,rows}
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),enc=new TextEncoder()
 const material=await crypto.subtle.importKey("raw",enc.encode(pin),"PBKDF2",false,["deriveKey"])
 const secret=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},material,{name:"AES-GCM",length:256},false,["encrypt"])
 const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},secret,enc.encode(JSON.stringify(plain)))
 localStorage.setItem(key,JSON.stringify({when,salt:Array.from(salt),iv:Array.from(iv),data:Array.from(new Uint8Array(data))}));Z(when);K("");N(l("本机只读快照已更新。","この端末の閲覧用データを更新しました。"))
 }catch{N(l("离线服务尚不可用，请在独立浏览器重新打开后重试。","オフライン機能が使えません。ブラウザで再度開いてください。"))}finally{W(false)}
 }
 return <section className="vault"><h3><ShieldCheck/>{l("存档保护","セーブ保護")}</h3>
 <small>{status===-1?l("自动备份未核实","自動保存未確認"):status===0?l("正在核对…","確認中…"):!days.length?l("暂无每日备份","日次バックアップなし"):latest?l("最近已核验备份 ","最新の検証済みバックアップ ")+latest.day+" · REV "+latest.rev:l("暂无已核验备份","検証済みバックアップなし")}</small>
 {status===1&&latest&&<small>{l("当前版本 ","現在の版 ")}REV {rev} · {{
 equal:l("版本一致","版が一致"),
 behind:l("后续变更未包含在此备份中","以降の変更はこの保存分に含まれません"),
 ahead:l("备份版本较新，请刷新","保存版の方が新しいため再読込してください"),
 empty:""
 }[coverage(rev,latest)]}</small>}
 {days.some(d=>d.state==="unavailable")&&<small role="status">{l("部分备份无法验证，可选择其他恢复点。","一部のバックアップを検証できません。他の復元先を選択してください。")}</small>}
 <p>{l("保留每天首次备份，日内变更按版本恢复。无访问且后台未运行的日期不生成副本。","毎日の初回分を保持。変更は版ごとに復元。アクセスも定期実行もない日は作成されません。")}</p>
 <div className="pair"><button className="add" disabled={working} onClick={()=>download()}><Download/>{l("记录 JSON","記録 JSON")}</button><button className="add" onClick={()=>file.current?.click()}><Upload/>{l("导入","読込")}</button></div>
 <button className="add" disabled={working} onClick={()=>download(true)}>{l("完整导出 · 含照片","写真付きで保存")}</button><small>{l("备份未加密，含个人资料和账本。含照片请选 .tgbackup，妥善保管。","暗号化されていません。写真付きは .tgbackup を選択し、安全に保管してください。")}</small>
 <input ref={file} type="file" accept=".json,.tgbackup,.mou,application/json,application/octet-stream" hidden style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0];if(f)inspect(f);e.target.value=""}}/>
 <details><summary><Undo2/>{l("撤销上次经验结算","前回の精算を取り消す")}</summary>
 {last.length?<button className="add" onClick={()=>ask("undo",null,last.map(e=>(ja?jp(e.task,"title"):e.task.title)+" −"+e.award+" EXP").join(" / "))}>{last.length} {l("项","件")} · −{last.reduce((a,b)=>a+(b.award||0),0)} EXP</button>:<small>{l("没有可撤销的新增奖励。旧存档的已结算经验受保护。","取り消せる追加報酬なし。過去の初期経験値は保護されています。")}</small>}</details>
 <details><summary><Clock/>{l("按日期或版本恢复","日付・バージョンで復元")}</summary>
 <select aria-label={l("选择恢复点","復元先")} value={version} onChange={e=>V(e.target.value)}><option value="">{l("选择恢复点","復元先を選択")}</option>
 {days.filter(a=>a.rev<rev).map(a=><option value={a.day} key={a.day} disabled={a.state==="unavailable"}>{a.day} · REV {a.rev}{a.state==="unavailable"?l("（不可用）","（利用不可）"):a.state!=="verified"?l("（恢复时核验）","（復元時に検証）"):""}</option>)}
 {log.map((e,i)=>({e,i})).reverse().filter(({e})=>e.protected).map(({e,i})=><option key={"p:"+i} value={"p:"+(i+1)}>{l("恢复前保护点","復元前の保護点")} · REV {i} · {dateJ(new Date(e.stamp))}</option>)}
 {log.map((e,i)=>({e,i})).reverse().filter(({e,i})=>i<rev-1&&e.stamp!==log[i+1].stamp).map(({e,i})=><option key={i} value={i+1}>REV {i+1} · {dateJ(new Date(e.stamp))} · {ja?jp(e.task,"title"):e.task.title}</option>)}</select>
 {version&&<button className="add" onClick={()=>ask(version.startsWith("p:")?"protected":version.includes("-")?"daily":"version",version.startsWith("p:")?Number(version.slice(2)):version.includes("-")?version:+version,l("恢复到 ","復元先 ")+(version.startsWith("p:")?"REV "+(Number(version.slice(2))-1):version.includes("-")?version:"REV "+version))}>{l("预览恢复","復元を確認")}</button>}</details>
 {pending&&<div className="warning"><strong>{pending.label}</strong><p>{l("将改变当前进度、任务及经验，恢复前的历史仍保留。","現在の進捗と経験値が変わります。復元前の履歴は残ります。")}</p><div className="between"><button disabled={working} onClick={()=>P(null)}>{l("取消","取消")}</button><button className="gold" disabled={working} onClick={confirm}>{l("确认执行","実行")}</button></div></div>}
 <details><summary><Lock/>{l("本机离线查看","オフラインで見る")}</summary><small>{l("可选。用本机专用口令加密保存等级、未完成任务和保养里程。手动更新，只读，不上传口令。请勿使用银行或登录密码。","任意。レベル・未完了の予定と整備距離を端末専用の合言葉で暗号化。手動更新、閲覧のみ。合言葉は送信されません。")}</small><input type="password" autoComplete="new-password" placeholder={l("单独设置至少 8 位口令","専用の合言葉・8文字以上")} value={pin} onChange={e=>K(e.target.value)}/><button className="add" disabled={working||pin.length<8} onClick={offline}>{l("加密保存到本机","暗号化して保存")}</button>
 {cached&&<><a href="/reader.html">{cached} · {l("打开","開く")}</a><button onClick={()=>{localStorage.removeItem(key);Z("")}}>{l("移除本机副本","端末のコピーを削除")}</button></>}</details>
 {note&&<p role="status">{note}</p>}</section>
}
