// Draw only aggregates on a fresh canvas. No record strings, media, requests or metadata.
export type Summary={year:number, done:number, xp:number, days:number, monthly:number[]}
export function summary(year:number, dates:string[], gains:number[]):Summary {
 const valid=dates.filter(d=>d.startsWith(year+"-")&&/^\d{4}-\d\d-\d\d$/.test(d)&&
   Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d)
 const monthly=Array.from({length:12},(_,i)=>Number.isSafeInteger(gains[i])&&gains[i]>=0?gains[i]:0)
 return {year, done:valid.length, days:new Set(valid).size,xp:monthly.reduce((s,n)=>s+n,0),monthly}
}

export function paint(c:CanvasRenderingContext2D,s:Summary,ja:boolean){
 const gold="#f9d58b", milk="#fff2ce", ink="#0a1934", ice="#9dc9d8"
 function box(x:number,y:number,w:number,h:number,color:string){
   c.fillStyle=color;c.fillRect(x,y,w,h)
 }
 function type(str:string,x:number,y:number,size:number,color=milk,align:CanvasTextAlign="center",max=945){
   c.font='bold '+size+'px "Noto Serif CJK SC","Hiragino Mincho ProN",serif'
   c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y,max)
 }
 const sky=c.createLinearGradient(0,0,0,740)
 sky.addColorStop(0,"#08162e");sky.addColorStop(.57,"#285780");sky.addColorStop(.86,"#ec957c");sky.addColorStop(1,"#ffd497")
 c.fillStyle=sky;c.fillRect(0,0,1080,740)
 box(0,740,1080,610,ink)
 for(let i=0;i<105;i++){
   const x=(i*479+53)%1070,y=(i*i*17+i*5+41)%460
   const r=i%9===0?4:2
   box(x,y,r,r,i%4?"#b5d9f1":"#f5d58f")
   if(i%13===0){box(x-5,y,14,2,gold);box(x+1,y-5,2,14,gold)}
 }
 c.fillStyle="#ffebb3";c.beginPath();c.arc(800,441,94,0,Math.PI*2);c.fill()
 // Stepped mountain ridges and an original coastal lighthouse.
 for(let x=0;x<1080;x+=8){
   const h=8*Math.floor((427+Math.abs(x-300)*.45+22*Math.sin(x*.019))/8)
   box(x,h,8,740-h,"#40547b")
   if(h<534)box(x,h,8,Math.max(8,8*Math.round((542-h)/16+Math.sin(x*.043)*2)),"#d7d3db")
   const y=8*Math.round(74+Math.sin(x/79)*5+Math.cos(x/51)*4)
   box(x,y,8,740-y,"#1c3356")
 }
 box(0,662,1080,84,"#295276")
 for(let i=0;i<54;i++)box(i*191%1040,670+i*17%70,12+i%5*10,3,i%4?"#6189a5":gold)
 c.fillStyle="#ffe5a34a";c.beginPath();c.moveTo(760,519);c.lineTo(432,471);c.lineTo(432,558);c.closePath();c.fill()
 box(744,543,60,133,milk);box(752,522,44,22,gold);box(739,511,70,10,ink)
 for(let i=0;i<4;i++)box(746+i*6,503-i*8,56-i*12,8,ink)
 box(733,542,82,12,ink);box(744,579,60,21,"#ce644e");box(764,631,20,46,ink)
 for(let i=0;i<60;i++)box(560+i*9,Math.round(655+Math.min(60,Math.abs(i-25)*2.5)),10,94,ink)
 box(0,742,1080,94,ink)
 type("猛 物 語",540,130,52,gold)
 type(String(s.year),540,282,147)
 type(ja?"年 間 の 足 跡":"年 度 足 迹",540,362,40)
 type("T A K E R U    /    Y E A R    B O O K",540,816,24,ice)
 const labels=ja?["クリア","達成日数","獲得 EXP"]:["完成任务","完成天数","获得 EXP"]
 ;[s.done,s.days,s.xp].forEach((v,i)=>{
   const x=228+i*312
   type(String(v),x,923,69,milk,"center",266)
   type(labels[i],x,982,30,gold)
   if(i<2)box(x+156,860,2,124,"#3e5772")
 })
 box(104,1031,872,2,"#3e5772")
 type(ja?"月別経験値":"每月经验",110,1090,27,ice,"left")
 const peak=Math.max(1,...s.monthly)
 s.monthly.forEach((v,i)=>{
   const x=119+i*72,height=Math.round(v/peak*116)
   box(x,1231-height,48,Math.max(2,height),v===peak?gold:v?"#7eb5c8":"#526888")
   type(String(i+1).padStart(2,"0"),x+24,1274,22,milk)
 })
 for(const pad of [28,39]){
   c.strokeStyle=gold;c.lineWidth=pad===28?4:1;c.strokeRect(pad,pad,1080-pad*2,1350-pad*2)
 }
 for(const x of [28,1052]) for(const y of [28,1322]){
   box(x-10,y-10,20,20,gold);box(x-4,y-4,8,8,ink)
 }
}
