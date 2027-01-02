"use client"
import SiteImage from "next/image"
import {NaritaMapScreen} from "./narita-map"
import {legacyTheme,newSceneId,allowsOutdoorWeather,titleForChoice} from "./scene-routing"
import {useSceneNavigation} from "./scene-navigation"
import {WorldScene,LocationLine,SceneConnections} from "./scene-presentation"
import {readEntry,type Entry,type EntryResult} from "./bootstrap"
import {AchievementGallery} from "./medals"
import {gallery} from "./medal-logic"
import {QuickEntryPanel} from "./quick-entry-panel"
import {briefing} from "./next-core"
import {Batch} from "./batch"
import {Health} from "./health"
import {Mobile} from "./mobile"
import {RouteCard} from "./route-card"
import {sceneEffect} from "./weather-logic"
import {Palette} from "./visual-theme"
import {UnlockNotice} from "./visual-unlock"
import {GrowthTrace} from "./visual-growth"
import {WeekQuest} from "./visual-week"
import {RewardPixels} from "./visual-fx"
import {historyIndices,historyPage} from "./history-page"
import {historyBefore} from "./history-before"
import {reconcile} from "./reconcile"
import {dress,effect,tap,Ambience,Opening,Wardrobe,outfit,wake,RIDING_OUTFIT,AMBIENT_VOLUME_MAX,MOTOR_VOLUME_MAX} from "./World"
import {Emblem} from "./Emblem"
import {Gate,StartTour,PublicTour} from "./showcase"
import {LifeIcon,lifeMenu} from "./life-icon"
import {Pathways,Photo,Memoir,GarageExtras,Sprites,Weather,useSky} from "./collection"
import {useEffect,useState,useRef,useMemo,useCallback} from "react"
import {Archive,Medal,Music,History,Star} from 'lucide-react'
import {Plus,X,Check,ChevronDown,ChevronRight,Eye,EyeOff,CalendarDays,MapPin,Save,Coins,Flag,ChevronLeft,SlidersHorizontal,Settings,Clock,CloudCheck,RefreshCw,Volume2,TriangleAlert,Languages,House,Search} from "./hud-tool-icons"
import {Task,blank,EventRow,restore,cats,groups,actions,states,bike,garageJa,garageTypes,spent,annualCompletions,funds,dailyPlan,audit,school,effective,maintenance,recurring} from "./data"
import {stats,statsJ,dateJ,jp,n,cnPrefs,prefs} from "./language"
import {Explore,Radar,timeSlot,sceneClockPhase} from "./widgets"
import {Vault} from "./vault"
import {Finance,Calendar,Service,Contact,Growth,YearView,parts,partsJ,lessons,lessonsJ,acct,acctJ} from "./life"
import {ModulePanel} from "./modules"
import {homeFocus,budgetDraft,isBudgetRecord,validBudgetRecord,dependency} from "./practical-logic"
import {PrerequisitePicker} from "./prerequisite-picker"
import {draftChanged,flushDraft,installDraftGuard,restorableDraft,clearDraft,type DraftSnapshot} from "./draft-guard"
import {GlobalSearch,MonthCalendar} from "./search-calendar"
import {AchievementHall} from "./achievements"
import {moduleData,latestBackupDay,weeklyData,levelData,financeData,garageData,annualData,saveData,exploreData,achievementData,memoirData,historyData} from "./module-adapter"
import {WeeklyReview} from "./weekly-review"
import {LevelOutlook} from "./level-outlook"
import {MotuanAdvisor} from "./motuan-advisor"
import {HomeRoomEntry} from "./home-room"
import {Select,LoadingSkeleton,useModalFocus,useReturnFocus,agendaOf,ageOf,fetchLog,useEscapeClose,useSearchShortcut,useOffline,useNotice,BottomNav,ToggleLine,Pick,Warn,Vol,fieldLabel,readings,def,jaKinds,subs,sectAt,jaCats,jaState,jaAction,menuZh,menuJa,filtersZh,filtersJa,focusZh,focusJa,rankItems,rankIndex,rankCode,rankLabel,textValue,numValue,stampText,stampDay,langNames,langChoice,themeZh,themeJa,weatherZh,weatherJa,indexChoice,menuShort,volumeChoice,studyTerms,cleanOpts,subIds,BatchBar,SaveError,arc,ord,act,stc,albumCount,dayMath,calDates,partChoice,textJoin,subEquipped,validDay,kmJump} from "./page-widgets"
import {EveningSummaryPanel} from "./evening-summary-panel"
import {useCompanion} from "./companion-store"
import {companionLabel,outdoorCompanion} from "./companion-logic"
import {CompanionAvatar} from "./companion-avatar"
import {NaritaHub} from "./narita-hub"
import {HeroPlayer} from "./hero-player"
import {CompanionGallery} from "./companion-gallery"
import {resolveMotuanState} from "./motuan-logic"
import {FinanceOutlook} from "./finance-outlook"
import {GarageOutlook} from "./garage-outlook"
import {AnnualOutlook} from "./annual-outlook"
import {SaveOutlook} from "./save-outlook"
import {ExploreOutlook} from "./explore-outlook"
import {AchievementOutlook} from "./achievement-outlook"
import {MemoirOutlook} from "./memoir-outlook"
import {HistoryOutlook} from "./history-outlook"
import {MusicPlayer} from "./music-player"
import {AiQuest,AiDiary} from "./ai-assist"
import {ShareCard} from "./share-card"
import {MusicWall} from "./music-wall"
import {onDemand} from "./on-demand"
import type {ComponentProps} from "react"
import type {GaragePanel as GaragePanelType} from "./garage-panel"
import type {AnnualPanel as AnnualPanelType} from "./annual-panel"
import type {Chronicle as ChronicleType} from "./Chronicle"
const GaragePanel=onDemand<ComponentProps<typeof GaragePanelType>>(()=>import("./garage-panel").then(m=>m.GaragePanel))
const AnnualPanel=onDemand<ComponentProps<typeof AnnualPanelType>>(()=>import("./annual-panel").then(m=>m.AnnualPanel))
const Chronicle=onDemand<ComponentProps<typeof ChronicleType>>(()=>import("./Chronicle").then(m=>m.Chronicle))
export default function Page(){return <Gate><BootstrapGame/></Gate>}
function BootstrapGame(){
 const [state,Set]=useState<EntryResult|{kind:"loading"}>({kind:"loading"}),[attempt,Attempt]=useState(0)
 useEffect(()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000)
  let live=true
  readEntry((url,init)=>fetch(url,init),controller.signal).then(result=>{if(live)Set(result)}).finally(()=>clearTimeout(timer))
  return()=>{live=false;controller.abort();clearTimeout(timer)}
 },[attempt])
 const retry=()=>{Set({kind:"loading"});Attempt(a=>a+1)}
 const current=state.kind==="ready"?state.entry:null
 const denied=useCallback(()=>Set(old=>old.kind==="ready"&&old.entry===current?{kind:"denied"}:old),[current])
 if(state.kind==="denied")return <PublicTour retry={retry}/>
 if(state.kind!=="ready")return <main className="deck"><section role="status" aria-busy={state.kind==="loading"}><h3>猛物語 6.7</h3><p>{state.kind==="loading"?"正在读取存档… / セーブ読込中…":"暂时无法读取存档 / セーブを読み込めません"}</p>{state.kind==="loading"?<LoadingSkeleton/>:<button className="gold" onClick={retry}>重新连接 / 再試行</button>}</section></main>
 return <><Opening/><Game entry={state.entry} onDenied={denied}/></>
}
function Game({entry,onDenied}:{entry:Entry,onDenied:()=>void}){
const baseline=entry.baseline,seed=baseline.tasks
const companion=useCompanion(!entry.publicFixture),outside=outdoorCompanion(companion)
const requestLog=(init:RequestInit)=>fetchLog(init,onDenied)
const offline=useOffline()
const [collision,Collision]=useState<{local:Task,fields:(keyof Task)[]}|null>(null)
const request=useRef(0)

const [mapOpen,MapOpen]=useState(false),route=useSceneNavigation(),sceneOverride=route.choice,SceneOverride=route.restore,RestoreHash=route.restoreHash
const [quick,Quick]=useState(false),[search,SearchOpen]=useState(false),[dir,Dir]=useState(0),[undo,Undo]=useState<{rev:number,source:number}|null>(null)
useEffect(()=>{if(!undo)return;const t=setTimeout(()=>Undo(null),20000);return()=>clearTimeout(t)},[undo])
async function reverseLatest(){
 if(!undo||log.length!==undo.rev||saving.current||busy||edit||report)return
 saving.current=true;A(true);lock.current=true
 try{
 const a=await requestLog({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"version",...undo})})
 const receipt=a[log.length]
 if(!receipt?.snap||receipt.task.section!==14||receipt.task.id!=="restore-"+(log.length+1))throw Error("network")
 L(a);FX("");T(a.length===log.length+1?l("已撤销本次操作","取り消しました"):l("撤销后还有其他更新，请核对历史。","取消後に別の更新があります。履歴を確認してください。"))
 }catch{T(l("撤销未确认，请查看最新记录","履歴を確認してください"))}
 finally{Undo(null);lock.current=false;saving.current=false;A(false);load()}
}

const [wide,Wide]=useState(false)
const [garageRide,GarageRide]=useState(false)
const [roomOpen,RoomOpen]=useState(false)
const [arrival,Arrival]=useState<"left"|"right"|undefined>(undefined)

