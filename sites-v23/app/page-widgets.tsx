"use client"
import {useEffect,useRef,useState,type RefObject,type ReactNode,type ComponentProps} from "react"
import {onDemand} from "./on-demand"
import type {GaragePanel as GaragePanelType} from "./garage-panel"
import type {AnnualPanel as AnnualPanelType} from "./annual-panel"
import type {Chronicle as ChronicleType} from "./Chronicle"
import {ChevronDown,Settings,CalendarDays,Save} from "./hud-tool-icons"
import {Swords,UserRound,Backpack,Trophy,BookMarked,Users,History,Bike,Compass,Music} from "lucide-react"
import {Emblem} from "./Emblem"
import type {Task,EventRow} from "./data"

// Index select: clamp the shown value through indexChoice so a saved
// out-of-range index (task cat/status/action/kind, a missed year
// lookup) shows item 0 instead of a blank select; picking still saves
// exactly that index.
export function Select({items,v,set,label}:{items:string[],v:number,set:(i:number)=>void,label:string}){return <span className="sel"><select aria-label={label} value={indexChoice(v,items.length)} onChange={e=>set(+e.target.value)}>{items.map((a,i)=><option key={i} value={i}>{a}</option>)}</select><ChevronDown/></span>}
// Toast + reward notice: a per-notice counter so repeating the same
// text (two saves in a row) restarts the 2.4s timer and, keyed by the
// counter at the call site, re-announces instead of React bailing out
// on identical string state. Split out of page.tsx (ratchet, #95).
export function useNotice(){
 const [toast,T]=useState(""),[fx,FX]=useState(""),[n,N]=useState(0)
 useEffect(()=>{if(toast||fx){const id=setTimeout(()=>{T("");FX("")},2400);return()=>clearTimeout(id)}},[toast,fx,n])
 const show=(s:string)=>{T(s);if(s)N(v=>v+1)},celebrate=(s:string)=>{FX(s);if(s)N(v=>v+1)}
 return {toast,fx,n,show,celebrate}
}
export function LoadingSkeleton(){return <div className="readSkeleton" aria-hidden="true"><span/><span/><span/></div>}
// Edit/report dialog focus: remember the opener, focus the quick field (or
// first field, never the close X first), restore focus on close.
export function useModalFocus(modal:RefObject<HTMLDialogElement|null>,open:boolean){
 const opener=useRef<HTMLElement|null>(null)
 useEffect(()=>{if(open){opener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;modal.current?.showModal();modal.current?.querySelector<HTMLElement>('[data-quick-focus="true"],input,select,textarea')?.focus()}else{modal.current?.close();opener.current?.focus();opener.current=null}},[modal,open])
}
// Overlay return focus: when an overlay that replaced its opener closes
// (open->closed edge only, never initial mount), hand focus back to the
// opener by id instead of dropping it to the body. Split out of page.tsx.
export function useReturnFocus(open:boolean,id:string){
 const was=useRef(false)
 useEffect(()=>{if(was.current&&!open&&!document.querySelector("dialog[open]"))document.getElementById(id)?.focus();was.current=open},[open,id])
}
// Escape closes an open overlay (quick entry, global search): while
// open, an unconsumed Escape closes it instead of leaving keyboard
// users to Tab to a close button. Escape during IME composition
// (isComposing, or legacy keyCode 229) only cancels the candidate in
// the overlay's text input, so it must not close the overlay and
// lose the input. Split out of page.tsx (#95).
export function useEscapeClose(open:boolean,close:()=>void){
 useEffect(()=>{if(!open)return;const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!e.isComposing&&e.keyCode!==229&&!e.defaultPrevented){e.preventDefault();close()}};window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey)},[open,close])
}
// Ctrl/Cmd+K opens global search, but only while enabled: page disables
// it under the edit dialog, the map and the room, where the search
// overlay is not rendered and would otherwise pop up uninvited once
// that layer closes. Split out of page.tsx (#95).
export function useSearchShortcut(enabled:boolean,open:()=>void){
 useEffect(()=>{if(!enabled)return;const onKey=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();open()}};window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey)},[enabled,open])
}
// Bottom main navigation: named landmark, current page announced with
// aria-current instead of only the visual "on" class. Split out of
// page.tsx, which is under a shrink-only size ratchet (#95).
export function BottomNav({view,go,l}:{view:number,go:(i:number)=>void,l:(c:string,j:string)=>string}){
 return <nav aria-label={l("主导航","メインナビ")}>{[0,1,6,2,5].map(i=><button className={view===i?"on":""} aria-current={view===i?"page":undefined} key={i} onClick={()=>go(i)}><Emblem i={i}/>{l(["主界面","任务","角色","","","档案","车库"][i],["ホーム","クエスト","キャラ","","","記録","バイク"][i])}</button>)}</nav>
}
// Batch-selection bar: cancel plus the batch-operation dialog trigger
// with its count. Split out of page.tsx (shrink-only ratchet, #95).
export function BatchBar({count,l,onCancel,onOpen}:{count:number,l:(c:string,j:string)=>string,onCancel:()=>void,onOpen:()=>void}){
 return <div className="batch"><button onClick={onCancel}>{l("取消","キャンセル")}</button><button className="gold" aria-haspopup="dialog" onClick={onOpen}>{l("批量操作","一括操作")} · {count}</button></div>
}

