// Integer-grid artwork, rendered only on demand. No external images or user data.
type Paint = (x:number,y:number,w:number,h:number,color:string)=>void
const navy="#09152c", butter="#ffe5a2"
function grid(c:CanvasRenderingContext2D,scale:number):Paint{
 return (x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x)*scale,Math.round(y)*scale,w*scale,h*scale)}
}
function disk(b:Paint,x:number,y:number,r:number,color:string){
 for(let i=-r;i<=r;i++){
  const a=Math.round(Math.sqrt(r*r-i*i))
  b(x-a,y+i,2*a+1,1,color)
 }
}
function airport(b:Paint,x:number,y:number){
 b(x-3,y-22,7,22,navy);b(x-2,y-20,1,17,"#565579")
 b(x-5,y-25,11,6,navy);b(x-6,y-26,13,4,navy)
 b(x-5,y-25,11,2,"#8fcbda");b(x-3,y-25,1,2,navy);b(x+2,y-25,1,2,navy)
 b(x-7,y-27,15,1,navy);b(x-4,y-29,9,2,navy)
 b(x,y-34,1,6,navy);b(x,y-35,1,1,"#ff825e")
 b(x-4,y-32,1,4,navy)
}
function flight(b:Paint,x:number,y:number,color=butter){
 b(x,y,15,2,color);b(x+6,y-1,10,2,color);b(x+14,y-2,4,2,color)
 b(x+6,y-2,4,1,color);b(x+4,y-3,4,1,color);b(x+2,y-4,4,1,color)
 b(x+8,y+2,4,1,color);b(x+6,y+3,4,1,color);b(x+4,y+4,4,1,color)
 b(x-1,y-2,2,3,"#ff7859");b(x-7,y+1,5,1,"#fff0bf88")
}
export function runway(c:CanvasRenderingContext2D){
 const b=grid(c,5)
 const sky=c.createLinearGradient(0,0,0,690)
 sky.addColorStop(0,"#071329");sky.addColorStop(.57,"#223c69");sky.addColorStop(.79,"#785988");sky.addColorStop(.94,"#fd906a");sky.addColorStop(1,"#ffdb91")
 c.fillStyle=sky;c.fillRect(0,0,1080,790)
 for(let i=0;i<115;i++){
  const x=11+i*71%194,y=10+(i*43+i*i*5)%85
  if(x>50&&x<166&&y>15&&y<95)continue
  b(x,y,1,1,i%4?"#9ab9e184":butter)
  if(i%21===0){b(x-1,y,3,1,butter);b(x,y-1,1,3,butter)}
 }
 disk(b,171,85,19,"#fff3cf16");disk(b,171,85,15,"#fff3cf25");disk(b,171,85,12,"#ffe8ac")
 for(let i=0;i<26;i++)b(i*47%216,95+i*7%23,6+i%5*6,1,i%3?"#ffbaa255":"#f7a3928c")
 flight(b,165,85,navy)
 for(let i=0;i<54;i++){
  const y=121-(i*7%5)-(i*i*3%8)
  b(i*4,y,5,128-y,"#484070")
  b(i*4+1,y+2,1,1,butter)
 }
 airport(b,36,134)
 b(0,125,216,33,"#1b2c50")
 for(let x=0;x<216;x+=4){
  b(x,122+x%3,4,4,navy);b(x,125,3,1,x%3?"#fab779":"#78bfc9")
  b(x,130,1,1,x%3?"#c1e7ef":"#ff815c")
  if(x%12===0)b(x,135,8,1,"#d09b76")
 }
 b(0,140,216,18,navy)
 for(let i=0;i<45;i++)b(i*29%216,141+i*7%16,2+i%9,1,i%3?"#243551":"#795867")
 // Two wheels, fairing, fork, seat and mirrors of a parked street bike.
 const m=grid(c,8),rim="#9bb7cb"
 for(const x of [87,115]){
  disk(m,x,88,6,"#040b1b");disk(m,x,88,4,rim);disk(m,x,88,3,"#203354");disk(m,x,88,1,butter)
 }
 for(let i=0;i<11;i++){m(86+i,87-Math.floor(i/2),2,2,navy);m(109+Math.floor(i/2),77+i,2,2,navy)}
 m(84,78,11,3,navy);m(83,78,3,1,"#fe6541");m(89,80,13,4,navy);m(96,83,10,7,navy)
 m(98,78,12,6,navy);m(101,76,7,3,navy);m(103,76,4,1,butter);m(99,79,10,2,"#506487")
 m(108,74,3,6,navy);m(106,74,4,1,navy);m(110,78,4,3,navy);m(113,78,2,2,butter)
 m(109,72,1,3,navy);m(108,71,3,1,navy);m(98,85,5,2,"#506487")
 m(86,87,14,2,"#344665");m(84,86,9,1,rim);m(92,78,6,1,"#344665")
}
export function seasons(c:CanvasRenderingContext2D){
 const b=grid(c,5)
 const palettes=[
  ["#559cc3","#ffe0bb","#9983a1","#6e6386","#d37797","#ffb4c5","#ffe5dd"],
  ["#187db0","#ffe59d","#428e94","#156371","#25776a","#73ac48","#cae969"],
  ["#a05464","#ffc651","#ad5740","#793d42","#aa3526","#f26a22","#ffc053"],
  ["#142750","#93b5d4","#6483a6","#344975","#426188","#abcfe6","#f6fcff"]
 ]
 palettes.forEach(([top,low,hills,bank,dark,mid,light],i)=>{
  const x=i*54
  c.save();c.beginPath();c.rect(x*5,0,270,320);c.clip()
  const sky=c.createLinearGradient(0,0,0,195)
  sky.addColorStop(0,top);sky.addColorStop(1,low);c.fillStyle=sky;c.fillRect(x*5,0,270,320)
  disk(b,x+36,15,6,i===3?"#fffbda":butter)
  for(let j=0;j<7;j++)b(x+j*19%48,7+j*7%18,6+j%4*4,1,"#fff6ce9c")
  for(let j=0;j<54;j++){
   const h=30+Math.round(4*Math.sin((x+j)/7)+2*Math.cos(j/3))
   b(x+j,h,1,47-h,hills);b(x+j,38+Math.round(3*Math.cos(j/5)),1,10,bank)
  }
  b(x,46,54,18,i===3?"#264272":"#295479")
  for(let j=0;j<44;j++)b(x+j*29%54,47+j*7%17,1+j%6,1,j%4?"#94d2e677":low)
  if(i===0){
   b(x,44,54,2,navy);b(x,41,54,1,"#bc3b28")
   for(let j=0;j<54;j+=6)b(x+j,40,1,5,"#af302e")
  }else if(i===1){
   b(x,44,54,2,navy)
   for(let j=0;j<3;j++){
    const a=x+j*18
    b(a,35,17,9,"#f5e8cc");b(a+1,34,15,1,bank);b(a,41,17,2,"#129fa0")
    for(let k=1;k<16;k+=4)b(a+k,36,3,4,navy)
    b(a+1,43,3,1,navy);b(a+13,43,3,1,navy)
   }
  }else if(i===2){
   b(x+27,8,1,33,navy)
   for(let k=0;k<3;k++){
    const y=16+k*8
    b(x+22-k,y+2,11+k*2,8,"#c64426")
    for(let j=0;j<3;j++)b(x+23+j*4,y+4,2,4,butter)
    for(let j=0;j<5;j++)b(x+25-k-j*2,y+j,5+2*k+j*4,1,navy)
    b(x+14-k,y+3,3,2,navy);b(x+38+k,y+3,3,2,navy)
   }
  }else{
   airport(b,x+16,44);flight(b,x+28,25)
   b(x,43,54,3,navy)
   for(let j=0;j<54;j+=4)b(x+j,44,2,1,butter)
  }
  // Trees frame the view without covering its landmark.
  for(const edge of [0,53]){
   const a=x+edge, y=edge===0?23:35
   b(a-2,y+3,5,51-y,navy)
   for(let j=0;j<13;j++){
    const u=a+(j*7%17)-8,v=y+(j*13%19)-9
    disk(b,u,v,5,dark);disk(b,u,v-2,4,mid);b(u-2,v-5,4,2,light)
   }
  }
  for(let j=0;j<32;j++){
   if(i!==1)b(x+j*19%54,j*j*7%51,1,1,light)
   b(x+j*11%54,58+(j*3%7),4,6,j%3?bank:dark)
  }
  if(i)b(x,0,1,64,navy)
  c.restore()
 })
}