const [log,L]=useState<EventRow[]>(entry.log),[now,D]=useState(()=>Date.now()),[view,V]=useState(0),[f,F]=useState(0),[st,S]=useState(0),[cat,C]=useState(0),[q,Q]=useState(""),[edit,E]=useState<Task|null>(null),[busy,A]=useState(false),[err,H]=useState(""),[warn,W]=useState(false),[ready,R]=useState(true),[reveal,Z]=useState(false),[pick,P]=useState<string[]>([]),[report,Y]=useState(false),[drawer,G]=useState(false),[slide,J]=useState(0),[opts,Opt]=useState(def),[year,Year]=useState(2026),[more,More]=useState(false),[lastRead,Read]=useState("")
const {toast,fx:rewardFx,n:noticeN,show:T,celebrate:FX}=useNotice()
const stack=useRef<{v:number,y:number,f:number,st:number,q:string,cat:number,filterKind:number,drawer:boolean,more:boolean}[]>([]),gesture=useRef<{x:number,y:number,dialog:boolean}|null>(null),initial=useRef("")
const initialLink=useRef(false)
const [discard,Discard]=useState(false)
const [filterKind,K]=useState(0),[grade,Grade]=useState(0),[link,Link]=useState(false)
const [hist,Hist]=useState(0),[limit,Limit]=useState(30),[historyPageNo,HistoryPageNo]=useState(0),saving=useRef(false)
const indices=useMemo(()=>view===8?historyIndices(log,hist):[],[log,hist,view])
const modal=useRef<HTMLDialogElement>(null), lock=useRef(false)
const {motion,sound}=opts,lang=langChoice(opts.lang),ja=lang>0,study=lang===2,l=useCallback((c:string,j:string)=>ja?j:c,[ja])
const code=useSky(opts.sky&&!entry.publicFixture,now)
const theme=indexChoice(opts.theme,themeZh.length),weather=indexChoice(opts.weather,weatherZh.length)
const volume=volumeChoice(opts.volume,100,55),amb=volumeChoice(opts.amb,AMBIENT_VOLUME_MAX,0),motor=volumeChoice(opts.motor,MOTOR_VOLUME_MAX,0)
const sceneTheme=legacyTheme(sceneOverride,theme),newId=newSceneId(sceneOverride)
const today=now?dateJ(new Date(now)):baseline.profilePresentation?.initialDisplayDate??baseline.date,hour=now?(new Date(now).getUTCHours()+9)%24:18
const locationSlot=timeSlot(sceneTheme,hour),skyFx=sceneEffect(+today.slice(5,7),weather,code)
const display=baseline.profilePresentation,vehicleName=display?.vehicleIdentity.name??"DEMO SCOOTER"
const privateProfiles=display?.companionProfiles,companionName=privateProfiles?.find(p=>p.id===companion.selected)?.name[ja?1:0]||companionLabel(companion.selected,ja),profileRourou=privateProfiles?.find(p=>p.id==="rourou"),profileAngel=privateProfiles?.find(p=>p.id==="ruanruan"),roomLabels={tabby:profileRourou?.name[ja?1:0],angel:profileAngel?.name[ja?1:0],caption:profileAngel?.caption?.[ja?1:0]}
const age=ageOf(display,today)
const title=(t:Task)=>textValue(display&&t.id===display.titleOverride.id?display.titleOverride.title:ja?jp(t,"title",baseline):t.title),txt=(t:Task,k:"note"|"next")=>textValue(ja?jp(t,k,baseline):t[k])
const menu=ja?menuJa:menuZh
const labels=ja?jaCats:cats
const kinds=ja?jaKinds:groups
const state=ja?jaState:states,action=ja?jaAction:actions
const filters=ja?filtersJa:filtersZh
const {all,paid,exp,lv,progress,sp}=useMemo(()=>restore(log,today,baseline),[log,today,baseline]),byId=useMemo(()=>new Map(all.map(t=>[t.id,t])),[all]),at=(id:string)=>byId.get(id)!,car=bike(all,baseline),cash=at("r2-0"),profile=at("r1-0"),chapter=at("r1-3"),plan=at("sp-plan"),sync=at("sync-check"),free=sp-spent(plan).reduce((a,b)=>a+b,0)
const tasks=useMemo(()=>all.filter(t=>ord(t)&&(t.id!=="q8"||school(today,all,baseline)===1||arc(t))),[all,today,baseline])
const live=useMemo(()=>tasks.filter(t=>t.kind!==7&&!arc(t)&&t.status!==2),[tasks])
const props={all,log,today,l,ja,open,baseline}
const [backupDay,BackupDay]=useState<string|null>(null)
useEffect(()=>{const hide=()=>{if(document.hidden)Z(false)};document.addEventListener("visibilitychange",hide);return()=>document.removeEventListener("visibilitychange",hide)},[])
useEffect(()=>{if(!ready)return;let live=true;fetch("/api?backups=1",{cache:"no-store"}).then(async r=>{if(live&&(r.status===401||r.status===403)){onDenied();return}if(!r.ok)throw Error();const days=await r.json();if(live)BackupDay(latestBackupDay(days))}).catch(()=>{if(live)BackupDay(null)});return()=>{live=false}},[ready,log.length,onDenied])
const panelData=useMemo(()=>ready?moduleData(all,log,backupDay,baseline):undefined,[all,log,ready,backupDay,baseline])
const weekly=useMemo(()=>ready?weeklyData(all,log,baseline):undefined,[all,log,ready,baseline])
const level=useMemo(()=>ready?levelData(all,log,baseline):undefined,[all,log,ready,baseline])
const finance=useMemo(()=>ready?financeData(all,log):undefined,[all,log,ready])
const garageOutlookData=useMemo(()=>ready?garageData(all,log,baseline):undefined,[all,log,ready,baseline])
const annualOutlookData=useMemo(()=>ready?annualData(log,baseline):undefined,[log,ready,baseline])
const saveOutlookData=useMemo(()=>ready?saveData(log,backupDay,today):undefined,[log,ready,backupDay,today])
const exploreOutlookData=useMemo(()=>ready?exploreData(all,log):undefined,[all,log,ready])
const achievementOutlookData=useMemo(()=>ready?achievementData(all,log,baseline):undefined,[all,log,ready,baseline])
const memoirOutlookData=useMemo(()=>ready?memoirData(all,log,baseline):undefined,[all,log,ready,baseline])
const historyOutlookData=useMemo(()=>ready?historyData(log):undefined,[log,ready])
const medalCount=useMemo(()=>panelData?gallery(all,paid,panelData.dates,today).count:0,[all,paid,panelData,today])
const mapTick=useRef<ReturnType<typeof import("./map-tick").makeTick>|null>(null)
useEffect(()=>{
 if(!mapOpen||!sound||!(volume>0))return
 let active=true
 import("./map-tick").then(m=>{if(active)mapTick.current=m.makeTick()}).catch(()=>{})
 return ()=>{active=false;mapTick.current?.dispose();mapTick.current=null}
},[mapOpen,sound,volume])
const suit=outfit(opts.wear,+today.slice(5,7))
useEffect(()=>{if(!amb&&!motor)return;const start=()=>wake();addEventListener("pointerup",start);return()=>removeEventListener("pointerup",start)},[amb,motor])
const {delta,soon}=dayMath(today)
const agenda=useMemo(()=>agendaOf(live,today),[live,today])
const calItems=useMemo(()=>tasks.filter(t=>t.kind!==7).flatMap(t=>calDates(t).flatMap((d,i)=>d?[{t,d,due:!!i}]:[])).filter(e=>validDay(e.d)),[tasks])
const check=audit(log,today),planToday=useMemo(()=>dailyPlan(all,today,baseline),[all,today,baseline])
const schedule=useMemo(()=>briefing(live,today,planToday.ids),[live,today,planToday])
const focus=useMemo(()=>homeFocus(schedule.rows,live,byId),[schedule,live,byId])
const priorities=focus.filter(r=>r.bucket<=2).map(r=>r.t)
const monthBudget=useMemo(()=>budgetDraft(blank,all,today.slice(0,7)),[all,today])
const receipt=offline||warn||!ready?l("未核实","未確認"):check.reset?l("恢复后待核","復元後未確認"):check.current?l("已核对","照合済"):check.checkedAt&&check.pending?l("待核 ","未確認 ")+check.pending:l("待核对","未照合")
const group=(t:Task)=>t.status===2?4:arc(t)?3:priorities.includes(t)?0:t.kind===5||t.kind===7?3:t.kind===0?1:2
const focused=focus[slide%Math.max(1,focus.length)],mission=focused?.actionTask
const selected=live.filter(t=>pick.includes(t.id)),reward=(t:Task)=>paid.has(t.id)||recurring(t,baseline)?0:numValue(t.xp)
const paired=planToday.paired&&!q&&!f&&!cat&&!st&&!filterKind
const list=tasks.filter(t=>(!paired||t.id!=="q6")&&(!filterKind||filterKind===1+t.kind)&&(f===6?arc(t):!arc(t))&&(!st||t.status===st-1)&&(!cat||t.cat===cat-1)&&(!f||f===6||(f===5?t.status===2:t.status!==2&&[false,soon(t.date)||soon(t.due),soon(t.due),act(t),delta(t.due)<0][f]))&&textJoin(t.title,t.next,t.note,t.code,jp(t,"title",baseline),jp(t,"note",baseline),jp(t,"next",baseline)).toLowerCase().includes(q.trim().toLowerCase()))
const week=new Date(today);week.setUTCDate(week.getUTCDate()-(week.getUTCDay()+6)%7)
const mnt=maintenance(all,today,baseline),low=car.remain<=200,reminders=agenda.filter(a=>delta(a.d)<=1).length+mnt.filter(t=>t.alert).length+low
const sub=subs[view]
const currentLog=useRef(log)
currentLog.current=log
const lastDay=useRef("")
async function load(){
 const token=++request.current,base=currentLog.current,day=dateJ()
 const after=lastDay.current===day?base.length:0
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000)
 try{
 const r=await fetch(after?"/api?after="+after:"/api",{cache:"no-store",signal:controller.signal})
 if((r.status===401||r.status===403)&&request.current===token){onDenied();return}
 if(!r.ok)throw Error()
 const data=await r.json() as {after:number,delta:EventRow[]}|EventRow[]
 if(lock.current||request.current!==token)return
 if(Array.isArray(data)?after!==0:!after||data.after!==after||!Array.isArray(data.delta))throw Error()
 const a:EventRow[]=Array.isArray(data)?data:data.delta.length?base.concat(data.delta):base
 if(!Array.isArray(a)||a.length<base.length||a.some(e=>!e?.task?.id||!e.stamp))throw Error()
 lastDay.current=day
 L(old=>old.length>a.length?old:a);R(true);W(false);Read(new Date().toLocaleTimeString("en-GB",{timeZone:"Asia/Tokyo"}))
 }catch{if(request.current===token&&!lock.current)W(true)}finally{clearTimeout(timer)}
}
useEffect(()=>{if(location.hash==="#garage")V(6);if(location.hash==="#settings")V(7);RestoreHash();try{Opt(cleanOpts(JSON.parse(localStorage.getItem("mou5")||"{}"),!matchMedia("(prefers-reduced-motion: reduce)").matches))}catch{};if("serviceWorker"in navigator&&process.env.NODE_ENV==="production")navigator.serviceWorker.register("/mou-sw.js",{updateViaCache:"none"}).catch(()=>{});Year(+dateJ().slice(0,4))},[RestoreHash])
useEffect(()=>{document.documentElement.lang=ja?"ja":"zh-CN";document.body.classList.toggle("still",!motion)},[ja,motion])
useEffect(()=>{let t=0;function refresh(){clearTimeout(t);if(document.hidden)return;D(Date.now());if(!lock.current)load();t=setTimeout(refresh,60000)}refresh();addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);return()=>{clearInterval(t);document.removeEventListener("visibilitychange",refresh);removeEventListener("focus",refresh)}},[])
const modalOpen=!!edit||report
useModalFocus(modal,modalOpen)
useEffect(()=>{
 if(offline||!ready||!opts.alerts||!reminders||warn||!("Notification" in window)||Notification.permission!=="granted"||!("serviceWorker" in navigator))return
 const id="mou-notice-"+today
 try{if(localStorage.getItem(id))return}catch{return}
 navigator.serviceWorker.getRegistration().then(async reg=>{if(!reg?.active)return
 await reg.showNotification("猛物語 6.7",{body:l("有近期日程或保养提醒，打开存档查看。","予定または整備のお知らせがあります。"),icon:"/takeru-monogatari-180.png",tag:id})
 localStorage.setItem(id,"1")
 }).catch(()=>{})
},[offline,ready,reminders,today,opts.alerts,warn,l])
async function toggleAlerts(){
 if(opts.alerts){set({alerts:false});return}
 try{if("Notification" in window&&"serviceWorker" in navigator&&await Notification.requestPermission()==="granted"&&(await navigator.serviceWorker.getRegistration())?.active){set({alerts:true});return}}catch{}
 T(l("此环境暂不能发送系统通知，站内提醒仍有效。","通知を利用できません。画面内の案内は有効です。"))
}
function set(v:Partial<typeof def>){if("theme"in v)SceneOverride(null);const next={...opts,...v};Opt(next);try{localStorage.setItem("mou5",JSON.stringify(next))}catch{}}
useEffect(()=>{
 const flush=()=>{if(entry.publicFixture)return;try{flushDraft(localStorage,edit,initial.current,link,initialLink.current)}catch{}}
 function leave(e:BeforeUnloadEvent){flush();if(edit&&draftChanged(edit,initial.current,link,initialLink.current)){e.preventDefault();e.returnValue=""}}
 addEventListener("beforeunload",leave)
 const uninstall=installDraftGuard(window,document,flush)
 return()=>{removeEventListener("beforeunload",leave);uninstall()}
},[edit,link,entry.publicFixture])
function returnPage(){
 if(mapOpen){MapOpen(false);return}
 if(search){SearchOpen(false);return}
 if(quick){Quick(false);return}
 if(edit||report){close();return}
 const a=stack.current.pop()
 if(!a){go(back,true);return}
 K(a.filterKind);V(a.v);F(a.f);S(a.st);Q(a.q);C(a.cat);G(a.drawer);More(a.more);P([]);Z(false)
 requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo(0,a.y)))
}
useEscapeClose(quick||search||wide||mapOpen,()=>search?SearchOpen(false):quick?Quick(false):mapOpen?(route.cancel(),MapOpen(false)):Wide(false))
useReturnFocus(wide,"eye")
useReturnFocus(mapOpen,"mapKey");useReturnFocus(search,"searchKey");useReturnFocus(quick,"quickKey")
useSearchShortcut(ready&&!edit&&!report&&!mapOpen&&!roomOpen,()=>SearchOpen(true))
function go(i:number,skip=false,ridden=false){K(0);Dir(i>view?1:i<view?-1:0);
 if(i===6){GarageRide(ridden);Arrival(undefined)}
 if(!i)stack.current=[]
 else if(!skip&&view!==i){stack.current.push({v:view,y:scrollY,f,st,q,cat,filterKind,drawer,more});if(stack.current.length>15)stack.current.shift()}
 if(location.hash)history.replaceState(null,"",location.pathname+location.search);V(i);G(false);F(0);S(0);C(0);Q("");P([]);Z(false);More(false);J(0);scrollTo(0,0)}