// Settings on/off row: visible ON/OFF plus aria-pressed, so the state is
// announced, not only seen. Split out of page.tsx (shrink-only ratchet).
export function ToggleLine({on,onClick,children}:{on:boolean,onClick:()=>void,children:ReactNode}){
 return <button type="button" className="line" aria-pressed={on} onClick={onClick}>{children}<em>{on?"ON":"OFF"}</em></button>
}

// Selected tab/chip: visual "on"/"chosen" class plus aria-pressed, so
// the current choice is announced, not only coloured. Split out of
// page.tsx (shrink-only ratchet).
export function Pick({on,c="on",expanded,controls,onClick,children}:{on:boolean,c?:string,expanded?:boolean,controls?:string,onClick:()=>void,children:ReactNode}){
 return <button type="button" className={on?c:""} aria-pressed={on} aria-expanded={expanded} aria-controls={controls} onClick={onClick}>{children}</button>
}

// Edit-dialog warning box (field collision / discard confirmation):
// shared so page.tsx stays under its shrink-only ratchet (#95). The
// message paragraph inside carries role="alert" at the call site.
export function Warn({children}:{children:ReactNode}){
 return <div className="warning">{children}</div>
}

// Volume slider: visible "label · NN%" plus aria-valuetext, so the
// value is announced as a percent, not a bare number. Shared by the
// ambient/engine/key-tap sliders; split out of page.tsx (ratchet).
export function Vol({label,value,max=100,onChange,onUp}:{label:string,value:number,max?:number,onChange:(v:number)=>void,onUp:(v:number)=>void}){
 return <label>{label} · {value}%<input type="range" min="0" max={max} value={value} aria-valuetext={value+"%"} onChange={e=>onChange(+e.target.value)} onPointerUp={e=>onUp(+e.currentTarget.value)} onKeyUp={e=>{if(/^(Arrow|Home|End|Page)/.test(e.key))onUp(+e.currentTarget.value)}}/></label>
}

// Collision-dialog field names (zh/ja, study mode shows both): pure
// lookup split out of page.tsx (shrink-only ratchet, #95). A field name
// this build does not know (newer save, renamed field) falls back to
// the raw key instead of destructuring undefined and crashing the
// collision dialog when the user must resolve a conflict.
export function fieldLabel(key:keyof Task,ja:boolean,study:boolean){
 const labels:Record<keyof Task,[string,string]>={
 id:["编号","番号"],title:["标题","タイトル"],cat:["分类","分類"],status:["状态","状態"],
 action:["行动","行動"],date:["日期","日付"],due:["期限","期限"],next:["下一步","次の行動"],
 note:["备注","メモ"],arch:["归档","アーカイブ"],code:["代码","コード"],kind:["类别","種類"],
 xp:["经验值","経験値"],section:["模块","項目"],priority:["优先度","優先度"],
 jTitle:["日文标题","日本語タイトル"],jNext:["日文下一步","日本語の次の行動"],jNote:["日文备注","日本語メモ"],
 km:["里程","走行距離"],cost:["金额","金額"],litres:["加油量","給油量"],full:["加满","満タン"],period:["周期","周期"],prerequisiteId:["前置任务","前提クエスト"]
 }
 const [cn,jp]=labels[key]??[key,key]
 return study&&cn!==jp?jp+" / "+cn:ja?jp:cn
}

