const ctx=document.querySelector('canvas').getContext('2d')
const still=matchMedia('(prefers-reduced-motion: reduce)')
let animation,actionAt=-5000,move=''
function sceneState(s){
 const month=new Date(dateOf(s?.day||0)).getUTCMonth(),season=Math.floor((month+1)%12/3)
 const time=((s?.day||0)+(s?.events.length||0))%4
 const weather=s&&s.day%6===2?(season===0?2:1):s&&s.day%5===3?3:0
 return {season,time,weather}
}
function paint(now){
 const {season,time,weather}=sceneState(state)
 const night=time===3,t=still.matches?0:now/1000
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 const sky=[['#48699c','#efa585'],['#347ca1','#b5e7de'],['#704c86','#ff965c'],['#101733','#42557f']][time]
 const grad=ctx.createLinearGradient(0,0,0,82);grad.addColorStop(0,sky[0]);grad.addColorStop(1,sky[1]);ctx.fillStyle=grad;ctx.fillRect(0,0,336,126)
 if(night)for(let i=0;i<58;i++)box(i*71%336,i*23%63,1,1,'#fff5c9')
 for(let j=-12;j<=12;j++){let w=Math.floor(Math.sqrt(144-j*j));box(229-w,36+j,2*w+1,1,night?'#fff3d3':'#ffdf99')}
 for(let i=0;i<5;i++){let x=(i*83+3*t)%397-55,y=19+i%3*13;box(x,y,46,3,'#fff7db66');box(x+9,y-4,22,4,'#fff7db66')}
 for(let j=0;j<2;j++)for(let x=0;x<336;x++){
  const y=41+j*16+Math.abs((x+16*j)%92-46)*.65+Math.sin(x*.13)*4
  box(x,y,1,100,j?(night?'#1c304b':'#33546b'):'#596482')
  if(y<48||season===0&&y<60)box(x,y,1,3+Math.sin(x)*2,'#e2ecf1')
 }
 box(0,77,336,49,night?'#152c46':'#286082')
 for(let i=0;i<65;i++)box((i*53+Math.sin(t+i)*4)%336,78+i*13%28,i%9+2,1,i%4?'#80c7c755':'#fccf8caa')
 const lit=state?.done.includes(8)
 box(270,50,15,33,'#f6d6aa');box(268,76,19,8,'#f6d6aa');box(270,59,15,7,'#bc5041');box(267,48,21,3,'#15273d');box(271,39,13,9,lit?'#ffea8c':'#40617c')
 for(let i=0;i<6;i++)box(277-i*2,33+i,2+i*4,1,'#923b36')
 if(lit)for(let i=0;i<95;i++)box(270-i,42-i*.09,1,3+i*.18,'#ffe29877')
 box(252,83,52,4,'#132b40')
 const leaf=['#b4d3dc','#ce91aa','#468367','#d98142'][season]
 for(const [x,y] of [[19,39],[46,55],[72,75],[311,63],[329,45]]){
  box(x,y,4,110-y,'#382c37')
  for(let k=0;k<3;k++)for(let i=0;i<13;i++)box(x-i+k*-2,y+i*2+k*12,5+2*i+4*k,2,night?'#17364a':i<3?leaf:'#204b4a')
 }
 box(0,105,336,21,'#101e30');box(0,105,336,5,leaf);box(0,110,336,3,'#926545')
 for(let i=0;i<45;i++)box(i*53%336,114+i%9,4,1,'#294059')
 const pulse=now-actionAt<1300&&!still.matches
 const x=pulse&&move==='ride'?40+130*(now-actionAt)/1300:146
 const y=83+(pulse&&move==='finish'?-Math.sin((now-actionAt)/1300*Math.PI)*12:Math.sin(t*3))
 box(x-4,y+11,16,11,'#ae5142');box(x-7,y+10,6,9,'#dfb96c');box(x,y+2,10,10,'#f3c399');box(x+7,y+6,2,2,'#291e30')
 box(x-4,y,14,5,'#14223c');box(x-2,y-3,9,3,'#152843');box(x-4,y+10,15,3,'#f4c559');box(x-12,y+10+Math.sin(t*4)*2,9,3,'#e68c3a')
 box(x-2,y+22,4,5,'#152039');box(x+6,y+22,4,5,'#152039')
 if(pulse&&move==='finish')for(let i=0;i<16;i++)box(x+Math.cos(i*3)*22,y-((t*33+i*7)%38),2,3,'#ffdf76')
 if(pulse&&move==='ride'){for(const dx of [-10,14]){box(x+dx,y+19,10,10,'#101626');box(x+dx+2,y+21,6,6,'#a3b0b5')}box(x-7,y+17,27,4,'#c3513e')}
 if(weather===3)box(0,54,336,40,'#c9dce34d')
 if(weather===1||weather===2)for(let i=0;i<92;i++)box((i*137+t*9)%336,(i*41+t*(weather===1?88:20))%126,weather,weather===1?5:2,'#eaf6ff99')
 if(!still.matches&&!document.hidden)animation=requestAnimationFrame(paint)
}
function refreshScene(){cancelAnimationFrame(animation);paint(performance.now())}
document.addEventListener('visibilitychange',refreshScene)
still.addEventListener?.('change',refreshScene)
