// 拾音 · previously approved 6.6 one-milestone poster integration.
// Input must be exactly one explicitly selected milestone; no story, notes, IDs, amounts or location fields.
import type {YearMilestone} from "./annual-story-logic"
import {CARD_WIDTH,CARD_HEIGHT} from "./annual-story-card"
const fontFamily='"Noto Serif CJK SC","Hiragino Mincho ProN","Songti SC",serif'
const sans='"Noto Sans CJK SC","Hiragino Sans","PingFang SC",sans-serif'
const palette={navy:"#07152e",panel:"#102342",gold:"#e6bd62",light:"#f5d78a",border:"#806337",paper:"#f0e8d7"}
export const MILESTONE_COVER="/assets/narita-hub-panorama-v2.webp"
function wrap(c:CanvasRenderingContext2D,value:string,width:number){
 const lines:string[]=[]
 for(const part of value.split(/\r?\n/)){
  let line=""
  for(const ch of part){if(line&&c.measureText(line+ch).width>width){lines.push(line);line=ch}else line+=ch}
  lines.push(line)
 }
 return lines
}
export function milestoneTitleLayout(c:CanvasRenderingContext2D,title:string){
 // Never silently truncate an explicitly selected record. If it won't fit, retain original multi-page export.
 if(!title.trim())return null
 for(const size of [62,56,50,44,40,36,32]){
  c.font="bold "+size+"px "+fontFamily
  const lines=wrap(c,title,900),spacing=Math.ceil(size*1.24)
  if(lines.length>0&&lines.length*spacing<=360&&lines.every(l=>c.measureText(l).width<=900))return {lines,size,spacing}
 }
 return null
}
export function paintAnnualMilestone(c:CanvasRenderingContext2D,row:Pick<YearMilestone,"day"|"title">,hero:HTMLImageElement,ja:boolean){
 const layout=milestoneTitleLayout(c,row.title)
 if(!layout||!hero.naturalWidth||!hero.naturalHeight)return false
 const {navy,panel,gold,light,border,paper}=palette
 const txt=(v:string,x:number,y:number,size:number,color:string,weight="normal",align:CanvasTextAlign="left",family=sans)=>{c.font=weight+" "+size+"px "+family;c.fillStyle=color;c.textAlign=align;c.fillText(v,x,y)}
 const rule=(y:number)=>{c.fillStyle=border;c.fillRect(84,y,912,2)}
 const bg=c.createLinearGradient(0,0,CARD_WIDTH,CARD_HEIGHT);bg.addColorStop(0,panel);bg.addColorStop(1,navy)
 c.fillStyle=bg;c.fillRect(0,0,CARD_WIDTH,CARD_HEIGHT);c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(28,28,1024,1294);c.strokeStyle=border;c.lineWidth=1;c.strokeRect(40,40,1000,1270)
 for(const [x,y,dx,dy] of [[52,52,1,1],[1028,52,-1,1],[52,1298,1,-1],[1028,1298,-1,-1]]){c.fillStyle=gold;c.fillRect(x,y,50*dx,4*dy);c.fillRect(x,y,4*dx,50*dy)}
 txt("TAKERU  MONOGATARI",540,104,25,gold,"bold","center")
 txt(ja?"猛物語 ｜ 人生の記録":"猛物語 ｜ 人生的现实记录",540,150,30,light,"bold","center",fontFamily);rule(177)
 const x=84,y=205,w=912,h=438,sw=hero.naturalWidth,sh=hero.naturalHeight,scale=Math.max(w/sw,h/sh),cw=w/scale,ch=h/scale,sx=(sw-cw)/2,sy=Math.max(0,Math.min(sh-ch,sh*.39))
 c.drawImage(hero,sx,sy,cw,ch,x,y,w,h)
 const fade=c.createLinearGradient(0,y,0,y+h);fade.addColorStop(0,"#07152e00");fade.addColorStop(.6,"#07152e00");fade.addColorStop(1,"#07152ed0");c.fillStyle=fade;c.fillRect(x,y,w,h);c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(x,y,w,h)
 // Identified as illustration, not a claim about the event's physical location or a photo.
 txt(ja?"ゲームのカバーイラスト":"游戏封面插画",108,617,23,light,"bold")
 txt(ja?"人生の節目":"人生里程碑",84,703,30,gold,"bold");txt(row.day,996,703,28,paper,"normal","right");rule(730)
 layout.lines.forEach((line,i)=>txt(line,84,805+i*layout.spacing,layout.size,light,"bold","left",fontFamily))
 rule(1208);txt("TAKERU / LIFE RECORD",84,1261,25,gold,"bold");txt(ja?"実際の記録｜自分の物語":"真实记录 · 自己的物语",996,1261,25,light,"normal","right")
 return true
}
export async function loadMilestoneCover(timeout=4000){
 // One fixed approved same-origin game illustration — no personal photo/media API or external fetch.
 const img=new Image();img.src=MILESTONE_COVER
 let handle:ReturnType<typeof setTimeout>|undefined
 try{await Promise.race([img.decode(),new Promise<never>((_,reject)=>{handle=setTimeout(()=>reject(Error("cover-timeout")),timeout)})]);return img}
 finally{if(handle!==undefined)clearTimeout(handle)}
}