// Study-mode page-name readings (index = view): pure constant split
// out of page.tsx (shrink-only ratchet, #95).
export const readings=["","クエスト","キャラクター","しょじひん","じっせき","きろく","ガレージ","せってい","りれき","おんがく","じんぶつ","たんさく","にってい","セーブ"]

// Default player options: pure constant split out of page.tsx
// (shrink-only ratchet, #95).
export const def={palette:0,wear:7,amb:0,motor:0,lang:0,theme:0,weather:0,motion:true,sound:false,volume:55,alerts:false,sky:true,sprites:true}
// Saved opts come from localStorage unvalidated: only a real boolean
// toggle survives, anything else ("false", 0, null) falls back to the
// def default instead of truthy-string surprises; a non-object saved
// value is ignored instead of spread. Motion's fallback is the
// prefers-reduced-motion default passed in by page.tsx. Palette is
// the four-theme index from visual-theme: a corrupt value ("2", 99)
// matched no theme and left every picker button unpressed, so only
// an integer index inside the four themes survives (indexChoice).
export function boolChoice(v:unknown,fallback:boolean){return typeof v==="boolean"?v:fallback}
export function cleanOpts(v:unknown,motion:boolean){const s=(v&&typeof v==="object"&&!Array.isArray(v)?v:{}) as Partial<typeof def>;return {...def,...s,motion:boolChoice(s.motion,motion),sound:boolChoice(s.sound,def.sound),alerts:boolChoice(s.alerts,def.alerts),sky:boolChoice(s.sky,def.sky),sprites:boolChoice(s.sprites,def.sprites),palette:indexChoice(s.palette,4)}}

// Japanese quest-kind labels: pure constant split out of page.tsx
// (shrink-only ratchet, #95).
export const subs=[0,0,1,2,3,4,7,-1,-1,6,5,-1,-1,-1,15]
export const sect=[1,2,3,4,5,10,9,6,2,13,3,6,10,1,13,14,6]
// Saved section is unvalidated: a corrupted string ("constructor")
// indexes the array prototype chain and returns a function, blanking
// search/edit titles via menu[function]. Only a real integer menu
// index from the table survives; anything else falls back to 1.
export function sectAt(v:unknown){return indexChoice(sect[v as number],15)||1}
export const jaKinds=["メイン","デイリー","ウィークリー","サブ","期間限定","発生待ち","計画","中止"]

// Japanese category/state/action labels: pure constants split out of
// page.tsx (shrink-only ratchet, #95).
export const jaCats=["在留・行政手続き","仕事・在留資格","日本語・学習","家族・ペット","住まい・引越し","バイク・整備","家計","進学・長期目標"]
export const jaState=["未着手","進行中","クリア","要確認"]
export const jaAction=["対応不要","手続き","要返信"]

// Menu (15 views) and quest-filter (7 states) labels, zh/ja: pure
// constants split out of page.tsx (shrink-only ratchet, #95).
export const menuZh=["主界面","任务大厅","角色","资产","成就","档案","车库","设置","历史记录","音乐创作","关系图鉴","探索","年度回顾","存档中心","回忆录"]
export const menuJa=["ホーム","クエスト","キャラクター","所持品","実績","記録","ガレージ","設定","履歴","音楽","人物図鑑","探索","年間記録","セーブ","思い出"]
export const filtersZh=["全部","近期","即将到期","需我处理","逾期","已完成","已归档"]
export const filtersJa=["すべて","直近","期限間近","要対応","期限超過","クリア","保管済み"]

// Growth-focus direction pairs (9 stats), zh/ja: pure constants split
// out of page.tsx (shrink-only ratchet, #95). Display picks by
// language; the saved note always stores the zh half.
export const focusZh=["听力/口语","面试/实务","预算/结余","自理/安居","构思/完成","沟通/协作","阅读/应用","耐力/力量","手续/定居"]
export const focusJa=["聴解/会話","面接/実務","予算/貯蓄","自立/住居","構想/完成","対話/協力","読書/応用","持久力/筋力","手続/定住"]

