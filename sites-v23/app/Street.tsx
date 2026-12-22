import {artUrl,dress,effect,Kitty,RIDING_OUTFIT} from "./World"
import {useEffect,useRef,useState} from "react"
type Props={ambient?:number,motor?:number,suit?:number,motion:boolean,ja:boolean,profile:(ridden?:boolean,side?:"left"|"right")=>void,rain?:boolean,win?:boolean,place?:number,paused?:boolean}
const poses=[6200,3000,3200,1350,1350,2100,1300]
const next=[1,2,3,4,5,0,0]
const strokes=[0,1,2,3,2,1,0,1,2,3,2,1]
function readBay(){try{return Number(sessionStorage.getItem("mou-bay")||0)%4}catch{return 0}}
export function Sprites({suit=7,motor=0,ambient=0,motion,ja,profile,rain=false,win=false,place=0,paused=false}:Props){
 const [pose,P]=useState(0),[tickState,F]=useState({key:"",value:0}),[ride,R]=useState(0),[hidden,H]=useState(false)
 const [loading,Loading]=useState(false)
 const [space,S]=useState(()=>(readBay()+place)%4)
 useEffect(()=>{
 if(!motion||paused||hidden)return
 const preload=window.setTimeout(()=>{for(const file of ["rider",space%2?"board-l":"board",suit===7?"pet":"crouch",suit===7?"action":"stride"]){const img=new Image();img.src=artUrl(file);void img.decode().catch(()=>{})}},750)
 return()=>clearTimeout(preload)
 },[motion,paused,hidden,suit,space])
 const [napState,N]=useState({key:"",value:-1}),[roamState,Roam]=useState({key:"",value:false})
 const napKey=[motion,ride,place,loading,paused,hidden].join("/"),napGuard=!motion||!!ride||loading||paused||hidden
 const nap=napState.key===napKey?napState.value:napGuard?-1:place===5?1:-1
 const roam=roamState.key===napKey?roamState.value:false
 useEffect(()=>{
 if(napGuard)return
 let t=0,u=0
 function schedule(){clearTimeout(t);clearTimeout(u)
 t=window.setTimeout(()=>{Roam({key:napKey,value:true});N({key:napKey,value:5});u=window.setTimeout(()=>N({key:napKey,value:0}),2500)},place===5?12000:35000)}
 function reset(){N({key:napKey,value:-1});Roam({key:napKey,value:false});schedule()}
 schedule();if(place===5){u=window.setTimeout(()=>N({key:napKey,value:-1}),1600)}
 window.addEventListener("pointerdown",reset)
 return()=>{clearTimeout(t);clearTimeout(u);window.removeEventListener("pointerdown",reset)}
 },[motion,ride,place,loading,paused,hidden,napKey,napGuard])
 const motorRef=useRef(motor)
 useEffect(()=>{motorRef.current=motor})
 useEffect(()=>{if(hidden||paused)return;if(ride===2)effect("engine",motorRef.current);if(ride===3){const id=setTimeout(()=>effect("stop",motorRef.current),1100);return()=>clearTimeout(id)}},[ride,hidden,paused])
 const latest=useRef(profile),clock=useRef({key:"",remaining:0})

 useEffect(()=>{if(!loading||!motion||hidden||paused)return
 let alive=true
 const assets=["rider",space%2?"board-l":"board","workshop"].map(file=>{const img=new Image();img.src=artUrl(file);return img.decode()})
 const limit=setTimeout(()=>{if(alive){alive=false;Loading(false);latest.current(true)}},4000)
 Promise.all(assets).then(()=>{if(alive){clearTimeout(limit);Loading(false);P(0);F({key:"",value:0});R(1)}}).catch(()=>{if(alive){clearTimeout(limit);Loading(false);latest.current(true)}})
 return()=>{alive=false;clearTimeout(limit)}
 },[loading,motion,hidden,paused,space])
 useEffect(()=>{latest.current=profile})
 const wasActive=useRef(false)
 useEffect(()=>{if(!motion&&wasActive.current)latest.current(true);wasActive.current=!!(ride||loading)})
 useEffect(()=>{function check(){H(document.hidden)}check();document.addEventListener("visibilitychange",check);return()=>document.removeEventListener("visibilitychange",check)},[])
 const [spaceKey,setSpaceKey]=useState(place+"/"+ride+"/"+loading)
 if(spaceKey!==place+"/"+ride+"/"+loading){setSpaceKey(place+"/"+ride+"/"+loading);if(!ride&&!loading)S((readBay()+place)%4)}
 const freeze=hidden||paused||loading||roam&&!ride
 const walking=pose===3||pose===4||ride===1
 const row=walking?pose===4&&ride!==1?2:1:pose===1?7:pose===6?4:pose===2?6:0
 const [prevWin,setPrevWin]=useState(false),[prevMotion,setPrevMotion]=useState(motion)
 if(prevWin!==win){setPrevWin(win);if(win&&motion&&!ride&&!loading)P(6)}
 if(prevMotion!==motion){setPrevMotion(motion);if(!motion){R(0);Loading(false);P(0)}}
 const tickKey=[motion,walking,pose,ride,freeze].join("/"),tick=tickState.key===tickKey?tickState.value:0
 useEffect(()=>{
  if(!motion){clock.current.key="";return}
  if(freeze)return
  const key=pose+"-"+ride
  if(clock.current.key!==key)clock.current={key,remaining:ride?[0,1050,1560,1360][ride]:poses[pose]}
  const start=performance.now()
  const id=setTimeout(()=>{
   clock.current.key=""
   if(ride===3){latest.current(true,space%2?"left":"right");return}
   if(ride){R(ride+1);return}
   P(next[pose])
  },clock.current.remaining)
  return()=>{clearTimeout(id);if(clock.current.key===key)clock.current.remaining=Math.max(0,clock.current.remaining-(performance.now()-start))}
 },[motion,pose,ride,loading,freeze,space])
 useEffect(()=>{
  if(!motion||freeze||ride>=2)return
  const id=setInterval(()=>F(s=>({key:tickKey,value:((s.key===tickKey?s.value:0)+1)%840})),ride===2?260:walking?130:170)
  return()=>clearInterval(id)
 },[motion,walking,pose,ride,freeze,tickKey])
 function depart(){
   if(ride||loading||paused||hidden)return
   try{sessionStorage.setItem("mou-bay",String((Number(sessionStorage.getItem("mou-bay")||0)+1)%4))}catch{}
   if(!motion)return profile(true)
   P(0);F({key:"",value:0});N({key:napKey,value:-1});Roam({key:napKey,value:false});clock.current.key="";Loading(true)
 }
 const frame=tick%[6,8,8,4,5,8,6,6][row]
 const k=walking?tick%8:pose===0&&rain?11:pose===0&&tick===12?8:pose===0&&tick>23?9:-1
 const wear=ride||loading?RIDING_OUTFIT:suit
 const hero=wear!==7?dress(wear,(ride===1 ? tick%3!==0 : walking&&tick%4<2)?"stride":"closet"):k<0?{backgroundPosition:(pose===6?0:pose*50)+"% 0%"}:{backgroundImage:"url(/action.webp?v=20)",backgroundSize:"400% 300%",backgroundPosition:k%4*100/3+"% "+Math.floor(k/4)*50+"%"}
 const stroke=strokes[tick%strokes.length]
 const left=space===1||space===3
 return <div className={"streetStage light"+place+" "+(place>=4?"afterDark ":"")+(roam?"roaming ":"")+"bay"+space+" trip"+ride+(left?" reverseBay":"")+(freeze?" frozen":"")}>
 <button className="scooter" aria-busy={loading} disabled={!!ride||loading} aria-label={ja?"墨団とガレージへ":"和墨团骑车去车库"} onClick={depart}>
 <span/><b/><u className="standArm"/>{left&&<u className="kickArm"/>}
 </button>
 <div className={"actors pose"+(ride||loading?0:pose)}>
 {pose===5&&!ride&&!loading&&!roam?<button className={suit===7?"stroke":"stroke pat"} aria-label={ja?"墨団をなでる":"摸摸墨团"} style={suit!==7?dress(suit,"crouch"):{backgroundPosition:stroke%2*100+"% "+Math.floor(stroke/2)*100+"%"}} onClick={()=>P(6)}/>:<>
 <button disabled={!!ride||loading||!motion} className="walker" aria-label={ja?"動きを変える":"切换角色动作"} onClick={()=>P((pose+1)%6)}><span className={"heroSprite"+(k>=0||wear!==7?" extraPose":"")} style={hero}/></button>
 <button disabled={!!ride||loading} className="motuan" aria-label={ja?"墨団":"墨团"} onClick={()=>{effect("cat",ambient);if(!motion)return;F({key:"",value:0});P(5);N({key:napKey,value:-1})}}>{nap>=0&&!ride?<Kitty index={nap}/>:<span style={{backgroundPosition:frame*100/7+"% "+row*10+"%"}}/>}</button></>}
 </div></div>
}
export function Workshop({arrival,open,ja,parts,suit=7,motor=0}:{arrival?:"left"|"right",suit?:number,motor?:number,parts?:(index?:number)=>void,open:()=>void,ja:boolean}){
 const [left,L]=useState(arrival==="left"),[ignition,I]=useState(false)
 const [parking,Park]=useState(!!arrival)
 useEffect(()=>{if(!parking)return;const t=setTimeout(()=>Park(false),1250);return()=>clearTimeout(t)},[parking])
 return <><div className={parking?"workStage arriving":"workStage"}><button className={"shopScene"+(ignition?" ignition":"")+(left?" port":"")} onClick={open} aria-label={ja?"車両情報":"查看车辆状态"}><b>V161S</b>{parking&&<strong className="dismount" onAnimationEnd={()=>Park(false)}/>}<i style={suit!==7?dress(suit):undefined}/><span/><em/>{left&&<u className="kickArm"/>}</button>{parts&&[2,3,4].map((v,i)=><button className="bolt" style={{left:(left?[74,51,42]:[50,85,43])[i]+"%",top:[68,71,80][i]+"%"}} key={v} onClick={()=>parts(v)} aria-label={(ja?["ベルト","ブレーキ","タイヤ"]:["皮带","刹车","轮胎"])[i]}>{["Ⅰ","Ⅱ","Ⅲ"][i]}</button>)}</div>
 {parts&&<div className="chips"><button onClick={()=>{Park(false);effect(ignition?"stop":"engine",motor);I(!ignition)}}>{ignition?ja?"停止":"熄火":ja?"始動":"点火"}</button><button onClick={()=>parts()}>{ja?"部品点検":"部件检查"}</button><small>{ja?"Ⅰベルト Ⅱブレーキ Ⅲタイヤ":"Ⅰ皮带 Ⅱ刹车 Ⅲ轮胎"}　{ignition?"● ON · 0 km/h":"OFF"}</small></div>}
 <button className="line" onClick={()=>{Park(false);L(!left)}}>{ja?"車体の向き":"车辆视角"}<em>{left?(ja?"左側":"左侧"):(ja?"右側":"右侧")}　⇄</em></button></>
}