function open(t:Task){if(t.id===cash.id){go(3);return}Collision(null);const id=textValue(t.id);if(id.startsWith("linked-")&&at(id.slice(7)))t=at(id.slice(7));if(!ready||busy){T(l("读取存档中","読込中"));return}H("");Discard(false);initialLink.current=!!at("linked-"+t.id)&&at("linked-"+t.id).code!=="detached";Link(initialLink.current);initial.current=JSON.stringify(t);lock.current=true;let restored:DraftSnapshot<Task>|null=null;if(!entry.publicFixture)try{restored=restorableDraft<Task>(localStorage,t,initialLink.current)}catch{}if(restored){Link(restored.link);E({...t,...restored.task});T(l("已恢复未保存草稿","未保存の下書きを復元しました"))}else E({...t})}
function close(force=false){if(!busy){if(!force&&collision){Discard(true);return}if(!force&&edit&&draftChanged(edit,initial.current,link,initialLink.current)){Discard(true);return}if(force&&edit&&!entry.publicFixture){try{clearDraft(localStorage,edit.id,initial.current)}catch{}}Collision(null);Discard(false);lock.current=false;E(null);Y(false);H("");load()}}
async function recheck(){
 if(!edit||busy)return
 A(true)
 try{
 const a=await requestLog({cache:"no-store"})
 const latest=restore(a,today,baseline),remote=latest.all.find(t=>t.id===edit.id),base=at(edit.id)
 if(a.length<log.length||a.slice(log.length).some(e=>e.snap)||(!base&&remote)||(base&&!remote))throw Error()
 if(base&&remote){
 const {result,conflicts}=reconcile(base,edit,remote)
 if(remote.section===7){
 const target=latest.all.find(t=>t.id==="linked-"+remote.id)
 const remoteLink=!!target&&target.code!=="detached"
 if(link===initialLink.current)Link(remoteLink)
 initialLink.current=remoteLink
 }
 initial.current=JSON.stringify(remote)
 if(conflicts.length)Collision({local:edit,fields:conflicts})
 E(result)
 }
 L(a);H("review")
 }catch{H("conflict")}finally{A(false)}
}
const [checkMessage,Receipt]=useState("")
const uncertain=err==="network"||err==="storage"
async function checkReceipt(){
 if(!uncertain||busy||saving.current)return
 saving.current=true;A(true)
 try{
 const rows=await requestLog({cache:"no-store"})
 if(rows.length===log.length)H("review")
 else Receipt(l("版本已变化，请关闭后核对历史。","更新があります。閉じて履歴を確認してください。"))
 }catch{Receipt(l("版本检查失败，请稍后再查。","確認できません。再度確認してください。"))}finally{saving.current=false;A(false)}
}
async function save(input:Task[],settle=true):Promise<boolean>{
 if(uncertain&&(edit||report))return false
 Receipt("")
 const changes=input.map(t=>({...t}))
 if(changes.length===1&&changes[0].section===7&&kmJump(changes[0].km,car.km)&&!confirm(l("里程增加超过 1,000 km，请确认表显 ","走行距離が1,000km以上増えています。メーター表示を確認 ")+changes[0].km+" km"))return false
 if(collision)return false

 if(saving.current||busy||!ready||err==="conflict"&&(edit||report))return false;saving.current=true;Undo(null);A(true);H("");lock.current=true
 try{
 if(changes.length===1&&changes[0].section===7){
 const t=changes[0],cost=numValue(t.cost)

 const old=at("linked-"+t.id)
 if(link&&cost>0||old){
 t.id||=crypto.randomUUID()
 changes.push({...blank,...old,id:"linked-"+t.id,title:"车辆支出",jTitle:"車両費",section:10,kind:7,date:t.date,cost,note:t.title,arch:!link||!cost,code:link?"":"detached"})
 }
 }
 const a=await requestLog({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({rev:log.length,changes,settle})})
 // A POST re-reads the journal; tail can hold other devices.
 const end=log.length+changes.length
 const own=a.slice(log.length,end)
 if(!changes.length||own.length!==changes.length||own.some((e,i)=>
   e.snap||e.stamp!==own[0].stamp||(changes[i].id&&e.task.id!==changes[i].id)||
   (report&&(e.task.status!==changes[i].status||e.task.arch!==changes[i].arch||
     e.task.date!==changes[i].date||e.task.due!==changes[i].due))))throw Error("network")
 const extra=a.length>end
 const boundary=!log.length||log[log.length-1].stamp!==own[0].stamp
 const saved=restore(a,today,baseline),gain=saved.exp-exp
 Undo(!extra&&boundary?{rev:end,source:log.length}:null)
 W(false);L(a);if(edit&&!entry.publicFixture){try{clearDraft(localStorage,edit.id,initial.current)}catch{}}E(null);Y(false);P([]);lock.current=false
 if(extra){
   FX("");Grade(0)
   T(l("保存后还有其他更新，请核对历史。","保存後に別の更新があります。履歴を確認してください。"))
   return true
 }
 if(sound)tap(volume,gain?750:410);const rank=own.reduce((best,e)=>Math.max(best,numValue(e.award)),0);Grade(rank)
 if(rank>=80||saved.lv>lv)FX((saved.lv>lv?"LEVEL UP · ":"")+(rank>=2000?"SS":rank>=500?"S":rank>=200?"A":rank>=80?"B":rank>=30?"C":"D")+"  +"+gain+" EXP")
 else T(gain?"+"+gain+" EXP":l("已保存","保存しました"))
 if(edit&&!edit.id&&ord(edit)){go(1);Q(edit.title)}else if(edit?.section===7&&view!==6){go(6)}
 return true
 }catch(e){const conflict=(e as Error).message==="conflict";if(edit||report)H(conflict?"conflict":(e as Error).message==="storage"?"storage":(e as Error).message==="invalid"?"invalid":"network");else{lock.current=false;T(l("保存未确认，请核对最新存档","保存結果を確認してください"));load()}return false}finally{saving.current=false;A(false)}
}
const money=<button className="money" aria-label={l("切换摘要隐私","概要プライバシー切替")} aria-pressed={reveal} onClick={()=>Z(!reveal)}><Coins/>{reveal?"¥"+n(funds(all,today,baseline).asset):"¥ ••••••"}{reveal?<EyeOff/>:<Eye/>}</button>
const button=(i:number)=>{const icon=lifeMenu[i];return <button key={i} onClick={()=>go(i)}>{icon?<LifeIcon name={icon}/>:<Emblem i={i}/>}<span>{menu[i]}{study&&<small>{menuShort[i]}</small>}</span></button>}
function portrait(){return <HeroPlayer onClick={()=>go(2)} suit={suit} face={dress(suit)} title={title(profile)} lv={lv} free={free} note={txt(profile,"note")} progress={progress} ja={ja}/>}
function home(){
 const counts=schedule.counts
 function create(i:number){
 Quick(false)
 if(i===0)return open({...blank,date:today})
 if(i===1)return open({...blank,section:10,kind:7,title:acct[7],jTitle:acctJ[7],date:today})
 if(i===4||i===5)return open({...blank,section:15,date:today,title:i===5?"照片":"",jTitle:i===5?"写真":""})
 const kind=i===2?2:0
 open({...blank,section:7,cat:5,kind,title:garageTypes[kind],jTitle:garageJa[kind],km:car.km,date:today})
 }
 const room=!entry.publicFixture&&<HomeRoomEntry ja={ja} hour={hour} today={today} weather={skyFx} motion={motion} labels={roomLabels} shown={roomOpen} onShownChange={RoomOpen} quick={{calendar:()=>{go(1);More(true)},music:()=>dispatchEvent(new Event("mou:open-music")),evening:close=><EveningSummaryPanel log={log} baseline={baseline} tasks={live} all={all} today={today} capacity="low" ja={ja} title={title} open={t=>{close();open(t)}} initiallyOpen companionName={companionName}/>}}/>
 if(roomOpen&&room)return <div className="home handheld">{room}</div>
 const quickContent=quick&&<QuickEntryPanel close={()=>Quick(false)} create={create} data={schedule} today={today} l={l} title={title} open={t=>{Quick(false);open(t)}}/>
 if(!sceneOverride&&!entry.publicFixture)return <NaritaHub profile={portrait()} room={room} quickContent={quickContent} ja={ja} today={today} hour={hour} suit={suit} cat={outside} motion={motion} sprites={opts.sprites} go={go} menu={menu} select={route.select} map={()=>MapOpen(true)} quick={()=>Quick(true)} search={()=>SearchOpen(true)} receipt={receipt} count={counts[1]} notice={route.notice}/>
 return <div className={"home handheld"+(wide?" admire":"")+(motion&&dir<0?" slideBack":"")}><WorldScene id={newId} theme={sceneTheme} wide={wide} legacyWalker={!entry.publicFixture} onGarage={()=>go(6)} onSelect={route.select} weather={skyFx} month={+today.slice(5,7)} hour={hour} motion={motion} arrival={route.arrival} ja={ja} actor={{suit,cat:outside,enabled:opts.sprites,sound:sound,volume:volume}}/><Ambience motion={motion} rain={allowsOutdoorWeather(newId)&&skyFx===2} volume={amb}/>
{wide?<div className="viewer"><button autoFocus onClick={()=>Wide(false)}><ChevronLeft/>{l("返回","戻る")}</button></div>:<>
<div className="top"><button className="brand titleBrand" onClick={()=>SceneOverride(null)} aria-label={l("返回猛物语主场景","メインシーンに戻る")}><SiteImage unoptimized width={1200} height={400} loading="eager" style={{height:"auto"}} src="/takeru-title.webp" alt=""/><span>6.7</span></button><button onClick={()=>go(13)}><Save/>{receipt}</button><button id="eye" aria-label={l("全屏看景","風景を見る")} onClick={()=>Wide(true)}><Eye/></button><button id="searchKey" aria-haspopup="dialog" aria-label={l("全局搜索","全体検索")} onClick={()=>SearchOpen(true)}><Search/></button><button aria-label={menu[7]} onClick={()=>go(7)}><Settings/></button></div>
<button id="quickKey" className="fastEntry" aria-haspopup="dialog" aria-label={l("快速记录与近期安排","記録と予定")} onClick={()=>Quick(true)}><Plus/><CalendarDays/></button>
{quickContent}
<div className="scene"><div className="chapter">{textValue(chapter.code)||"CHAPTER 06"}</div><h1>{txt(chapter,"note")}</h1><LocationLine id={newId} legacy={locationSlot} ja={ja} today={today}/>{room}</div>
<div className={"controls castBase"+(motion?" moving":"")}>{!newId&&opts.sprites&&entry.publicFixture&&<Sprites companionName={companionName} companion={outside} suit={suit} motor={motor} ambient={amb} place={locationSlot} visualPhase={sceneClockPhase(hour)} paused={quick||!!edit||report} motion={motion} ja={ja} profile={(ridden,side)=>{go(6,false,!!ridden);Arrival(side)}} rain={skyFx===2} win={!!rewardFx}/>}<SceneConnections id={newId??(!entry.publicFixture?titleForChoice(null,locationSlot).id:undefined)} ja={ja} onSelect={route.select} notice={route.notice}/>{!newId&&<button className="garageKey" onClick={()=>go(6)}><Emblem i={6}/>{vehicleName}{(low||mnt.some(a=>a.alert))&&<TriangleAlert/>}</button>}<button type="button" id="mapKey" className="mapKey" onClick={()=>{MapOpen(true);scrollTo(0,0)}}><MapPin/>{l("成田地图","成田マップ")}</button>
{portrait()}
<div className="focus"><button className="grow" aria-haspopup={mission?"dialog":undefined} onClick={()=>mission?open(mission):go(1)}><div><small>{l("逾期","超過")} {counts[0]} · {l("今天","今日")} {counts[1]} · {focused?focused.bucket===0?l("逾期事项","超過事項"):focused.bucket===1?l("今日事项","今日の予定"):focused.bucket===2?l("优先事项","優先事項"):focused.bucket===5?l("待处理","要対応"):l("下一日程","次の予定"):l("暂无行动","予定なし")} {textValue(focused?.day).slice(5).replace("-",".")}</small><strong>{mission?title(mission):menu[1]}</strong>{focused?.dependency.state==="waiting"&&<small>{focused.actionTask.id!==focused.t.id?l("目标：","目標：")+title(focused.t)+l("（先处理前置）","（前提を先に対応）"):l("前置任务未完成，请核对详情","前提が未完了・詳細を確認")}</small>}{focused?.dependency.state==="review"&&<small>{l("前置关系需核对","前提を要確認")}</small>}{study&&mission&&<small>{textValue(mission.title)}</small>}</div></button>{focus.length>1&&<button aria-label={l("切换事项","次の予定")} onClick={()=>J((slide+1)%focus.length)}>{slide%focus.length+1}/{focus.length}<ChevronRight/></button>}</div>
<button className="quest" onClick={()=>go(1)}><Emblem i={1}/>{menu[1]}</button><div className="pad">{[2,3,4,5].map(button)}</div></div></>}</div>}
function row(t:Task){const relation=t.prerequisiteId?dependency(t,byId):null;return <div className="row" key={t.id}>{!arc(t)&&t.kind!==7&&t.status!==2&&<button className="box" aria-pressed={pick.includes(t.id)} aria-label={l("勾选","選択")+title(t)} onClick={()=>P(pick.includes(t.id)?pick.filter(id=>id!==t.id):[...pick,t.id])}>{pick.includes(t.id)&&<Check/>}</button>}<button className="fill" aria-haspopup="dialog" onClick={()=>open(t)}><span className="grow"><strong>{title(t)}</strong>{study&&<small>{textValue(t.title)}</small>}<small>{[textValue(t.code),textValue(kinds[t.kind]),t.id==="s9"?n(numValue(car.due))+" km":t.id==="s8"?l("每月","毎月"):"",textValue(labels[t.cat]),t.status!==2&&act(t)?textValue(action[t.action]):"",textValue(t.date),textValue(t.due)&&textValue(t.due)+l(" 截止"," 期限"),relation?.state==="waiting"?l("前置未完成","前提未完了"):relation?.state==="review"?l("前置需核对","前提を要確認"):"",numValue(t.xp)?(paid.has(t.id)?l("已结算 ","精算済 "):"+")+numValue(t.xp)+" EXP":""].filter(Boolean).join(" · ")}</small></span><em className={stc(t)}>{t.kind===7?kinds[7]:textValue(state[t.status])}</em></button></div>}
function quests(){return <><ModulePanel ja={ja} data={panelData} reveal={reveal} onReveal={Z}/><WeeklyReview ja={ja} today={today} data={weekly} reveal={reveal}/><Calendar {...props}/><MotuanAdvisor tasks={live} companionName={companionName} companion={companion.selected} log={log} baseline={baseline} all={all} today={today} rev={log.length} ja={ja} privateMode={!entry.publicFixture} offline={offline||warn} title={title} open={open}/><AiQuest save={save} today={today} ja={ja} l={l} blocked={busy||offline||warn||uncertain} existingIds={log.map(e=>e.task.id)}/><WeekQuest dates={panelData?.dates??[]} tasks={live} today={today} l={l} open={open} title={title}/>{panelData&&<RouteCard dates={panelData.dates} today={today} ja={ja} l={l}/>}<div className="rail"><Pick on={!drawer&&!more} onClick={()=>{G(false);More(false)}}>{l("任务树","一覧")}</Pick><Pick on={more} onClick={()=>{go(1);More(true)}}>{l("日程","予定")}</Pick><Pick on={!!(drawer||f||cat||st||q)} expanded={drawer} controls="quest-filters" onClick={()=>{G(!drawer);More(false)}}><SlidersHorizontal/>{l("筛选","絞り込み")}</Pick></div>
{more?<><MonthCalendar items={calItems} today={today} l={l} title={title} open={open}/><section>{agenda.map(({t,d,i})=><button className="line" aria-haspopup="dialog" key={t.id+i} onClick={()=>open(t)}><span className="grow"><small>{d} · {i?l("截止","期限"):textValue(t.code)}</small>{title(t)}</span><em>{delta(d)<0?filters[4]:delta(d)?"D−"+delta(d):l("今天","本日")}</em></button>)}{!agenda.length&&l("暂无日程","予定なし")}</section></>:<>
{drawer&&<section id="quest-filters"><Select items={[l("全部类别","全種類"),...kinds]} v={filterKind} set={K} label={l("类别","種類")}/><input type="search" aria-label={l("搜索任务","クエスト検索")} value={q} placeholder={l("搜索中日文或编号","日中両言語・番号で検索")} onChange={e=>Q(e.target.value)}/><div className="pair"><Select items={[l("全部主题","全分野"),...labels]} v={cat} set={C} label={l("主题","分野")}/><Select items={[l("全部状态","全状態"),...state]} v={st} set={S} label={l("状态","状態")}/></div><div className="chips">{filters.map((v,i)=><Pick c="chosen" key={i} on={f===i} onClick={()=>F(i)}>{v}</Pick>)}</div>{[1,2].includes(f)&&<small>{l("今天至未来七天","本日から7日後まで")}</small>}<button className="add" onClick={()=>go(1)}>{l("清除筛选","リセット")}</button></section>}
{l("今日行动 主线剧情 支线任务 等待触发 完成记录","今日 メイン サブ 発生待ち 完了履歴").split(" ").map((g,i)=>{const a=list.filter(t=>group(t)===i).sort((a,b)=>i===0?priorities.indexOf(a)-priorities.indexOf(b):+(a.status===2)-+(b.status===2));if(!a.length)return null;return <section className="tree" key={[i,cat,st,f,q].join(":")}><details open={i===0||!!(filterKind||f||cat||st||q)}><summary><Flag/>{g}<em>{a.filter(t=>t.status!==2).length} {l("待办","未完")} / {a.length}</em><ChevronDown/></summary>{a.map(t=>paired&&t.id==="s1"?<details key="paired" className="bundle"><summary>{l("机场工作 · 培训与排班","空港勤務 · 研修とシフト")}<ChevronDown/></summary>{row(t)}{row(at("q6"))}</details>:row(t))}</details></section>})}{!list.length&&<button className="add" onClick={()=>go(1)}>{l("无结果 · 重置","該当なし・リセット")}</button>}</>}</>}
function card(t:Task){if(t.id===cash.id)return <section key={t.id}><small>{textValue(t.date)} · {l("历史快照","過去の記録")}</small><p>{reveal?"¥"+n(numValue(+t.note)):"¥ ••••••"}</p>{money}<small>{l("当前账本合计","現在の合計")}</small></section>;const I=icons[view];return <section key={t.id} className="record"><button className="line" aria-haspopup="dialog" onClick={()=>open(t)}><I/><strong className="grow">{title(t)}{study&&<small>{textValue(t.title)}</small>}</strong><ChevronRight/></button>{t.id===cash.id?<>{money}<small>{l("日本资金快照 · 非实时余额","国内資金の記録・リアルタイム残高ではありません")}</small></>:<p>{view===3&&!reveal?"•••":txt(t,"note").replaceAll("｜"," · ")}</p>}{study&&t.note&&t.id!==cash.id&&(view!==3||reveal)&&<small>{textValue(t.note)}</small>}{textValue(t.date)&&<small>{textValue(t.date)}</small>}{t.section===3&&rankLabel(t.code)&&<em>{rankLabel(t.code)}</em>}{t.section===5&&<Contact {...props} person={t}/>}</section>}
function book(){
 const journalForGrowth=view===2?effective(log):[]
 const gradesBefore=view===2?textValue([seed.find(t=>t.id==="r1-1")?.note||"",...journalForGrowth.filter(e=>e.task.id==="r1-1").map(e=>e.task.note)].at(-2)):""
 const rows=all.filter(a=>a.section===sub&&!arc(a)&&(a.id!=="r1-2"||!/[?？未—]/.test(a.note)))
 if(view===2)return <><Wardrobe l={l} choice={opts.wear} set={wear=>set({wear})}/><section>{portrait()}<div className="between"><span>{age===null?l("示例玩家","架空プレイヤー"):age+l("岁","歳")}</span><span>{n(exp)} EXP</span><em>{sp} SP</em></div></section><LevelOutlook ja={ja} today={today} data={level}/><ShareCard lv={lv} exp={exp} progress={progress} need={lv*100} title={txt(profile,"note").split("｜")[1]||""} chapter={textValue(chapter.code)} date={today} done={all.filter(t=>ord(t)&&t.status===2).length} ja={ja} l={l}/>
 <details className="panel"><summary><Medal/>{l("装备副称号","サブ称号を装備")}<ChevronDown/></summary>{all.filter(t=>subIds.includes(t.id)||t.section===3&&!arc(t)&&t.kind===1).map(t=>{const v=textValue(t.title)+(t.id==="r3-1"?"（SS）":"");return <button key={t.id} className="line" aria-pressed={subEquipped(profile.note,v)} onClick={()=>v&&save([{...profile,note:textValue(profile.note).split("｜")[0]+"｜"+v,jNote:textValue(jp(profile,"note",baseline)).split("｜")[0]+"｜"+jp(t,"title",baseline)+(t.id==="r3-1"?"（SS）":"")}])}>{title(t)}{t.id==="r3-1"?"（SS）":""}{subEquipped(profile.note,v)&&<Check/>}</button>})}</details>
 <GrowthTrace journal={journalForGrowth} today={today} previous={gradesBefore} current={textValue(at("r1-1").note)} l={l} ja={ja}/><Growth {...props}/><Pathways {...props}/><section><h3>{l("培养路线","育成ルート")}</h3>{spent(plan).map((v,i)=>v>0&&<details key={i}><summary>{l(stats[i],statsJ[i])} · {v} SP</summary><div className="chips">{(ja?focusJa:focusZh)[i].split("/").map((x,k)=>{const active=at("focus-"+i)?.kind===k;return <Pick c="chosen" key={k} on={active} onClick={()=>save([{...blank,id:"focus-"+i,section:8,title:stats[i]+"方向",jTitle:statsJ[i]+"方針",kind:active?2:k,note:active?"":focusZh[i].split("/")[k]}])}>{active?"✓ ":""}{x}</Pick>})}</div></details>)}<small>{l("按下方配点显示重点，建议自选，不追加每日任务。","下の配分に応じて表示。日課の追加なし。")}</small></section><Radar previous={gradesBefore} key={plan?.note||"plan"} l={l} grades={textValue(at("r1-1").note)} plan={plan} total={sp} commit={note=>save([{...blank,id:"sp-plan",title:"培养方向",jTitle:"育成方針",note,section:8}])}/>{rows.map(card)}</>
 if(view===3)return <><Finance {...props} reveal={reveal} onReveal={Z}/><FinanceOutlook ja={ja} today={today} data={finance} reveal={reveal} budget={monthBudget?.cost} budgetConflict={!monthBudget} editBudget={monthBudget?()=>open(monthBudget):undefined} blocked={busy||uncertain||offline||warn||err==="conflict"}/><button className="carLink" onClick={()=>go(6)}><span><small>{display?.vehicleIdentity.label??"DEMO VEHICLE"}</small>{vehicleName}　{menu[6]}<small>{reveal?n(numValue(car.km))+" km · "+textValue(car.date):l("里程已隐藏","走行距離は非表示")}</small></span><ChevronRight/></button>{rows.slice(1).filter(t=>!["r2-10","r2-11"].includes(t.id)).map(card)}<details className="panel"><summary>{l("历史预算与资金快照","過去の家計記録")}</summary>{[cash,at("r2-10"),at("r2-11")].map(card)}</details></>
 if(view===4)return <><section className="medals"><SiteImage unoptimized width={100} height={108} loading="eager" style={{height:"auto"}} src="/crest.svg" alt=""/><div><small>HALL OF FAME</small><h2>{txt(profile,"note").split("｜")[1]}</h2><small>{l("普通 · 系列 · 隐藏","通常・シリーズ・シークレット")}</small></div></section>{panelData && <AchievementGallery data={gallery(all,paid,panelData.dates,today)} ja={ja} study={study}/>}<AchievementOutlook ja={ja} today={today} data={achievementOutlookData}/><AchievementHall baseline={baseline} records={rows} all={all} paid={paid} entries={effective(log)} settled={tasks.filter(t=>paid.has(t.id)&&t.xp)} equipped={txt(profile,"note").split("｜")[1]||""} ja={ja} l={l} title={title} txt={txt} fmtDate={stamp=>stampDay(stamp)||"—"} open={open} settledRow={row}/></>
 if(view===5)return <><Chronicle {...props} save={async changes=>{await save(changes)}} exp={exp}/><div className="library">{[14,8,9,10,11,12,13].map(button)}</div><h3><LifeIcon name="profile"/>{l("人生履历","これまでの歩み")}</h3>{rows.map(card)}</>
 if(view===10&&!entry.publicFixture)return <><CompanionGallery state={companion} profiles={privateProfiles} ja={ja}/>{rows.map(card)}</>
 if(view===9){const count=albumCount(at("r6-0").note);return <>{card(rows[0])}<section><h3><Music/>{title(rows[1])}<em>{count} / 12</em></h3><div className="track" aria-hidden><i style={{width:count/12*100+"%"}}/></div><button className="tracklist" aria-haspopup="dialog" onClick={()=>open(rows[1])}>{txt(rows[1],"note").split("｜").map((s,i)=><span key={i}><b>{(i+1+"").padStart(2,"0")}</b>{s}</span>)}</button></section><MusicWall ja={ja} albumGoal={12}/>{rows.slice(2).map(card)}</>}
 return rows.map(card)}