// Achievement difficulty ranks (D/C/B/A/S/SS): one shared table plus
// lookup/code helpers split out of page.tsx (shrink-only ratchet, #95).
// An unrecognised saved code falls back to index 0 (the em-dash item);
// picking a rank saves "rank-<lower>-<8 hex chars>", as before. Saved
// task data is unvalidated: a non-string code (null/number) must fall
// back the same way instead of throwing on code.replace in the edit
// dialog, and an out-of-range pick must not save "rank-undefined-…".
export const rankLetters=["","D","C","B","A","S","SS"]
export const rankItems=rankLetters.map((s,i)=>i?s:"—")
export function rankIndex(code:unknown){const i=typeof code==="string"?rankLetters.indexOf(code.replace(/^rank-([a-z]+)-.*/,"$1").toUpperCase()):-1;return i<0?0:i}
export function rankCode(x:number){return indexChoice(x,rankLetters.length)?"rank-"+rankLetters[x].toLowerCase()+"-"+crypto.randomUUID().slice(0,8):""}
// Achievement-list badge: same unvalidated-code guard as rankIndex,
// for the render path that used to call t.code.startsWith inline.
export function rankLabel(code:unknown){const s=typeof code==="string"&&code.startsWith("rank-")?code.split("-")[1]:"";return s?"RANK "+s.toUpperCase():""}

