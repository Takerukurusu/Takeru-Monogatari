import {pack,unpack,restorePhotos,guardedVaultFetch,type BackupSource} from "./portable"
import {useState,useEffect,useRef,useCallback} from "react"
import {Download,Upload,Undo2,Lock,Clock,ShieldCheck} from "lucide-react"
import {type Baseline,EventRow,restore,lastAward,snapshot,hash,tokyo,bike,school,supportedBackupFormat} from "./data"
import {L,dateJ,jp,n} from "./language"
const key="mou-offline-1",genKey=key+"-gen"
type RestoreRequest={op:"import";source:BackupSource}|{op:"undo";source:null}|{op:"daily";source:string}|{op:"version";source:number}
type Pending=RestoreRequest&{label:string;rev:number}
export function Vault({l,log,done,refresh,ja,baseline,onDenied}:{l:L,log:EventRow[],done:(a:EventRow[])=>void,refresh:()=>void,ja:boolean,baseline:Baseline,onDenied:()=>void}){
 const [days,B]=useState<{day:string,rev:number}[]>([]),[note,N]=useState(""),[pending,P]=useState<Pending|null>(null),[working,W]=useState(false),[pin,K]=useState(""),[cached,Z]=useState(""),[version,V]=useState(""),[status,H]=useState(0)
 const file=useRef<HTMLInputElement>(null),gen=useRef(0),chain=useRef<Promise<void>>(Promise.resolve())
 const cancelRef=useRef<HTMLButtonElement|null>(null)
 useEffect(()=>{if(pending)cancelRef.current?.focus()},[pending])
 useEffect(()=>{const on=(e:StorageEvent)=>{if(e.key===genKey){gen.current++;return}if(e.key!==key)return;if(!e.newValue){gen.current++;Z("")}else try{Z(JSON.parse(e.newValue)?.when||"")}catch{}};window.addEventListener("storage",on);return()=>window.removeEventListener("storage",on)},[])
 const active=useRef(true),session=useRef(0)
 const invalidate=useCallback(()=>{active.current=false;session.current++;gen.current++},[])
 useEffect(()=>{active.current=true;return invalidate},[invalidate])
 // Construct the guard only on request, never during React render. Capture
 // this effect lifetime as well as liveness to reject late StrictMode replies.
 const request=useCallback<typeof fetch>((url,init)=>{
 const epoch=session.current
 return guardedVaultFetch(fetch,()=>active.current&&session.current===epoch,()=>{invalidate();onDenied()})(url,init)
 },[invalidate,onDenied])
 const rev=log.length,last=lastAward(log)
 useEffect(()=>{let live=true;request("/api?backups=1",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const b=await r.json() as typeof days;if(live){B(b);H(1)}}).catch(()=>{if(live)H(-1)})
 const timer=window.setTimeout(()=>{try{Z(JSON.parse(localStorage.getItem(key)||"null")?.when||"")}catch{}},0)
 return()=>{live=false;clearTimeout(timer)}},[rev,request])
 const ask=(request:RestoreRequest,label:string)=>{N("");P({...request,label,rev})}
 async function confirm(){
 if(!pending||working)return
 W(true)
 try{
 const r=await request("/api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(pending.op==="import"?{...pending,source:await restorePhotos(pending.source,request)}:pending)})
 if(r.status===409){refresh();throw Error(l("存档有新变动，已停止。请重新核对。","更新があります。もう一度確認してください。"))}
 if(r.status>=500)throw Error(l("存储服务不可用，请重新读取后核对。","保存先に接続できません。再読込してください。"))
 if(!r.ok){if(await r.text()==="sp")throw Error(l("请先收回超出原等级的 SP 再撤销。","先に余分なSPを戻してください。"));throw Error(l("恢复失败，请检查备份格式或网络。","復元できません。形式や接続をご確認ください。"))}
 const x=await r.json() as EventRow[];if(!active.current)return;done(x);N(l("已恢复，原版本仍可找回。","復元しました。以前の版も残ります。"))
 }catch(e){N((e as Error).message)}finally{P(null);W(false)}
 }
 async function download(full=false){
 W(true);N("");try{
 const data=full?null:await snapshot(log,baseline)
 const blob=full?await pack(log,baseline,request):new Blob([JSON.stringify(data)],{type:"application/json"})
 if(!active.current)return
 const url=URL.createObjectURL(blob)
 const el=document.createElement("a");el.href=url;el.download="Takeru_Monogatari_SLOT001_REV"+rev+(full?".tgbackup":".json");document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),45000)
 }catch{N(l("导出未完成，请检查网络和照片。","書き出しに失敗しました。"))}finally{W(false)}
 }
 async function inspect(f:File){
 try{W(true)
 const b=await unpack(f),s=b.data
 if(!s||!supportedBackupFormat(s.format)||await hash(s)!==b.digest||!Array.isArray(s.log)||s.log.some((e:EventRow)=>e.snap)||restore(s.log,tokyo(),baseline).exp!==s.exp)throw Error()
 if(!active.current)return
 ask({op:"import",source:b},(b.files?l("含照片 ","写真付き ")+b.files.length:l("仅记录，照片依赖原站点","記録のみ"))+" REV "+s.revision+" · "+s.records.length+l(" 条"," 件")+" · "+n(s.exp)+" EXP")
 }catch{P(null);N(l("无法验证文件。请检查备份格式和完整性。","ファイルを確認できません。バックアップの形式と完全性を確認してください。"))}finally{W(false)}
 }
 function offline(){const g=gen.current,sg=localStorage.getItem(genKey),run=chain.current.then(()=>offlineOnce(g,sg));chain.current=run.catch(()=>{});return run}
 async function offlineOnce(g:number,sg:string|null){
 W(true)
 try{
 const before=localStorage.getItem(key)
 const stale=()=>{if(!active.current||g!==gen.current||localStorage.getItem(genKey)!==sg||(before&&!localStorage.getItem(key)))return true;try{return (Number(JSON.parse(localStorage.getItem(key)||"null")?.when?.split("REV ")[1])||0)>rev}catch{return false}}
 if(!("serviceWorker" in navigator)||!navigator.serviceWorker.controller)throw Error()
 const [readerHtml,readerJs]=await Promise.all([caches.match("/reader.html"),caches.match("/reader.js")])
 if(!readerHtml||!readerJs){N(l("离线阅读资源未就绪（页面或脚本未缓存），本机副本未更新，原副本保留。请联网重新打开后再试。","オフライン閲覧の準備ができていません（ページまたはスクリプト未保存）。コピーは更新せず、元の版を保持しました。再度開いてお試しください。"));return}
 const {all,exp,lv}=restore(log,tokyo(),baseline),b=bike(all,baseline)
 const rows=all.filter(t=>!t.arch&&t.section===0&&t.kind!==7&&t.status!==2&&(t.id!=="q8"||school(tokyo(),all,baseline)===1)).map(t=>[t.code,ja?jp(t,"title",baseline):t.title,t.due||t.date,ja?jp(t,"next",baseline):t.next])
 const when=tokyo()+" · REV "+rev,plain={when,exp,lv,km:b.km,due:b.due,rows}
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),enc=new TextEncoder()
 const material=await crypto.subtle.importKey("raw",enc.encode(pin),"PBKDF2",false,["deriveKey"])
 const secret=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},material,{name:"AES-GCM",length:256},false,["encrypt"])
 const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},secret,enc.encode(JSON.stringify(plain)))
 if(stale()){N(l("本机副本已移除或已有更新版本，未写回旧快照。","コピーは削除済みか新しい版があるため、古い内容を書き戻しませんでした。"));return}
 localStorage.setItem(key,JSON.stringify({when,salt:Array.from(salt),iv:Array.from(iv),data:Array.from(new Uint8Array(data))}));Z(when);K("");N(l("本机只读快照已更新。","この端末の閲覧用データを更新しました。"))
 }catch{N(l("离线服务尚不可用，请在独立浏览器重新打开后重试。","オフライン機能が使えません。ブラウザで再度開いてください。"))}finally{W(false)}
 }
 return <section className="vault"><h3><ShieldCheck/>{l("存档保护","セーブ保護")}</h3>
 <small>{status===-1?l("自动备份未核实","自動保存未確認"):status===0?l("正在核对…","確認中…"):l("最近备份 ","最新バックアップ ")+days[0]?.day+" · REV "+days[0]?.rev}</small>
 <p>{l("保留每天首次备份，日内变更按版本恢复。无访问且后台未运行的日期不生成副本。","毎日の初回分を保持。変更は版ごとに復元。アクセスも定期実行もない日は作成されません。")}</p>
 <div className="pair"><button type="button" className="add" disabled={working} onClick={()=>download()}><Download/>{l("记录 JSON","記録 JSON")}</button><button type="button" className="add" onClick={()=>file.current?.click()}><Upload/>{l("导入","読込")}</button></div>
 <button type="button" className="add" disabled={working} onClick={()=>download(true)}>{l("完整导出 · 含照片","写真付きで保存")}</button><small>{l("备份未加密，含个人资料和账本。6.3 导出仅支持 6.3 或更新的兼容版本导入；旧版备份仍可导入。含照片请选 .tgbackup，妥善保管。","暗号化されていません。6.3 のバックアップは 6.3 以降の対応版専用です。旧形式も読み込めます。写真付きは .tgbackup を選択し、安全に保管してください。")}</small>
 <details><summary><ShieldCheck/>{l("便携存档体检","バックアップの整合性チェック")}</summary>
 <p>{l("只检查你自行选择的文件，不上传、不导入、不改存档。下载独立 HTML 后，可在支持 Web Crypto 的浏览器离线使用。","選んだファイルだけを検証し、送信・読込・セーブ変更は行いません。HTML を保存すれば Web Crypto 対応ブラウザーでオフライン利用できます。")}</p>
 <p><a href="/portable-inspector.html" target="_blank" rel="noopener noreferrer">{l("打开体检工具（新标签）","チェックツールを開く（別タブ）")}</a></p>
 <p><a href="/portable-inspector.html" download="Takeru_Monogatari_Backup_Inspector.html">{l("下载离线 HTML","オフライン HTML を保存")}</a></p>
 </details>
 <input ref={file} type="file" accept=".json,.tgbackup,.mou,application/json,application/octet-stream" hidden style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0];if(f)inspect(f);e.target.value=""}}/>
 <details><summary><Undo2/>{l("撤销上次经验结算","前回の精算を取り消す")}</summary>
 {last.length?<button type="button" className="add" onClick={()=>ask({op:"undo",source:null},last.map(e=>(ja?jp(e.task,"title",baseline):e.task.title)+" −"+e.award+" EXP").join(" / "))}>{last.length} {l("项","件")} · −{last.reduce((a,b)=>a+(b.award||0),0)} EXP</button>:<small>{l("没有可撤销的新增奖励。旧存档的已结算经验受保护。","取り消せる追加報酬なし。過去の初期経験値は保護されています。")}</small>}</details>
 <details><summary><Clock/>{l("按日期或版本恢复","日付・バージョンで復元")}</summary>
 <select aria-label={l("选择恢复点","復元先")} value={version} onChange={e=>V(e.target.value)}><option value="">{l("选择恢复点","復元先を選択")}</option>
 {days.filter(a=>a.rev<rev).map(a=><option value={a.day} key={a.day}>{a.day} · REV {a.rev}</option>)}
 {log.map((e,i)=>({e,i})).reverse().filter(({e,i})=>i<rev-1&&e.stamp!==log[i+1].stamp).map(({e,i})=><option key={i} value={i+1}>REV {i+1} · {dateJ(new Date(e.stamp))} · {ja?jp(e.task,"title",baseline):e.task.title}</option>)}</select>
 {version&&<button type="button" className="add" onClick={()=>ask(version.includes("-")?{op:"daily",source:version}:{op:"version",source:+version},l("恢复到 ","復元先 ")+(version.includes("-")?version:"REV "+version))}>{l("预览恢复","復元を確認")}</button>}</details>
 {pending&&<div className="warning" role="alertdialog" aria-labelledby="vault-pending-label" aria-describedby="vault-pending-desc" onKeyDown={e=>{if(e.key==="Escape"&&!working)P(null)}}><strong id="vault-pending-label">{pending.label}</strong><p id="vault-pending-desc">{l("将改变当前进度、任务及经验，恢复前的历史仍保留。","現在の進捗と経験値が変わります。復元前の履歴は残ります。")}</p><div className="between"><button ref={cancelRef} type="button" disabled={working} onClick={()=>P(null)}>{l("取消","取消")}</button><button type="button" className="gold" disabled={working} onClick={confirm}>{l("确认执行","実行")}</button></div></div>}
 <details><summary><Lock/>{l("本机离线查看","オフラインで見る")}</summary><small>{l("可选。用本机专用口令加密保存等级、未完成任务和保养里程。手动更新，只读，不上传口令。请勿使用银行或登录密码。","任意。レベル・未完了の予定と整備距離を端末専用の合言葉で暗号化。手動更新、閲覧のみ。合言葉は送信されません。")}</small><input type="password" aria-label={l("本机离线口令","オフライン用の合言葉")} autoComplete="new-password" placeholder={l("单独设置至少 8 位口令","専用の合言葉・8文字以上")} value={pin} onChange={e=>K(e.target.value)}/><button type="button" className="add" disabled={working||pin.length<8} onClick={offline}>{l("加密保存到本机","暗号化して保存")}</button>
 {cached&&<><a href="/reader.html">{cached} · {l("打开","開く")}</a><button type="button" onClick={()=>{gen.current++;try{localStorage.setItem(genKey,String((Number(localStorage.getItem(genKey))||0)+1))}catch{}try{localStorage.removeItem(key);Z("");K("");N(l("本机副本已移除。","端末のコピーを削除しました。"))}catch{K("");N(l("本机副本未能移除，请重试。","端末のコピーを削除できませんでした。再度お試しください。"))}}}>{l("移除本机副本","端末のコピーを削除")}</button></>}</details>
 {note&&<p role="status">{note}</p>}</section>
}
