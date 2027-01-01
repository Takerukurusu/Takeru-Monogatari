import {artUrl,dress,effect,Kitty,RIDING_OUTFIT,MEMORY_OUTFIT,MEMORY_ART} from "./World"
import {MEMORY_WALK,memoryWalkFrame,MEMORY_PET_PAIR,memoryPetStyle} from "./outfit-nine"
import {regularOutfitPose,regularFootGap,regularPassingUrl,regularPassingStyle,HELMET_WALK_PAIR,helmetWalkingStyle,outfitEmoteUrl,idleEmote,outfitEmoteStyle} from "./outfit-motion"
import {useCallback,useEffect,useRef,useState,useSyncExternalStore,type CSSProperties} from "react"
import {independentCrouchUrl,independentCrouchStyle,independentContactX,canIndependentCrouch} from "./independent-crouch"
import {CompanionAvatar} from "./companion-avatar"
import {DigitalMotuan} from "./digital-motuan"
import {MotuanSleep} from "./motuan"
import {companionLabel,companionMotion,type CompanionId} from "./companion-logic"
import {companionRideRig,rigIsReady} from "./companion-ride-art"
import {CATS_ART,MOTUAN_ART,WORKSHOP_ART,createArtRetryCoordinator,retryUrl,streetArtUrls,styleArtUrl,type ArtRetryCoordinator} from "./street-visibility"
import {useArtRetry} from "./art-retry-hook"
type Props={ambient?:number,motor?:number,suit?:number,motion:boolean,ja:boolean,profile:(ridden?:boolean,side?:"left"|"right")=>void,rain?:boolean,win?:boolean,place?:number,visualPhase?:number,paused?:boolean,companion?:CompanionId|null,companionName?:string}
const poses=[6200,3000,3200,1350,1350,2100,1300]
const next=[1,2,3,4,5,0,0]
const strokes=[0,1,2,3,2,1,0,1,2,3,2,1]
const reducedMotionQuery="(prefers-reduced-motion: reduce)"
function subscribeStreetReducedMotion(change:()=>void){
 const query=window.matchMedia(reducedMotionQuery)
 query.addEventListener("change",change)
 return()=>query.removeEventListener("change",change)
}
export function Sprites({suit=7,motor=0,ambient=0,motion:requestedMotion,ja,profile,rain=false,win=false,place=0,visualPhase=place,paused=false,companion="motuan",companionName}:Props){
 const reduced=useSyncExternalStore(subscribeStreetReducedMotion,()=>window.matchMedia(reducedMotionQuery).matches,()=>false)
 const motion=requestedMotion&&!reduced
 const legacy=companion==="motuan"
 const name=companion?companionName||companionLabel(companion,ja):""
 const [pose,P]=useState(0),[tick,F]=useState(0),[ride,R]=useState(0),[hidden,H]=useState(false)
 const [loading,Loading]=useState(false)
 const [space,S]=useState(0)
 const [decodedRig,DecodedRig]=useState<string|null>(null)
 const [committed,Committed]=useState<Record<string,number>>({}),[boardReady,BoardReady]=useState(false),[exhausted,Exhausted]=useState<string[]>([])
 const [ready,Ready]=useState<Record<string,boolean>>({})
 const committedRef=useRef(committed)
 useEffect(()=>{committedRef.current=committed},[committed])
 const rideRig=companionRideRig(companion,space%2?"left":"right")
 const rigSrc=rideRig?.src??null
 const rigReady=rigIsReady(rigSrc,decodedRig)
 const helmetPairReady=Object.values(HELMET_WALK_PAIR).every(src=>ready[src])
 const memoryPetReady=Object.values(MEMORY_PET_PAIR).every(src=>ready[src])
 const [nap,N]=useState(-1),[roam,Roam]=useState(false)
 useEffect(()=>{
 if(!legacy||!motion||ride||loading||paused||hidden){const timer=window.setTimeout(()=>{N(-1);Roam(false)},0);return()=>clearTimeout(timer)}
 let t=0,u=0
 function reset(){N(-1);Roam(false);clearTimeout(t);clearTimeout(u)
 t=window.setTimeout(()=>{Roam(true);N(5);u=window.setTimeout(()=>N(0),2500)},place===5?12000:35000)}
 const frame=requestAnimationFrame(()=>{reset();if(place===5){N(1);u=window.setTimeout(()=>N(-1),1600)}})
 window.addEventListener("pointerdown",reset)
 return()=>{cancelAnimationFrame(frame);clearTimeout(t);clearTimeout(u);window.removeEventListener("pointerdown",reset)}
 },[motion,ride,place,loading,paused,hidden,legacy])
 const currentMotor=useRef(motor)
 useEffect(()=>{currentMotor.current=motor},[motor])
 useEffect(()=>{if(hidden||paused)return;const volume=currentMotor.current;if(ride===2)effect("engine",volume);if(ride===3){const id=setTimeout(()=>effect("stop",volume),1100);return()=>clearTimeout(id)}},[ride,hidden,paused])
 const latest=useRef(profile),clock=useRef({key:"",remaining:0}),navigationSent=useRef(false)
 const finishRide=useCallback((side?:"left"|"right")=>{
  if(navigationSent.current)return
  navigationSent.current=true
  if(side)latest.current(true,side);else latest.current(true)
 },[])

 useEffect(()=>{if(!loading||!motion||hidden||paused)return
 let alive=true
 const assets=(legacy?["rider",space%2?"board-l":"board","workshop"]:["rider",space%2?"left":"park","workshop"]).map(file=>{const img=new Image();img.src=retryUrl(artUrl(file),committedRef.current[artUrl(file)]??0);return img.decode()})
 // Optional full-rig art must never block navigation. Its failure retains the
 // existing separate rider/vehicle fallback; stale completions are ignored.
 const optional=rigSrc?new Promise<string|null>(resolve=>{const img=new Image();img.src=rigSrc;img.decode().then(()=>resolve(rigSrc),()=>resolve(null))}):Promise.resolve(null)
 const limit=setTimeout(()=>{if(alive){alive=false;DecodedRig(null);BoardReady(false);Loading(false);finishRide()}},4000)
 let optionalTimer=0
 const optionalLimit=new Promise<null>(resolve=>{optionalTimer=window.setTimeout(()=>resolve(null),1200)})
 Promise.all([Promise.all(assets),Promise.race([optional,optionalLimit])]).then(([,decoded])=>{if(alive){clearTimeout(limit);DecodedRig(decoded);BoardReady(true);Loading(false);P(0);F(0);R(1)}}).catch(()=>{if(alive){clearTimeout(limit);DecodedRig(null);BoardReady(false);Loading(false);finishRide()}})
 return()=>{alive=false;clearTimeout(limit);clearTimeout(optionalTimer)}
 },[loading,motion,hidden,paused,space,legacy,rigSrc,finishRide])
 useEffect(()=>{latest.current=profile})
 useEffect(()=>{function check(){H(document.hidden)}check();document.addEventListener("visibilitychange",check);return()=>document.removeEventListener("visibilitychange",check)},[])
 // Keep actual V38 optional art and approved retries in one resource list.
 // Optional assets only replace their original fallback after decode succeeds.
 const wearNow=ride||loading?RIDING_OUTFIT:suit
 const coreArt=streetArtUrls({suit,wear:wearNow,space,legacy,memoryOutfit:MEMORY_OUTFIT,memoryArt:MEMORY_ART})
 const extraArt:string[]=[...Object.values(HELMET_WALK_PAIR)]
 for(const outfit of new Set([suit,wearNow])){
  const pass=regularPassingUrl(outfit),emote=outfitEmoteUrl(outfit)
  if(pass)extraArt.push(pass)
  if(emote)extraArt.push(emote)
  const crouch=!legacy&&companion?independentCrouchUrl(outfit):null
  if(crouch)extraArt.push(crouch)
  if(outfit===MEMORY_OUTFIT){extraArt.push(MEMORY_WALK);if(legacy)extraArt.push(...Object.values(MEMORY_PET_PAIR))}
 }
 const artUrls=[...new Set([...coreArt,...extraArt])]
 const artKey=artUrls.join("|")
 const coordinator=useRef<ArtRetryCoordinator|null>(null)
 const getCoordinator=()=>{
  if(!coordinator.current)coordinator.current=createArtRetryCoordinator({
   decode:url=>{const img=new Image();img.src=url;return img.decode()},
   schedule:(fn,ms)=>{window.setTimeout(fn,ms)},
   onCommit:(url,attempt)=>Committed(c=>({...c,[url]:attempt})),
   onReady:url=>{Ready(r=>({...r,[url]:true}));Exhausted(x=>x.filter(u=>u!==url))},
   onExhausted:url=>Exhausted(x=>x.includes(url)?x:[...x,url]),
  })
  return coordinator.current
 }
 useEffect(()=>{getCoordinator().ensure(artKey.split("|"))},[artKey])
 useEffect(()=>()=>{coordinator.current?.dispose();coordinator.current=null},[])
 useEffect(()=>{
  const retry=()=>{if(!document.hidden)getCoordinator().resetFailed(artKey.split("|"))}
  window.addEventListener("online",retry)
  document.addEventListener("visibilitychange",retry)
  return()=>{window.removeEventListener("online",retry);document.removeEventListener("visibilitychange",retry)}
 },[artKey])
 useEffect(()=>{
  if((!ride&&!loading)||paused||hidden)return
  const id=window.setTimeout(()=>{if(!document.hidden){R(0);Loading(false);BoardReady(false);DecodedRig(null);clock.current.key=""}},7000)
  return()=>clearTimeout(id)
 },[ride,loading,paused,hidden])
 useEffect(()=>{
   if(ride||loading)return
   let n=0
   try{n=Number(sessionStorage.getItem("mou-bay")||0)%4}catch{}
   const frame=requestAnimationFrame(()=>S((n+place)%4));return()=>cancelAnimationFrame(frame)
 },[place,ride,loading])
 const freeze=hidden||paused||loading||roam&&!ride
 const walking=pose===3||pose===4||ride===1
 const row=walking?pose===4&&ride!==1?2:1:pose===1?7:pose===6?4:pose===2?6:0
 const winContext=useRef({motion,ride,loading})
 useEffect(()=>{winContext.current={motion,ride,loading}},[motion,ride,loading])
 useEffect(()=>{const {motion,ride,loading}=winContext.current;if(win&&motion&&!ride&&!loading){const frame=requestAnimationFrame(()=>P(6));return()=>cancelAnimationFrame(frame)}},[win])
 useEffect(()=>{
  if(!motion){clock.current.key="";if((ride||loading)&&(hidden||paused))return;const timer=window.setTimeout(()=>{if(ride||loading){R(0);Loading(false);BoardReady(false);DecodedRig(null);finishRide()}P(0)},0);return()=>clearTimeout(timer)}
  if(freeze)return
  const key=pose+"-"+ride
  if(clock.current.key!==key)clock.current={key,remaining:ride?[0,1050,1560,1360][ride]:poses[pose]}
  const start=performance.now()
  const id=setTimeout(()=>{
   clock.current.key=""
   if(ride===3){finishRide(space%2?"left":"right");return}
   if(ride){R(ride+1);return}
   P(next[pose])
  },clock.current.remaining)
  return()=>{clearTimeout(id);if(clock.current.key===key)clock.current.remaining=Math.max(0,clock.current.remaining-(performance.now()-start))}
 },[motion,pose,ride,loading,freeze,space,hidden,paused,finishRide])
 useEffect(()=>{
  const frame=requestAnimationFrame(()=>F(0));if(!motion||freeze||ride>=2)return()=>cancelAnimationFrame(frame)
  const id=setInterval(()=>F(f=>(f+1)%840),walking?130:170)
  return()=>{cancelAnimationFrame(frame);clearInterval(id)}
 },[motion,walking,pose,ride,freeze])
 function depart(){
   if(ride||loading||paused||hidden)return
   try{sessionStorage.setItem("mou-bay",String((Number(sessionStorage.getItem("mou-bay")||0)+1)%4))}catch{}
   if(!motion)return profile(true)
   navigationSent.current=false
   P(0);F(0);N(-1);Roam(false);DecodedRig(null);BoardReady(false);clock.current.key="";Loading(true)
 }
 const frame=tick%[6,8,8,4,5,8,6,6][row]
 const k=walking?tick%8:pose===0&&rain?11:pose===0&&tick===12?8:pose===0&&tick>23?9:-1
 const wear=ride||loading?RIDING_OUTFIT:suit
 const memoryPose=pose===5&&!ride&&!loading?"crouch":walking?"stride":"closet"
 const passingReady=wear===RIDING_OUTFIT?helmetPairReady:!!ready[regularPassingUrl(wear)??""]
 const regularPose=regularOutfitPose(walking,legacy&&pose===5&&!ride&&!loading,tick,passingReady?wear:-1)
 const independentPet=canIndependentCrouch({outfit:wear,companion,pose,ride,loading,roam,motion,ready:!!ready[independentCrouchUrl(wear)??""]})
 // The guarded independent crouch only renders once its asset decodes.
 // Preserve old Motuan composites, ninth outfit and clean standing fallback.
 const regular=wear!==MEMORY_OUTFIT&&(wear!==7||regularPose==="crouch"||pose===5&&!legacy)
 const emoteReady=!!ready[outfitEmoteUrl(wear)??""]
 const emote=emoteReady&&!ride&&!loading&&!walking?outfitEmoteStyle(wear,idleEmote(pose,tick,rain,motion&&!freeze)):null
 const compositePet=legacy&&pose===5&&!ride&&!loading&&!roam&&(suit!==MEMORY_OUTFIT||memoryPetReady)
 const petFrame=suit===MEMORY_OUTFIT?{...memoryPetStyle(tick,motion&&!freeze),"--ground-gap":"6.09%"}:suit===7?{backgroundPosition:strokes[tick%strokes.length]%2*100+"% "+Math.floor(strokes[tick%strokes.length]/2)*100+"%"}:((emoteReady&&motion&&!freeze&&Math.floor(tick/3)%2?outfitEmoteStyle(suit,"stroke"):null)??{...dress(suit,"crouch"),"--ground-gap":regularFootGap(suit,"crouch")})
 const heroBase:CSSProperties=independentPet?independentCrouchStyle(wear) as CSSProperties:emote?emote as CSSProperties:wear===MEMORY_OUTFIT?(walking&&ready[MEMORY_WALK]?memoryWalkFrame(tick):dress(wear,memoryPose)):regular?{...((wear===RIDING_OUTFIT?helmetWalkingStyle(regularPose,helmetPairReady):null)??(regularPose==="pass"?regularPassingStyle(wear):dress(wear,regularPose))),"--ground-gap":regularFootGap(wear,regularPose,helmetPairReady)} as CSSProperties:k<0?{backgroundPosition:(pose===6?0:pose*50)+"% 0%"}:{backgroundImage:"url("+artUrl("action")+")",backgroundSize:"400% 300%",backgroundPosition:k%4*100/3+"% "+Math.floor(k/4)*50+"%"}
 const heroUrl=styleArtUrl(heroBase)
 const petUrl=(petFrame as CSSProperties).backgroundImage?styleArtUrl(petFrame as CSSProperties):artUrl("pet")
 const withRetry=(base:CSSProperties,url:string):CSSProperties=>({...base,backgroundImage:"url("+retryUrl(url,committed[url]??0)+")"})
 const hero=withRetry(heroBase,heroUrl)
 const parkedUrl=artUrl(space%2?"left":"park"),boardUrl=artUrl(space%2?"board-l":"board")
 const requiredArt=[parkedUrl,compositePet?petUrl:heroUrl,...(legacy?[MOTUAN_ART,...(nap>=0?[CATS_ART]:[])]:[]),...(ride>=2?[legacy?boardUrl:artUrl("rider")]:[])]
 const left=space===1||space===3
 const cssArtVars=legacy?{"--motuan-art":"url("+retryUrl(MOTUAN_ART,committed[MOTUAN_ART]??0)+")","--cats-art":"url("+retryUrl(CATS_ART,committed[CATS_ART]??0)+")"} as CSSProperties:undefined
 return <div style={cssArtVars} className={"streetStage light"+visualPhase+" "+(visualPhase>=4?"afterDark ":"")+(roam?"roaming ":"")+"bay"+space+" trip"+ride+(left?" reverseBay":"")+(freeze||!motion?" frozen":"")+(legacy?"":" alternateCompanion")+(rigReady&&ride>=2?" fullRideRig":"")+(boardReady?" boardReady":"")}>
 <button type="button" className="scooter" aria-busy={loading} disabled={!!ride||loading} aria-label={companion?(ja?name+"とガレージへ":"和"+name+"骑车去车库"):(ja?"ガレージへ":"骑车去车库")} onClick={depart}>
 <span style={withRetry({},parkedUrl)}/>{legacy&&<b style={withRetry({},boardUrl)}/>}{!legacy&&ride>=2&&(rigReady&&rideRig?<i className="alternateRideRig" data-side={rideRig.side}>
   {/* eslint-disable-next-line @next/next/no-img-element -- local reviewed transparent rider asset */}
   <img className={rideRig.flip?"rideRigBike rideRigFlip":"rideRigBike"} src={rideRig.src} alt="" draggable={false}/>
   {companion&&<i className={`rigPassenger ${rideRig.passengerPose} ${companionMotion(companion,ride===2?"mount":"ride")}`}><CompanionAvatar id={companion} state="idle" motion={motion&&!freeze} ja={ja} label={name} scene="outside" action="ride"/></i>}
  </i>:<><i className="alternateRider" style={withRetry({},artUrl("rider"))}/>{companion&&<i className={`alternatePassenger ${companionMotion(companion,ride===2?"mount":"ride")}`}><CompanionAvatar id={companion} state="idle" motion={motion&&!freeze} ja={ja} label={name} scene="outside" action="ride"/></i>}</>)}<u className="standArm"/>{left&&<u className="kickArm"/>}
 </button>
 <div className={"actors pose"+(ride||loading?0:pose)+(independentPet?" independentPet":"")} style={independentPet?{"--pet-hand-x":independentContactX(wear)} as CSSProperties:undefined}>
 {compositePet?<button type="button" className={suit===7?"stroke":"stroke pat groundedOutfit"} aria-label={ja?"墨団をなでる":"摸摸墨团"} style={withRetry(petFrame as CSSProperties,petUrl)} onClick={()=>P(6)}/>:<>
 <button type="button" disabled={!!ride||loading||!motion} className="walker" aria-label={ja?"動きを変える":"切换角色动作"} onClick={()=>P((pose+1)%6)}><span className={"heroSprite"+(k>=0||wear!==7||regular?" extraPose":"")+(regular||independentPet?" groundedOutfit":"")+(emote?" outfitEmote":"")+(wear===MEMORY_OUTFIT?" memoryPose memory-"+memoryPose+(walking?" memory-walk":""):"")} style={hero}/></button>
 {companion&&<button type="button" disabled={!!ride||loading} data-companion={companion} className={legacy?"motuan":`companionStreet ${companionMotion(companion,walking?"walk":"idle")} ${pose===5?"petResponse":""}`} aria-label={name} onClick={()=>{effect("cat",ambient);if(!motion)return;F(0);P(5);N(-1)}}>{legacy?(<DigitalMotuan enabled={motion&&!ride&&!freeze}>{nap>=0&&!ride?(nap===0?<MotuanSleep motion={motion&&!paused&&!hidden} ja={ja}/>:<Kitty index={nap}/>):<span style={{backgroundPosition:frame*100/7+"% "+row*10+"%"}}/>}</DigitalMotuan>):<CompanionAvatar id={companion} state="idle" motion={motion&&!freeze} ja={ja} label={name} scene="outside" action={pose===5?"interact":walking?"walk":companion==="ruanruan"?"walk":"idle"}/>}</button>}</>}
 </div>{exhausted.some(u=>requiredArt.includes(u))&&<button type="button" className="artRetry" onClick={()=>getCoordinator().resetFailed(artUrls)}>{ja?"素材の読み込みに失敗 · タップで再試行":"素材加载失败 · 点按重试"}</button>}</div>
}
export function Workshop({arrival,open,ja,parts,suit=7,motor=0,companion="motuan"}:{companion?:CompanionId|null;arrival?:"left"|"right",suit?:number,motor?:number,parts?:(index?:number)=>void,open:()=>void,ja:boolean}){
 const [left,L]=useState(arrival==="left"),[ignition,I]=useState(false)
 // Same coordinator mechanism as the street: workshop backdrop for every
 // companion, Motuan atlas only for the legacy companion. The CSS vars
 // feed .shopScene and .shopScene>em; without a commit they resolve to
 // the exact fallback URLs in globals.css.
 const artCommitted=useArtRetry(companion==="motuan"?[WORKSHOP_ART,MOTUAN_ART]:[WORKSHOP_ART])
 const cssArtVars={"--workshop-art":"url("+retryUrl(WORKSHOP_ART,artCommitted[WORKSHOP_ART]??0)+")",...(companion==="motuan"?{"--motuan-art":"url("+retryUrl(MOTUAN_ART,artCommitted[MOTUAN_ART]??0)+")"}:{})} as CSSProperties
 const [parking,Park]=useState(!!arrival&&companion==="motuan")
 useEffect(()=>{if(!parking)return;const t=setTimeout(()=>Park(false),1250);return()=>clearTimeout(t)},[parking])
 return <><div style={cssArtVars} className={parking?"workStage arriving":"workStage"}><button type="button" className={"shopScene"+(ignition?" ignition":"")+(left?" port":"")} onClick={open} aria-label={ja?"車両情報":"查看车辆状态"}><b>V161S</b>{parking&&<strong className="dismount" onAnimationEnd={()=>Park(false)}/>}<i style={suit!==7?dress(suit):undefined}/><span/>{companion==="motuan"?<em/>:companion&&<em className="garageCompanion"><CompanionAvatar id={companion} motion={false} ja={ja}/></em>}{left&&<u className="kickArm"/>}</button>{parts&&[2,3,4].map((v,i)=><button type="button" className="bolt" style={{left:(left?[74,51,42]:[50,85,43])[i]+"%",top:[68,71,80][i]+"%"}} key={v} onClick={()=>parts(v)} aria-label={(ja?["ベルト","ブレーキ","タイヤ"]:["皮带","刹车","轮胎"])[i]}>{["Ⅰ","Ⅱ","Ⅲ"][i]}</button>)}</div>
 {parts&&<div className="chips"><button type="button" aria-pressed={ignition} onClick={()=>{Park(false);effect(ignition?"stop":"engine",motor);I(!ignition)}}>{ignition?ja?"停止":"熄火":ja?"始動":"点火"}</button><button type="button" onClick={()=>parts()}>{ja?"部品点検":"部件检查"}</button><small>{ja?"Ⅰベルト Ⅱブレーキ Ⅲタイヤ":"Ⅰ皮带 Ⅱ刹车 Ⅲ轮胎"}　{ignition?"● ON · 0 km/h":"OFF"}</small></div>}
 <button type="button" className="line" aria-pressed={left} onClick={()=>{Park(false);L(!left)}}>{ja?"車体の向き":"车辆视角"}<em>{left?(ja?"左側":"左侧"):(ja?"右側":"右侧")}　⇄</em></button></>
}
