"use client"
import SiteImage from "next/image"
import {useState} from "react"
import type {L} from "./language"
import {progressCard,cardFileName,type ProgressCard} from "./share-card-logic"

function paint(c:CanvasRenderingContext2D,s:ProgressCard,ja:boolean){
 const gold="#f9d58b",milk="#fff2ce",ink="#0a1934",ice="#9dc9d8"
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const type=(str:string,x:number,y:number,size:number,color=milk,max=945)=>{
  c.font='bold '+size+'px "Noto Serif CJK SC","Hiragino Mincho ProN",serif'
  c.fillStyle=color;c.textAlign="center";c.fillText(str,x,y,max)}
 const sky=c.createLinearGradient(0,0,0,740)
 sky.addColorStop(0,"#08162e");sky.addColorStop(.57,"#285780");sky.addColorStop(.86,"#ec957c");sky.addColorStop(1,"#ffd497")
 c.fillStyle=sky;c.fillRect(0,0,1080,740);box(0,740,1080,610,ink)
 for(let i=0;i<105;i++){const x=(i*479+53)%1070,y=(i*i*17+i*5+41)%460
  box(x,y,i%9===0?4:2,i%9===0?4:2,i%4?"#b5d9f1":"#f5d58f")}
 c.fillStyle="#ffebb3";c.beginPath();c.arc(800,441,94,0,Math.PI*2);c.fill()
 for(let x=0;x<1080;x+=8){const h=8*Math.floor((427+Math.abs(x-300)*.45+22*Math.sin(x*.019))/8)
  box(x,h,8,740-h,"#40547b");box(x,8*Math.round(74+Math.sin(x/79)*5+Math.cos(x/51)*4),8,740,"#1c3356")}
 box(0,662,1080,84,"#295276")
 type("猛 物 語",540,150,56,gold)
 type("Lv. "+s.lv,540,340,150)
 if(s.title)type(s.title,540,440,46)
 if(s.chapter)type(s.chapter,540,510,34,ice)
 type("T A K E R U    /    P R O G R E S S",540,830,24,ice)
 type(s.exp.toLocaleString("en-US")+" EXP",540,930,72)
 box(154,980,772,22,"#3e5772");box(154,980,Math.round(772*s.progress/s.need),22,gold)
 type(s.progress+" / "+s.need,540,1050,32,gold)
 type((ja?"クリア ":"完成 ")+s.done+(s.date?"　·　"+s.date.replaceAll("-","."):""),540,1140,36)
 type(s.title?(ja?"称号は本人が選んだ内容です":"称号为自选内容"):(ja?"財務項目は含まれていません":"不含财务字段"),540,1220,26,ice)
 for(const pad of [28,39]){c.strokeStyle=gold;c.lineWidth=pad===28?4:1;c.strokeRect(pad,pad,1080-pad*2,1350-pad*2)}
}

export function ShareCard({lv,exp,progress,need,title,chapter,date,done,ja,l}:
 {lv:number,exp:number,progress:number,need:number,title:string,chapter:string,date:string,done:number,ja:boolean,l:L}){
 const [failed,fail]=useState(false)
 const [includeTitle,setIncludeTitle]=useState(false)
 // Frozen snapshot: preview, download name and share title all
 // come from the card as generated, even if level/date/title
 // change afterwards. Regenerate to refresh.
 const [frozen,setFrozen]=useState<{url:string,card:ProgressCard}|null>(null)
 const card=progressCard({lv,exp,progress,need,title,chapter,date,done,includeTitle})
 function draw(){
  try{
   const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350
   const c=canvas.getContext("2d");if(!c)throw Error("canvas")
   paint(c,card,ja)
   const url=canvas.toDataURL("image/png")
   if(!url.startsWith("data:image/png"))throw Error("png")
   setFrozen({url,card});fail(false)
  }catch{fail(true)}
 }
 async function share(){
  if(!frozen)return
  try{
   const blob=await(await fetch(frozen.url)).blob()
   const file=new File([blob],cardFileName(frozen.card),{type:"image/png"})
   if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:"猛物語 Lv."+frozen.card.lv})
  }catch{/* user cancelled or unsupported: preview download remains */}
 }
 return <section className="vPost">
  <h3>{l("进度分享卡","進捗シェアカード")} · Lv. {card.lv}</h3>
  <small>{l("默认仅含等级、经验与完成数，不含财务字段；勾选称号后，称号可能含私人信息，请在预览中确认。本机生成。","既定ではレベル・経験値・クリア数のみで、財務項目は含まれません。称号を表示する場合、称号に個人情報が含まれることがあります。プレビューで確認してください。端末内で作成。")}</small>
  <label><input type="checkbox" checked={includeTitle} onChange={e=>setIncludeTitle(e.target.checked)}/>{l("在卡上显示我的称号（默认不显示）","カードに称号を表示（既定は非表示）")}</label>
  {frozen?<><SiteImage unoptimized width={1080} height={1350} loading="eager" style={{height:"auto"}} className="vPreview" src={frozen.url} alt={l("分享卡预览","シェアカードのプレビュー")}/>
   <a href={frozen.url} download={cardFileName(frozen.card)}>{l("保存图片","画像を保存")} · PNG</a>
   <button className="line" onClick={share}>{l("分享","シェア")}</button>
   <button type="button" className="line" onClick={draw}>{l("重新生成","再作成")}</button>
   <button className="line" onClick={()=>setFrozen(null)}>{l("关闭预览","プレビューを閉じる")}</button></>:
   <button type="button" className="add" onClick={draw}>{l("生成分享卡","カードを作成")}</button>}
  {failed&&<p role="alert">{l("无法生成图片，请稍后重试","画像の作成に失敗しました。再試行してください")}</p>}
 </section>
}