// Saved task text (title/note/next) is unvalidated: only a real string
// survives, anything else renders as empty instead of throwing on
// .split/.includes/.match during render (character/achievement/music).
export function textValue(v:unknown){return typeof v==="string"?v:""}
// Same guard for quest search: joining saved fields raw coerces
// non-strings, so a corrupted object matched a search for "object"
// and an array matched as a comma string, beside rows that already
// show those fields blank. Only real strings are searchable.
export const textJoin=(...vs:unknown[])=>vs.map(textValue).join(" ")
// Sub-title equip: a title corrupted to a non-string makes the
// candidate "", and includes("") is always true, so the blank entry
// showed equipped and clicking saved an empty sub-title. Only a real
// non-empty title can be equipped.
export const subEquipped=(note:unknown,v:string)=>!!v&&textValue(note).includes(v)
// Saved arch is unvalidated: only a real boolean true counts as
// archived; a corrupted truthy value ("false", an object) must not
// hide a live task as archived or offer restore for it.
export const arc=(t:{arch?:unknown})=>t.arch===true
// Saved task numbers (xp/cost/km/litres) are unvalidated too: only a
// finite number survives, anything else renders as 0 instead of
// "[object Object] EXP" or a poisoned number input saved back.
export function numValue(v:unknown){return typeof v==="number"&&Number.isFinite(v)?v:0}
// Garage km-jump confirm: the guard compared the draft km against
// the saved odometer raw, so a saved km corrupted to a string
// ("5000") made prev+1000 concatenate ("50001000") and an object
// made "[object Object]1000" -- a huge jump never asked to confirm
// the meter. Only real finite numbers count on either side; a
// corrupted previous reading falls back to 0 (as the km displays
// already show), so the confirm still asks instead of passing.
export const kmJump=(next:unknown,prev:unknown)=>numValue(next)>numValue(prev)+1000
// Saved section is unvalidated: ordinary tasks carry section 0 and
// module records a nonzero section, but the hall/edit form read it
// for truthiness, so a corrupted truthy value ("0", an object)
// would hide a live ordinary task. Only a real finite nonzero
// number is a module record; anything else stays ordinary.
export const ord=(t:{section?:unknown})=>numValue(t.section)===0
// Saved action is unvalidated: 0 means no handling needed and 1/2
// name the handling, but the hall filter and row label read it for
// truthiness, so a corrupted truthy value ("0", an object, 99) would
// count as needing handling with a blank label. Only a real 1 or 2
// counts; anything else needs no handling.
export const act=(t:{action?:unknown})=>t.action===1||t.action===2
// Saved status is unvalidated: the row badge built its class raw
// ("s"+status), so a corrupted object made "s[object Object]" and
// 99/"2" made unstyled classes beside an already-empty label. Only
// a real integer 0-3 names a badge class; anything else is s0.
export const stc=(t:{status?:unknown})=>"s"+indexChoice(t.status,4)
// Album progress is parsed from the saved note ("x / 12") and fed
// straight into the heading and bar width: an edited/corrupted
// "99 / 12" showed 99 / 12 with an 825% bar. Clamp to the total.
export const albumCount=(v:unknown)=>Math.min(12,+(textValue(v).match(/(\d+)\s*\/\s*12/)?.[1]||0))
// Saved date/due are unvalidated: Date.parse coerces non-strings, so
// a date corrupted to an array (["2027-01-03"]) parsed as that day
// and counted as soon/overdue in the hall filters, while the agenda
// already dropped it via textValue. Only a real string date counts;
// anything else is NaN days, neither soon nor overdue; junk or
// impossible string days (validDay below) are NaN too. Split out of
// page.tsx (shrink-only ratchet, #95).
export function dayMath(today:string){const delta=(s:unknown)=>validDay(s)?(Date.parse(textValue(s))-Date.parse(today))/86400000:NaN;return{delta,soon:(d:unknown)=>delta(d)>=0&&delta(d)<=7}}
// Same guard for the month calendar: its regex test coerces
// non-strings, so an array date (["2027-01-03"]) passed while d
// stayed an array, and never equalled a same-day string due.
// Only a real calendar day counts as a saved date: junk strings and
// impossible days (2027-02-30 rolls into March) must not reach the
// agenda/calendar, where NaN days labelled them "today".
export const validDay=(v:unknown)=>{const s=textValue(v);return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
// Upcoming agenda rows (date + due per live task, valid days only,
// sorted): split out of page.tsx unchanged (ratchet, #95).
// Player age from the private presentation birth fields, null for the
// public fixture (no presentation): split out of page.tsx (ratchet).
export function ageOf(display:{ageBirthYear:number,ageBirthMonthDay:string}|undefined,today:string){return display?+today.slice(0,4)-display.ageBirthYear-+(today.slice(5)<display.ageBirthMonthDay):null}
export function agendaOf(live:Task[],today:string){return live.flatMap(t=>[textValue(t.date),textValue(t.due)].map((d,i)=>({t,d,i}))).filter(e=>validDay(e.d)&&(e.i||e.d>=today)).sort((a,b)=>a.d.localeCompare(b.d))}
export const calDates=(t:{date?:unknown,due?:unknown})=>[textValue(t.date)!==textValue(t.due)?textValue(t.date):"",textValue(t.due)]
// Same guard for the garage part link: its regex test coerces
// non-strings, so an array code (["part-3"]) passed while slice(5)
// on an array is [], preselecting the first part. Only a real
// string code names a part; anything else is 0, not linked.
export const partChoice=(v:unknown)=>{const s=textValue(v);return /^part-[0-6]$/.test(s)?+s.slice(5)+1:0}
// Saved log stamps are unvalidated (fetch only checks truthy): an
// unparseable stamp shows an em dash instead of "Invalid Date".
export function stampText(ja:boolean,d:unknown){const t=typeof d==="string"||typeof d==="number"?new Date(d):null;return t&&Number.isFinite(t.getTime())?t.toLocaleString(ja?"ja-JP":"zh-CN",{timeZone:"Asia/Tokyo"}):"—"}
// Same guard for JST calendar-day use (annual years/journal, hall
// dates): a corrupted stamp yields "" instead of "Invalid Date"/NaN.
export function stampDay(d:unknown){const t=typeof d==="string"||typeof d==="number"?new Date(d):null;return t&&Number.isFinite(t.getTime())?t.toLocaleDateString("sv-SE",{timeZone:"Asia/Tokyo"}):""}

// Language names (index = saved opts.lang): one shared table split
// out of page.tsx (shrink-only ratchet, #95); the settings summary
// and the picker chips read the same names in the same order.
export const langNames=["中文","日本語","日本語＋中文"]
// Saved opts come from localStorage unvalidated: only 1/2 survive, any
// legacy/corrupt value falls back to Chinese (0) instead of a blank
// summary with no chip pressed.
export function langChoice(v:unknown){return v===1||v===2?v:0}

// Scene theme / weather-effect select names (index = saved
// opts.theme/opts.weather): shared tables split out of page.tsx
// (shrink-only ratchet, #95), same names and order as before.
export const themeZh=["东京时间","黎明·住宅区","白昼·机场","黄昏·站前","夜晚·便利店","深夜·表参道"]
export const themeJa=["東京時間","朝·住宅街","昼·空港","夕·駅前","夜·コンビニ","深夜·表参道"]
export const weatherZh=["季节","花瓣","雨","落叶","雪","关闭"]
export const weatherJa=["季節","花びら","雨","落ち葉","雪","なし"]
// Saved opts come from localStorage unvalidated: only an integer
// index inside its table survives, any legacy/corrupt value falls
// back to 0 (the def default) instead of a blank select.
export function indexChoice(v:unknown,n:number){return typeof v==="number"&&Number.isInteger(v)&&v>0&&v<n?v:0}

// Study-mode short zh names under each menu button (index = view,
// first two intentionally blank): pure constant split out of
// page.tsx (shrink-only ratchet, #95).
// Saved volumes from localStorage unvalidated: a finite number
// clamps into 0..max (integer sliders), anything else falls back
// to the def default instead of a blank slider / NaN gain.
export function volumeChoice(v:unknown,max:number,fallback:number){return typeof v==="number"&&Number.isFinite(v)?Math.min(max,Math.max(0,Math.round(v))):fallback}

export const menuShort=["","","角色","资产","成就","档案","车库","设置","历史","音乐","人物","探索","年度","存档","回忆录"]

// Study-mode glossary (settings, lang=2 only): pure JSX split out
// of page.tsx (shrink-only ratchet, #95), same four terms/readings.
export const studyTerms=<p>実績（じっせき）· 成就<br/>期限（きげん）· 期限<br/>要確認（ようかくにん）· 待确认<br/>走行距離（そうこうきょり）· 行驶里程</p>

// Equip-sub-title task ids: pure constant split out of page.tsx
// (shrink-only ratchet, #95), same ids and order as before.
export const subIds=["r3-1","r3-0","r3-3"]

// Offline hint hook: navigator.onLine is a hint, never an authentication
// or freshness signal. Split out of page.tsx (shrink-only ratchet, #95).
export function useOffline(){
 const [offline,setOffline]=useState(false)
 useEffect(()=>{
  const update=()=>setOffline(navigator.onLine===false)
  update();window.addEventListener("online",update);window.addEventListener("offline",update)
  return()=>{window.removeEventListener("online",update);window.removeEventListener("offline",update)}
 },[])
 return offline
}

// Save-error notice split out of page.tsx (shrink-only ratchet, #95):
// conflict keeps a recheck button, review/storage/network/other each
// announce via role="alert" exactly as before.
export function SaveError({err,edit,busy,recheck,l}:{err:string,edit:boolean,busy:boolean,recheck:()=>void,l:(c:string,j:string)=>string}){return err==="conflict"&&edit?<button type="button" disabled={busy} className="line" onClick={recheck}>{l("存档有变化 · 重新核对并保留草稿","更新を確認し下書きを維持")}</button>:err==="review"?<p role="alert">{l("请核对合并后的内容，再保存。","内容を確認して保存してください。")}</p>:err?<p className="danger" role="alert">{err==="storage"?l("存储服务暂不可用，草稿保留。","保存先に接続できません。"):err==="network"?l("网络中断，保存结果未确认，请先核对。","通信中断。保存結果をご確認ください。"):err==="conflict"?l("存档已变化，请关闭并重新核对。","更新があります。閉じて再確認してください。"):l("保存失败，请检查输入、重复编号或网络。","保存失敗。入力・番号の重複・接続を確認してください。")}</p>:null}

// Log fetch with a 15s abort: 401/403 means the session was denied,
// other failures map to the error kinds the save UI already shows,
// and a malformed payload is treated as a network failure instead
// of crashing the history render. Split out of page.tsx (ratchet).
export async function fetchLog(init:RequestInit,onDenied:()=>void):Promise<EventRow[]>{
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),15000)
 try{
 const r=await fetch("/api",{...init,signal:controller.signal})
 if(r.status===401||r.status===403)onDenied()
 if(!r.ok)throw Error(r.status===409?"conflict":r.status>=500?"storage":r.status===408?"network":"invalid")
 const rows=await r.json() as EventRow[]
 if(!Array.isArray(rows)||rows.some(row=>!row?.task?.id||!row.stamp))throw Error("network")
 return rows
 }finally{clearTimeout(timer)}
}

// Record-card icon per view (card() in page.tsx reads icons[view]).
export const icons=[Swords,Swords,UserRound,Backpack,Trophy,BookMarked,Bike,Settings,History,Music,Users,Compass,CalendarDays,Save,BookMarked]
export const GaragePanel=onDemand<ComponentProps<typeof GaragePanelType>>(()=>import("./garage-panel").then(m=>m.GaragePanel))
export const AnnualPanel=onDemand<ComponentProps<typeof AnnualPanelType>>(()=>import("./annual-panel").then(m=>m.AnnualPanel))
export const Chronicle=onDemand<ComponentProps<typeof ChronicleType>>(()=>import("./Chronicle").then(m=>m.Chronicle))
