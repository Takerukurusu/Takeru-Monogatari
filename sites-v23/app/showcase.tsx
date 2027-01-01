"use client"
import SiteImage from "next/image"
import {Sprites,Workshop} from "./Street"
import {Emblem} from "./Emblem"
import {useSyncExternalStore,useState} from "react"
import {Camera,Lock,MonitorPlay,ChevronLeft,Check,Sun,Medal,BookMarked,Bike} from "lucide-react"
import {Scene} from "./widgets"
import {hash} from "./data"
const tag="mou-private-demo"
function subscribeGate(sync:()=>void){
 const events=["storage","pageshow","mou-demo"]
 for(const event of events)window.addEventListener(event,sync)
 return()=>{for(const event of events)window.removeEventListener(event,sync)}
}
function demoMode(){try{return localStorage.getItem(tag)||"play"}catch{return "play"}}
function demoLanguage(){return document.documentElement.lang==="ja"}
export function Gate({children}:{children:React.ReactNode}){
 const mode=useSyncExternalStore(subscribeGate,demoMode,()=>"")
 const jp=useSyncExternalStore(subscribeGate,demoLanguage,()=>false)
 if(!mode)return <div className="splash"><SiteImage unoptimized width={226} height={75} loading="eager" style={{height:"auto"}} src="/takeru-title.webp"  alt="猛物語"/></div>
 return mode==="play"?children:<Tour pass={mode} jp={jp}/>
}
export function StartTour({ja}:{ja:boolean}){
 const [pin,P]=useState(""),[msg,H]=useState("")
 return <details className="panel"><summary><MonitorPlay/>{ja?"展示モード":"隐私展示模式"}</summary><p>{ja?"架空データ専用。終了には下の一時コードが必要です。":"只展示虚构数据，演示操作不会写入正式存档。请记住临时退出码，刷新页面仍需输入。仅保护本界面，勿交出已解锁的私人设备。"}</p>
 <input type="password" aria-label={ja?"一時コード 6〜8桁":"设置 6–8 位临时退出码"} autoComplete="new-password" inputMode="numeric" maxLength={8} placeholder={ja?"一時コード 6〜8桁":"设置 6–8 位临时退出码"} value={pin} onChange={e=>P(e.target.value)}/>
 <button type="button" className="gold" disabled={!/^\d{6,8}$/.test(pin)} onClick={async()=>{try{const salt=crypto.randomUUID();localStorage.setItem(tag,salt+":"+await hash(salt+pin));window.dispatchEvent(new Event("mou-demo"))}catch{H(ja?"開始できません":"此浏览器无法开启展示")}}}>{ja?"開始":"进入展示"}</button>{msg && <span role="status">{msg}</span>}</details>
}
export function PublicTour({retry}:{retry:()=>void}){return <Tour pass="" jp={false} retry={retry}/>}
function Tour({pass,jp,retry}:{pass:string,jp:boolean,retry?:()=>void}){
 const [page,V]=useState(0),[sun,S]=useState(4),[done,D]=useState<number[]>([]),[pin,P]=useState(""),[error,H]=useState(false)
 const l=(a:string,b:string)=>jp?b:a
 const menus=l("体验任务 角色 车库 回忆录","クエスト キャラ ガレージ 思い出").split(" ")
 const missions=l("拍摄一组夜景 挑选三张作品 完成摄影集封面","夜景を撮影 作品を3枚選ぶ 表紙を仕上げる").split(" ")
 return <div className="home handheld tour"><Scene hour={19} month={4} theme={sun} motion={true} weather={1}/><div className="top"><div className="brand titleBrand"><SiteImage unoptimized width={1200} height={400} loading="eager" style={{height:"auto"}} src="/takeru-title.webp" alt="猛物語"/><span>6.7</span></div><button type="button" onClick={()=>V(5)}><Lock/>{retry?"登录 / ログイン":"DEMO"}</button></div>
 <div className="scene"><div className="chapter">DEMO • 01</div><h1>{l("第一章 · 夜色收集者","第一章・夜景の記憶")}</h1><button type="button" onClick={()=>S(sun%5+1)}><Sun/>{l("切换时段","時間帯")}</button></div>
 <div className="controls castBase moving">{!page&&<Sprites motion={true} ja={jp} profile={()=>V(3)}/>}<section><div className="between"><b>PLAYER 01　 Lv. 8</b><em>{320+80*done.length} / 800 EXP</em></div><div className="track" aria-hidden="true"><i style={{width:(40+10*done.length)+"%"}}/></div><small>{l("展示模式 · 仅示例，退出即清空","展示用・保存されません")}</small>
 {page>0&&<button type="button" onClick={()=>{V(0);P("");H(false)}}><ChevronLeft/>{l("返回","戻る")}</button>}
 {page===1&&missions.map((v,i)=><button type="button" className="line" key={v} disabled={done.includes(i)} onClick={()=>D([...done,i])}>{done.includes(i)?<Check/>:<Camera/>}{v}<em>+80 EXP</em></button>)}
 {page===2&&<><h3><Medal/>{l("旅人 · 见习摄影师","旅人・見習い写真家")}</h3><p>{l("创作 A · 生活 B · 探索 S","創作 A・生活 B・探索 S")}</p></>}
 {page===3&&<><Workshop ja={jp} open={()=>V(0)}/><h3><Bike/> DEMO</h3><p>8,200 km　·　{l("下次换油","次回交換")} 9,000 km</p><div className="track" aria-hidden="true"><i style={{width:"47%"}}/></div></>}
 {page===4&&<p>{l("春日初行 · 第一次带上相机骑车去海边。","春の旅・カメラを持って海辺へ。")}</p>}
 {page===5&&(retry?<><p>公开展示 · 仅虚构数据 / 公開デモ</p><a href="/signin-with-chatgpt?return_to=%2F">登录 / ログイン</a><button type="button" className="gold" onClick={retry}>重新验证 / 再試行</button></>:<><input type="password" aria-label={l("输入临时退出码","一時コード")} inputMode="numeric" autoComplete="off" placeholder={l("输入临时退出码","一時コード")} value={pin} onChange={e=>P(e.target.value)}/><button type="button" onClick={async()=>{const [salt,v]=pass.split(":");if(await hash(salt+pin)!==v)return H(true);localStorage.removeItem(tag);window.dispatchEvent(new Event("mou-demo"))}}>{l("结束展示","終了")}</button>{error && <span role="alert">{l("退出码有误","コードが違います")}</span>}</>)}
 </section>{!page&&<><button type="button" className="quest" onClick={()=>V(1)}>{menus[0]}</button><div className="pad">{[Medal,Bike,BookMarked].map((I,i)=><button type="button" key={i} onClick={()=>V(i+2)}><Emblem i={[2,6,14][i]}/>{menus[i+1]}</button>)}</div></>}</div></div>
}