function history(){const page=historyPage(indices,historyPageNo,limit),events=page.indices.map(index=>({...log[index],i:log.length-index-1}));return <><div className="rail">{l("全部 任务 车库 财务 存档","全て 任務 車庫 家計 セーブ").split(" ").map((x,i)=><Pick key={x} on={hist===i} onClick={()=>{Hist(i);Limit(30);HistoryPageNo(0)}}>{x}</Pick>)}</div><button className="add" aria-pressed={reveal} onClick={()=>Z(!reveal)}>{reveal?<EyeOff/>:<Eye/>}{l("财务金额","金額表示")}</button><button className="add" onClick={()=>{go(1);F(6)}}><Archive/>{filters[6]}</button>{page.paged?<div className="historyPager"><button className="add" disabled={page.current===0} onClick={()=>HistoryPageNo(Math.max(0,page.current-1))}>{l("上一页","前へ")}</button><span role="status">{page.start+1}–{page.start+events.length} / {indices.length}</span><button className="add" disabled={page.current>=page.pages-1} onClick={()=>HistoryPageNo(Math.min(page.pages-1,page.current+1))}>{l("下一页","次へ")}</button></div>:null}{events.map(({task:t,stamp,award,i})=>{const old=historyBefore(log,log.length-i-1,t.id),base=seed.find(a=>a.id===t.id),before=old?{...blank,...base,...old}:base
return <details className="panel" key={stamp+":"+(log.length-i-1)}><summary><span className="grow">{title(t)} {numValue(award)?" +"+numValue(award)+" EXP":""}<small>{stampText(ja,stamp)}</small></span><ChevronDown/></summary>{[before,t].map((a,j)=>a&&<p key={j}>{j?l("保存后","変更後"):l("保存前","変更前")}　{title(a)} {arc(a)?filters[6]:""}　{ord(a)?[textValue(state[a.status]),textValue(labels[a.cat]),textValue(action[a.action]),textValue(a.code),textValue(kinds[a.kind])].join(" · "):""}　{textValue(a.date)} {textValue(a.due)}<br/>{a.id===cash.id&&!reveal?"••••••":txt(a,"note")} {a.section<15&&txt(a,"next")} {a.section===10&&(reveal?"¥"+n(numValue(a.cost)):"¥ ••••••")} {a.section===11&&[numValue(a.km)+" km",numValue(a.cost)+" km",textValue(a.due)].join(" · ")} {a.section===7&&[numValue(a.km)+" km","¥"+numValue(a.cost),numValue(a.litres)+" L"].join(" · ")}</p>)}{(t.section<8||t.section>=10&&t.section!==14)&&at(t.id)&&<button className="add" aria-haspopup="dialog" onClick={()=>open(at(t.id))}>{l("打开最新记录","最新の記録を開く")}</button>}</details>})}{!page.paged&&limit<indices.length&&<button className="add" onClick={()=>Limit(limit+30)}>{l('查看更多','もっと見る')}</button>}{hist<2&&<section><h3>{textValue(baseline.date)} · {entry.publicFixture?"DEMO":l("基线","基準")}</h3><p>{n(numValue(baseline.xp))} EXP</p>{seed.filter(t=>ord(t)&&t.status===2).sort((a,b)=>textValue(b.date).localeCompare(textValue(a.date))).map(t=>row(t))}</section>}</>}
function annual(){const years=[...new Set([+today.slice(0,4),2026,...log.map(e=>+stampDay(e.stamp).slice(0,4)).filter(Boolean)])].sort((a,b)=>b-a)
const journal=effective(log).filter(e=>{const d=stampDay(e.stamp);return !!d&&d<=today}),y=year+"",done=annualCompletions(log,y,baseline).filter(t=>validDay(t.date)&&t.date<=today),gain=journal.filter(e=>stampDay(e.stamp).startsWith(y)).reduce((a,b)=>a+numValue(b.award),0)
return <><Select items={years.map(String)} v={years.indexOf(year)} set={i=>Year(years[i])} label={l("年份","年度")}/><section><h3>{year} · {l("年度足迹","年間の歩み")}</h3><h2>{done.length} {l("项完成","件クリア")}</h2><p>{l("本站新增结算","サイトでの獲得分")}　+{n(gain)} EXP</p><small>{l("按完成时间或原始日期统计，未标日期的历史事项不计。历史经验已含在初始存档中。","完了日または元の記録日があるものを集計。過去の経験値は初期記録に含まれます。")}</small></section><AnnualOutlook ja={ja} today={today} year={year} labels={labels} data={annualOutlookData}/><AnnualPanel done={done} events={journal} entries={car.entries} year={year} l={l} ja={ja} today={today} all={all} baseline={baseline} blocked={busy||offline||warn||uncertain||err==="conflict"} save={changes=>save(changes,false)} cardKey={year+"-"+log.length+"-"+lang}/><YearView log={log} year={year} ja={ja} l={l} baseline={baseline}/>{labels.map((c,i)=>done.some(a=>a.cat===i)&&<details className="panel" key={i}><summary>{c}<em>{done.filter(a=>a.cat===i).length}</em><ChevronDown/></summary>{done.filter(a=>a.cat===i).map((t,j)=><p key={t.id+j}>{textValue(t.date)}　{title(t)}</p>)}</details>)}</>}
function settings(){return <><Palette v={opts.palette} onPick={palette=>set({palette})} l={l}/><StartTour ja={ja}/><details className="panel"><summary>{l("环境与车辆音效","環境・車両音")}</summary>{(["amb","motor"] as const).map(k=>{const max=k==="amb"?AMBIENT_VOLUME_MAX:MOTOR_VOLUME_MAX;return <Vol key={k} label={k==="amb"?l("环境与墨团","環境と墨団"):l(vehicleName+" 发动机","エンジン")} value={k==="amb"?amb:motor} max={max} onChange={v=>{wake();set({[k]:v})}} onUp={v=>effect(k==="amb"?"wind":"engine",v)}/>})}<small>{l("背景音乐音量请用手机侧边按键调节；环境与发动机音量上限已压低，避免盖过背景音乐。","BGMの音量は端末の側面ボタンで調整してください。環境音とエンジン音はBGMを邪魔しないよう上限を下げています。")}</small></details>{sound&&<section><Vol label={l("按键音量","音量")} value={volume} onChange={v=>set({volume:v})} onUp={tap}/></section>}<section><Weather on={opts.sky} set={()=>set({sky:!opts.sky})} l={l}/>{opts.sky&&<small>{code===null?l("本地场景","標準背景"):skyFx===2?l("雨景","雨"):l("普通街景","通常の街並み")}</small>}<ToggleLine on={opts.sprites} onClick={()=>set({sprites:!opts.sprites})}>{l("街头角色","街のキャラ")}</ToggleLine></section><details className="panel"><summary><Languages/>{l("语言","言語")}<em>{langNames[lang]}</em><ChevronDown/></summary><div className="chips">{langNames.map((s,i)=><Pick c="chosen" key={i} on={lang===i} onClick={()=>set({lang:i})}>{s}</Pick>)}</div><small>{l("新文字未翻译时显示原文，已翻译内容即时切换。","翻訳のない項目は原文を表示します。")}</small>{study&&studyTerms}</details><section><h3>{l("成田场景","成田の風景")}</h3><div className="pair"><label>{l("时间","時間帯")}<Select items={ja?themeJa:themeZh} v={theme} set={theme=>set({theme})} label={l("时间","時間帯")}/></label><label>{l("环境特效","エフェクト")}<Select items={ja?weatherJa:weatherZh} v={weather} set={weather=>set({weather,sky:false})} label={l("环境特效","エフェクト")}/></label></div><small>{l("手动选择特效会关闭天气联动。","手動選択で天気連動を解除します。")}</small>
{(["motion","sound"] as const).map((k,i)=><ToggleLine key={k} on={opts[k]} onClick={()=>{set({[k]:!opts[k]});if(i&&!sound)tap(volume)}}>{i?<Volume2/>:<Star/>}{i?l("按键音","操作音"):l("场景动画","アニメーション")}</ToggleLine>)}</section><section><ToggleLine on={opts.alerts} onClick={toggleAlerts}><Clock/>{l("本机提醒","端末通知")}</ToggleLine><small>{l("仅在应用打开检查时、存在明天前的日程或保养提醒时触发，每天最多一次。关闭应用后不推送。","起動中に翌日までの予定や整備があれば1日1回まで通知。終了中の配信はありません。")}</small></section></>}
function slot(){return <><section><h3><Save/>SAVE SLOT 001<em>REV {log.length}</em></h3><p>Lv. {lv}　·　{n(exp)} EXP　·　{free} SP</p><small>{l("站内读取","読込時刻")}　{lastRead||"—"} JST</small><button className="add" onClick={()=>load()}><RefreshCw/>{l("重新读取","再読込")}</button></section><SaveOutlook ja={ja} today={today} data={saveOutlookData}/><Health log={log} day={backupDay} today={today} stale={warn||offline||uncertain} reset={check.reset} pending={check.pending} l={l}/><Vault baseline={baseline} onDenied={onDenied} log={log} done={a=>{L(a);P([]);Z(false)}} l={l} ja={ja} refresh={load}/><section><h3><CloudCheck/>GPT · 10:00 JST</h3>{sync&&<small>{title(sync)}　</small>}<strong>{receipt}</strong>{check.checkedAt&&<p>{stampText(ja,check.checkedAt)} JST</p>}{check.reset?<small>{l("恢复前的回执已失效","復元前の照合は無効です")}</small>:sync?<><p>{textValue(sync.date)} · {txt(sync,"note")}</p><small>{l("上一次写入的核对记录，后续修改以下方历史为准。","前回の照合記録です。以降の変更は履歴を参照してください。")}</small></>:<p>{l("尚未收到每日任务的核对记录。","定期照合の記録はまだありません。")}</p>}<button className="line" onClick={()=>go(8)}><History/>{menu[8]}<ChevronRight/></button></section></>}
function add(kind=0){open({...blank,kind,section:sub,cat:Math.max(0,cat-1),date:sub?today:"",...(sub===7?{title:garageTypes[kind],jTitle:garageJa[kind],km:car.km,cat:5}:{})})}
function form(t:Task){
 const financial=t.section===10,maint=t.section===11,cal=t.section===13,contact=t.section===12,garage=t.section===7,isMoney=t.id===cash.id
 const change=(v:Partial<Task>)=>E(prev=>prev?{...prev,...v}:prev)
 if(isBudgetRecord(t))return validBudgetRecord({...t,cost:0})?<form inert={busy} aria-busy={busy} onSubmit={e=>{e.preventDefault();if(!busy&&!saving.current&&!discard&&!uncertain&&!offline&&!warn&&validBudgetRecord(t))save([t])}}><h3>{l("月度预算","月間予算")} · {textValue(t.date).slice(0,7)}</h3><label>{"支出上限"} · ¥<input autoFocus data-quick-focus="true" required inputMode="numeric" type="number" min={0} max={99999999} value={numValue(t.cost)} onChange={e=>change({cost:+e.target.value})}/></label><small>{l("输入 0 清除本月预算。仅计算已记支出，不改余额。","0で今月の予算を解除。記録済み支出のみを計算し、残高は変更しません。")}</small><button className="gold" disabled={busy||uncertain||offline||warn||err==="conflict"||!validBudgetRecord(t)}><Check/>{"保存"}</button></form>:<p role="alert">{l("预算记录需要核对","予算記録を要確認")}</p>
 function field(k:"title"|"note"|"next",name:string){
 const j=k==="title"?"jTitle":k==="note"?"jNote":"jNext"
 const v=textValue(ja&&!isMoney?jp(t,k,baseline):t[k]),o=textValue(t[k])
 function update(s:string){if(isMoney)change({note:s});else if(ja)change({[j]:s,...(!t.id||!t[k]||t[k]===v?{[k]:s}:{})});else change({[k]:s,[j]:""})}
 return <label>{name}{k==="title"?<input required maxLength={80} value={v} onChange={e=>update(e.target.value)}/>:<textarea maxLength={1400} value={v} onChange={e=>update(e.target.value)}/>}{study&&o&&v!==o&&<small>{o}</small>}</label>}
 return <form inert={busy} aria-busy={busy} onSubmit={e=>{e.preventDefault();if(!busy&&!saving.current&&!discard)save([t])}}>
 {garage&&<Select items={ja?garageJa:garageTypes} v={t.kind} label={l("车库记录类型","ガレージ記録の種類")} set={kind=>change({kind,title:garageTypes[kind],jTitle:garageJa[kind],code:"",litres:0,full:false})}/>}
 {t.section<10||t.section>=15?field("title","名称"):<h3>{title(t)}</h3>}
 {t.section===3&&!seed.some(x=>x.id===t.id)&&<><label>{l("成就类型","実績の種類")}<Select label={l("成就类型","実績の種類")} v={t.kind} set={kind=>change({kind})} items={l("普通 可装备称号 系列 隐藏","通常 装備可能 シリーズ 隠し").split(" ")}/></label><label>{l("难度 · 仅分类，不发放经验","難度・分類のみ")}<Select label={l("难度","難度")} v={rankIndex(t.code)} set={x=>change({code:rankCode(x)})} items={rankItems}/></label></>}
 {cal&&<Select label={l("是否上课","登校日")} items={ja?lessonsJ:lessons} v={t.kind} set={kind=>change({kind})}/>}
 {financial&&<><label>{t.kind<4?l("当前余额","残高"):t.kind<6?l("未偿还金额","未払額"):l("流水金额","金額")} · ¥<input inputMode="numeric" type="number" min={t.kind>=6?1:0} max={99999999} required autoFocus={!t.id&&t.kind>=6} data-quick-focus={!t.id&&t.kind>=6?"true":undefined} value={!t.id&&t.kind>=6&&!numValue(t.cost)?"":numValue(t.cost)} onChange={e=>change({cost:+e.target.value})}/></label><small>{t.kind<6?l("同一天同一项只保留一份余额，历史修改可回看。","同日の同項目は上書きし、履歴を保持。"):l("不自动增减余额。","残高には反映されません。")}</small></>}
 {maint&&<><label>{l("上次整备里程","前回整備距離")} km<input type="number" min="0" inputMode="numeric" value={numValue(t.km)||""} onChange={e=>change({km:+e.target.value})}/></label><div className="pair"><label>{l("下次检查里程","次の点検距離")}<input type="number" min="0" inputMode="numeric" value={numValue(t.cost)||""} onChange={e=>change({cost:+e.target.value})}/></label><label>{l("提醒日期或到期日","点検日・満期日")}<input type="date" value={textValue(t.due)} onChange={e=>change({due:e.target.value})}/></label></div><small>{l("里程剩 200 km 或日期剩 30 天开始提示，可留空。","残り200km・30日前から通知。空欄も可能です。")}</small></>}
 {t.id==="s9"&&<button type="button" className="add" onClick={()=>{if(JSON.stringify(t)===initial.current){close();go(6)}else Discard(true)}}>{menu[6]} · {n(numValue(car.km))} / {n(numValue(car.due))} km</button>}
 {ord(t)&&<><div className="pair"><label>{l("状态","状態")}<Select items={state} v={t.status} set={status=>change({status,action:status===2?0:t.action})} label={l("状态","状態")}/></label><label>{l("处理方式","対応")}<Select items={action} v={t.action} set={action=>change({action})} label={l("处理方式","対応")}/></label></div>
 {field("next",l("下一步行动","次の行動"))}</>}
 <div className="pair"><label>{maint?l("上次记录日期","前回記録日"):l("记录日期","記録日")}<input type="date" value={textValue(t.date)} required={garage||isMoney||t.section>=10} max={financial||garage?today:undefined} readOnly={cal||financial&&t.kind<6&&!!at(t.id)} onChange={e=>change({date:e.target.value,...(financial&&t.kind<6?{id:"bal-"+t.kind+"-"+e.target.value}:{})})}/></label>{ord(t)&&<label>{l("截止日期","期限")}<input type="date" value={textValue(t.due)} onChange={e=>change({due:e.target.value})}/></label>}</div>
 {garage&&<><div className="pair"><label>{l("表显","走行距離")} km<input type="number" inputMode="numeric" required autoFocus={!t.id&&t.kind<=2} data-quick-focus={!t.id&&t.kind<=2?"true":undefined} min={t.kind<3?1:0} value={numValue(t.km)||""} onChange={e=>change({km:+e.target.value})}/></label><label>{l("新增支出","追加費用")} ¥<input type="number" inputMode="numeric" min="0" placeholder="0" value={numValue(t.cost)||""} onChange={e=>change({cost:+e.target.value})}/></label></div>{t.kind===2&&<><label>{l("加油量","給油量")} L<input required type="number" min=".001" step=".001" inputMode="decimal" value={numValue(t.litres)||""} onChange={e=>change({litres:+e.target.value})}/></label><label className="check"><input type="checkbox" checked={t.full===true} onChange={e=>change({full:e.target.checked})}/>{l("已加满","満タン")}</label></>}<small>{l("只填未入账金额。按最高表显计算，下次换油 = 上次换油表显 + 1,500 km。","未計上分のみ入力。最大走行距離を使用し、次回交換は前回＋1,500 km。")}</small></>}
 {garage&&t.kind===3&&<Select label={l("关联保养项目","整備項目")} items={[l("不关联","指定なし"),...(ja?partsJ:parts)]} v={partChoice(t.code)} set={i=>change({code:i?"part-"+(i-1):""})}/>}
 {garage&&numValue(t.cost)>0&&<label className="check"><input type="checkbox" checked={link}  onChange={e=>Link(e.target.checked)}/>{l("关联支出流水（不改余额）","支出連携（残高変更なし）")}</label>}
 {t.section>=15&&<><label>{t.section===15?l("心情","気分"):l("数量或标签","数量・タグ")}<input value={textValue(t.code)} maxLength={40} onChange={e=>change({code:e.target.value})}/></label>{t.section===16&&<><label>km<input type="number" min="0" value={numValue(t.km)} onChange={e=>change({km:+e.target.value})}/></label>{!t.kind&&<Select items={state} v={t.status} set={status=>change({status})} label={l("状态","状態")}/>}</>}<Photo t={t} change={change} l={l}/></>}
 {field("note",isMoney?l("日元整数","円単位"):l("备注","メモ"))}
 {ord(t)&&<><details open={!t.id}><summary>{textValue(t.code)||l("分类","分類")} · {textValue(labels[t.cat])}<ChevronDown/></summary><div className="pair"><Select items={labels} v={t.cat} label={l("主题","分野")} set={cat=>change({cat})}/><Select items={kinds.slice(0,t.kind===7?8:7)} v={t.kind} set={kind=>change({kind,...([1,2,7].includes(kind)&&t.prerequisiteId?{prerequisiteId:""}:{})})} label={l("类别","種類")}/></div><input aria-label={l("任务编号","クエスト番号")} placeholder={l("任务编号","クエスト番号")} value={textValue(t.code)} readOnly={!!at(t.id)?.code} onChange={e=>change({code:e.target.value})}/></details>
 <PrerequisitePicker key={t.id||"new"} task={t} all={all} title={title} l={l} change={prerequisiteId=>change({prerequisiteId})}/><label className="check"><input type="checkbox" checked={t.priority===true} onChange={e=>change({priority:e.target.checked})}/>{l("优先显示在首页","ホームで優先表示")}</label><small>{paid.has(t.id)?l("已计入旧账，不重复奖励","精算済み・再付与なし"):numValue(t.xp)?"+"+numValue(t.xp)+" EXP":l("无预设奖励","報酬未設定")}</small></>}
 <small>{l("保留历次修改，请勿输入证件、车牌、账号或密码。","履歴が残るため、証明書番号・ナンバー・口座番号・パスワードは入力しないでください。")}</small>
 <div className="buttons">{at(t.id)&&(ord(t)||garage||financial||contact||cal||t.section>=15)&&<button type="button" disabled={busy||uncertain} onClick={()=>save([{...t,arch:!arc(t),kind:ord(t)&&arc(t)&&t.kind===7?3:t.kind}])}><Archive/>{arc(t)?l("恢复","復元"):l("归档","保管")}</button>}<button className="gold" disabled={busy||uncertain||!title(t).trim()}><Check/>{ord(t)&&t.status===2&&reward(t)?l("完成并结算","クリア・精算"):"保存"}</button></div></form>}
