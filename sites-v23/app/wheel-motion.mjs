// Author: 拾音. V3 wheel motion: preserve the accepted V9 silhouette and original mechanical layers.
// This file is an isolated prototype. No save, network or deployment.
const TAU=2*Math.PI;
export function advanceWheel(angle,signedDistance,radius,moving=true){
 if(![angle,signedDistance,radius].every(Number.isFinite)||radius<=0)throw new TypeError('invalid wheel state');
 return moving?((angle+signedDistance/radius)%TAU+TAU)%TAU:angle;
}
// Measured against original V9 at 1100×550, not mirrored approximations.
// The inner rim and the visible tire annulus share a single angle. Outer silhouette, forks and chassis remain fixed.
export const wheels=[
 {direction:'left',name:'front',cx:81,cy:427,r:42,tireRadius:64,ringOuter:60,ringArc:[0,324],src:[38,122,465,478],exclude:[[95,375],[111,373],[100,399],[91,417],[94,429],[102,413],[110,408],[117,409],[122,418],[122,436],[116,447],[106,449],[97,443],[91,440],[79,440],[73,431],[76,422],[83,397]]},
 {direction:'left',name:'rear',cx:430,cy:429,r:42,tireRadius:65,ringOuter:60,ringArc:[-48,145],src:[582,122,464,478],exclude:[[367,392],[383,392],[394,385],[408,385],[410,369],[429,374],[435,385],[451,385],[464,389],[475,399],[477,421],[471,440],[462,450],[447,457],[423,457],[410,454],[382,454],[367,454]]},
 {direction:'right',name:'rear',cx:670,cy:429,r:42,tireRadius:65,ringOuter:60,ringArc:[30,217],src:[1125,122,464,478],exclude:[[598,405],[603,396],[615,390],[628,391],[641,395],[655,400],[675,405],[690,406],[703,399],[723,393],[747,393],[758,402],[765,420],[761,438],[747,447],[721,452],[700,454],[681,456],[658,457],[635,452],[613,448],[598,442]]},
 {direction:'right',name:'front',cx:1018,cy:430,r:42,tireRadius:65,ringOuter:60,ringArc:[-67,150],src:[1669,122,465,478],exclude:[[990,372],[1005,370],[1011,388],[1018,410],[1026,422],[1030,430],[1026,439],[1018,444],[1009,437],[1007,427],[1000,407],[993,386]]},
];
export function drawBase(ctx,base,direction){
 const off=direction==='right'?550:0;ctx.clearRect(0,0,550,550);ctx.drawImage(base,off*base.width/1100,0,base.width/2,base.height,0,0,550,550);
}
let scratch=null;
function drawTireRing(ctx,base,atlas,w,off,angle){
 const {cx,cy,r,tireRadius,src,exclude,ringOuter,ringArc}=w,x=cx-off;
 if(!scratch){scratch=document.createElement('canvas');scratch.width=550;scratch.height=550;}
 const layer=scratch.getContext('2d');layer.clearRect(0,0,550,550);layer.save();layer.globalCompositeOperation='source-over';
 // A subset of the actual tire face, not the wheel silhouette. The chassis never gets drawn into the rotating texture.
 layer.beginPath();layer.moveTo(x,cy);layer.arc(x,cy,ringOuter,ringArc[0]*Math.PI/180,ringArc[1]*Math.PI/180);layer.closePath();layer.clip();
 layer.beginPath();layer.rect(-2,-2,554,554);layer.moveTo(exclude[0][0]-off,exclude[0][1]);for(const [px,py] of exclude.slice(1))layer.lineTo(px-off,py);layer.closePath();layer.clip('evenodd');
 layer.save();layer.translate(x,cy);layer.rotate(angle);layer.drawImage(atlas,...src,-tireRadius,-tireRadius,tireRadius*2,tireRadius*2);layer.restore();
 // The circular sidewall texture and tread rotate. Feather at both radial interfaces, keep 3–5px of original outer silhouette.
 layer.globalCompositeOperation='destination-in';let g=layer.createRadialGradient(x,cy,0,x,cy,ringOuter);g.addColorStop(0,'#0000');g.addColorStop(41/ringOuter,'#0000');g.addColorStop(45/ringOuter,'#000e');g.addColorStop(56/ringOuter,'#000e');g.addColorStop(1,'#0000');layer.fillStyle=g;layer.fillRect(0,0,550,550);
 // Never create any new silhouette alpha.
 layer.drawImage(base,off*base.width/1100,0,base.width/2,base.height,0,0,550,550);
 layer.restore();ctx.drawImage(scratch,0,0);
}
export function drawSide(ctx,base,atlas,direction,angle){
 const off=direction==='right'?550:0;drawBase(ctx,base,direction);
 for(const w of wheels.filter(w=>w.direction===direction)){
  const {cx,cy,r,tireRadius,src,exclude}=w,x=cx-off;
  drawTireRing(ctx,base,atlas,w,off,angle);
  ctx.save();ctx.beginPath();ctx.arc(x,cy,r,0,TAU);ctx.clip();
  ctx.beginPath();ctx.rect(-2,-2,554,554);ctx.moveTo(exclude[0][0]-off,exclude[0][1]);for(const [px,py] of exclude.slice(1))ctx.lineTo(px-off,py);ctx.closePath();ctx.clip('evenodd');
  // Suppress the original spokes only inside the exact rim. Front holes remain transparent.
  if(w.name==='front')ctx.clearRect(x-r,cy-r,r*2,r*2);
  else{ctx.fillStyle='#272628';ctx.fillRect(x-r,cy-r,2*r,2*r);}
  ctx.translate(x,cy);ctx.rotate(angle);
  ctx.drawImage(atlas,...src,-tireRadius,-tireRadius,2*tireRadius,2*tireRadius);
  ctx.restore();
 }
}
