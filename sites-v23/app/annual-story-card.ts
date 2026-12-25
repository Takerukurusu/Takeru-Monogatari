// A separate detail card, matching the existing 4:5 aggregate postcard.
import {paginateLines} from "./annual-story-logic"
const font='36px "Noto Sans CJK SC","Hiragino Sans","PingFang SC",sans-serif'
export const CARD_WIDTH=1080,CARD_HEIGHT=1350
export function annualStoryPages(c:CanvasRenderingContext2D,lines:string[]){
 c.font=font
 return paginateLines(lines,s=>c.measureText(s).width,880,19)
}
export function paintStoryPage(c:CanvasRenderingContext2D,lines:string[],year:number,index:number,count:number,ja:boolean){
 const gold="#e6bd62",paper="#f5d78a",ink="#07152e"
 c.fillStyle=ink;c.fillRect(0,0,CARD_WIDTH,CARD_HEIGHT)
 const g=c.createLinearGradient(0,0,1080,1350);g.addColorStop(0,"#102342");g.addColorStop(1,ink)
 c.fillStyle=g;c.fillRect(40,40,1000,1270)
 c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(28,28,1024,1294);c.lineWidth=1;c.strokeRect(41,41,998,1268)
 const type=(s:string,x:number,y:number,f:string,color:string,align:CanvasTextAlign="left")=>{c.font=f;c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)}
 type("T A K E R U  /  Y E A R B O O K",540,106,"24px sans-serif",gold,"center")
 type(ja?year+" 年間人生物語":year+" 年度人生物语",540,202,"bold 60px serif",paper,"center")
 c.fillStyle="#806337";c.fillRect(96,242,888,2)
 lines.forEach((line,i)=>type(line,100,300+i*47,font,"#f0e8d7"))
 c.fillStyle="#806337";c.fillRect(96,1219,888,2)
 type("猛物語",100,1276,"bold 28px serif",gold)
 type(String(index+1).padStart(2,"0")+" / "+String(count).padStart(2,"0"),980,1276,"28px sans-serif",paper,"right")
}