if(!ready)return <main className="deck"><section role="status" aria-busy={!warn&&!offline}><h3>猛物語 6.7</h3><p>{offline?l("当前离线，未读取存档。","オフライン・セーブ未読込。"):warn?l("存档暂时无法读取，未显示初始数据。","セーブを読み込めません。"):l("正在读取存档…","セーブ読込中…")}</p>{!warn&&!offline&&<LoadingSkeleton/>}{(warn||offline)&&<button className="gold" onClick={()=>{W(false);load()}}>{l("重新连接","再試行")}</button>}</section></main>
const back=view<=7||view===13?0:5
return <div className="vShell" data-palette={opts.palette} onTouchCancel={()=>{gesture.current=null}} onTouchStart={e=>{gesture.current=null;if(mapOpen||quick||search||busy||e.touches.length!==1||(e.target as HTMLElement).closest("input,textarea,select"))return;const {clientX:x,clientY:y}=e.touches[0];const dlg=!!(edit||report);if(dlg&&(!(e.target as HTMLElement).closest("dialog h3")||modal.current?.scrollTop))return;if(dlg||x<36)gesture.current={x,y,dialog:dlg}}} onTouchEnd={e=>{const start=gesture.current;gesture.current=null;if(!start||e.touches.length||!e.changedTouches.length||busy||quick||search)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(start.dialog&&dy>80&&dy>Math.abs(dx)*1.4)close();else if(!start.dialog&&view&&dx>88&&dx>Math.abs(dy)*1.6)returnPage()}} onClickCapture={e=>{if(amb||motor)wake();if(sound&&(e.target as Element).closest(".sceneMapZoom button")&&mapTick.current?.play(volume))return;if(sound&&(e.target as Element).closest("button,summary"))tap(volume,(e.target as Element).closest("summary")?450:180)}}>
<MusicPlayer ja={ja} sceneLocation={locationSlot} sceneId={newId}>
<Mobile l={l} show={!!view&&!mapOpen&&!search&&!edit&&!report&&!selected.length&&!undo&&!rewardFx}/>{mapOpen?<NaritaMapScreen ja={ja} currentTheme={locationSlot} currentSceneId={newId} notice={route.notice} onClose={()=>{route.cancel();MapOpen(false)}} onSelectScene={choice=>void route.select(choice,()=>MapOpen(false))} onResetScene={()=>{SceneOverride(null);MapOpen(false)}}/>:!view?home():<main key={view} className={"deck deck"+view+(motion?(dir>0?" slideFwd":dir<0?" slideBack":""):"")}><div className="bar"><button onClick={returnPage}><ChevronLeft/>{back?menu[5]:l("返回","戻る")}</button><strong>{view===3&&<CompanionAvatar id={companion.selected} state="idle" motion={false} ja={ja}/>}{view===8&&<CompanionAvatar id={companion.selected} state="idle" motion={false} ja={ja}/>}{menu[view]}{study&&<small>{readings[view]}</small>}</strong><button id="searchKey" className="barSearch" aria-haspopup="dialog" aria-label={l("全局搜索","全体検索")} onClick={()=>SearchOpen(true)}><Search/></button><button aria-haspopup={sub>=0?"dialog":undefined} aria-label={sub>=0?l("新增","追加"):menu[0]} onClick={()=>sub>=0?add():go(0)}>{sub>=0?<Plus/>:<House/>}</button></div>
{view===14?<><AiDiary save={save} today={today} ja={ja} l={l} blocked={busy||offline||warn||uncertain} existingIds={log.map(e=>e.task.id)} done={annualCompletions(log,today.slice(0,4),baseline).filter(t=>t.date===today).slice(-8).map(t=>title(t))}/><Chronicle {...props} save={async changes=>{await save(changes)}} exp={exp} initial={4}/><MemoirOutlook ja={ja} today={today} data={memoirOutlookData}/><Memoir {...props}/></>:view===1?quests():view===6?<><GarageOutlook ja={ja} today={today} data={garageOutlookData} reveal={reveal} onReveal={Z}/><GaragePanel companion={outside} baseline={baseline} car={car} today={today} parts={ja?partsJ:parts} arrival={arrival} suit={garageRide?RIDING_OUTFIT:suit} motor={motor} all={all} l={l} ja={ja} edit={open} add={add} service={<Service {...props}/>} extras={<GarageExtras {...props}/>}/></>:view===7?settings():view===8?<><HistoryOutlook ja={ja} today={today} data={historyOutlookData}/>{history()}</>:view===11?<><ExploreOutlook ja={ja} data={exploreOutlookData}/><Explore key={at("r2-8").next} l={l} record={at("r2-8")} save={ids=>{const note=(display?.travelPrefix[0]??"日本 ")+ids.length+" / 47 · "+ids.map(i=>cnPrefs[i]).join("、"),jNote=(display?.travelPrefix[1]??"日本 ")+ids.length+" / 47 · "+ids.map(i=>prefs[i]).join("、");save([{...at("r2-8"),next:ids.join(),note,jNote},{...at("r3-4"),note,jNote}])}}/></>:view===12?annual():view===13?slot():book()}
{!selected.length&&<BottomNav view={view} go={go} l={l}/>}</main>}
{selected.length>0&&<BatchBar count={selected.length} l={l} onCancel={()=>P([])} onOpen={()=>{H("");lock.current=true;Y(true)}}/>}
{undo&&log.length===undo.rev&&!edit&&!report&&!toast&&!rewardFx&&<button className="reverseNow" onClick={reverseLatest}>{l("撤销本次保存","直前の保存を取消")}</button>}
{!rewardFx&&(busy||uncertain)&&!offline&&!warn&&<div className="motuanCompanion"><CompanionAvatar id={companion.selected} state={resolveMotuanState({busy,reviewing:uncertain})} motion={motion} ja={ja}/><small role="status">{busy?l(companionName+"保存中…",companionName+"が保存中…"):l(companionName+"复核中，先核对版本",companionName+"が確認中")}</small></div>}</MusicPlayer><UnlockNotice count={medalCount} revision={log.length} local={undo?.rev===log.length} l={l}/>{toast&&<div key={noticeN} className="toast" role="status">{toast}</div>}{rewardFx&&<div key={noticeN} role="status" className={"fxbox "+(grade>=500&&motion?"rare":grade>=200?"major":"")}><SiteImage unoptimized width={100} height={108} loading="eager" style={{height:"auto"}} src="/crest.svg" alt=""/><CompanionAvatar id={companion.selected} state="celebrate" motion={motion} ja={ja} className="motuanCelebrate"/>{motion&&<RewardPixels grade={grade} level={rewardFx.startsWith("LEVEL UP")}/>}<strong>{rewardFx}</strong>{grade>=200&&<small>{l("里程碑达成","節目を達成")}</small>}<div className="track" aria-hidden style={{width:"60%"}}><i style={{width:progress/lv+"%"}}/></div><small>Lv. {lv}　·　{n(exp)} EXP</small></div>}
{(warn||offline)&&<aside className="readNotice"><CompanionAvatar id={companion.selected} state="waiting" motion={motion} ja={ja} className="motuanNotice"/><span role="status">{offline?l("当前离线","オフライン"):l("未同步","未同期")} · {l("上次读取","前回の読込")} {lastRead&&lastRead+" JST"}</span><button onClick={load}>{l("重新连接","再試行")}</button></aside>}
{search&&ready&&<GlobalSearch records={all} ja={ja} l={l} title={title} sectionLabel={t=>menu[sectAt(t.section)]} open={open} close={()=>SearchOpen(false)}/>}
 <dialog ref={modal} aria-labelledby="edit-dialog-title" onCancel={e=>{e.preventDefault();close()}}><h3 id="edit-dialog-title"><Save/>{report?l("批量操作","一括操作"):edit&&isBudgetRecord(edit)?l("月度预算","月間予算"):edit&&!ord(edit)?menu[sectAt(edit.section)]:l("任务详情","クエスト詳細")}<button type="button" aria-label={l("关闭","閉じる")} onClick={()=>close()}><X/></button></h3>
{uncertain&&<section role="alert"><p>{checkMessage||l("请先检查版本。若有新增记录，请保留草稿内容，关闭后核对历史，勿重复新增。","版を確認してください。更新があれば下書きを控え、閉じて履歴を確認し、重複登録を避けてください。")}</p><button type="button" disabled={busy} className="line" onClick={checkReceipt}>{l("检查版本（不会提交）","版を確認（送信なし）")}</button></section>}
{report&&<Batch tasks={selected} today={today} title={title} l={l} reward={reward} blocked={busy||uncertain||offline||warn||err==="conflict"||selected.length!==pick.length} save={async changes=>{await save(changes)}}/>}
{collision&&edit&&!discard?<Warn><p role="alert">{l("两端改了相同字段。其他改动已合并，选择冲突字段的来源后再保存。","同じ項目に変更があります。採用する内容を選択してください。")}</p><small>{collision.fields.map(k=>fieldLabel(k,ja,study)).join(" · ")}</small><button className="line" onClick={()=>{const m={...edit};for(const k of collision.fields)Object.assign(m,{[k]:collision.local[k]});E(m);Collision(null)}}>{l("冲突处用我的草稿","下書きを採用")}</button><button className="line" onClick={()=>Collision(null)}>{l("冲突处用最新存档","最新を採用")}</button></Warn>:edit&&discard?<Warn><p role="alert">{l("还有未保存的修改，放弃这次编辑？","未保存の変更を破棄しますか？")}</p><div className="between"><button onClick={()=>close(true)}>{l("放弃","破棄")}</button><button className="gold" onClick={()=>Discard(false)}>{l("继续编辑","編集に戻る")}</button></div></Warn>:edit&&form(edit)}<SaveError err={err} edit={!!edit} busy={busy} recheck={recheck} l={l}/></dialog></div>}



