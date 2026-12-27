// Isolated visual candidate. No game routing/physics/real flight data.
// Source coordinates are 941x1672; compose all these layers before the existing
// scene lighting/season transform and character/foreground layers.
export const W=941,H=1672;
export const PATCH={x:584,y:463,w:224,h:105,feather:7};
export const SOURCE={
 airport:'../../v39-preview/public/day.webp',
 train:'../keisei-narita-platform-v1.webp',
 observation:'../narita-airport-t1-observation-v1.webp',
 clean:'./airport-sky-clean-patch.webp'
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(x)=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function path(ctx,points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
const outline=[
 [598,520],[603,513],[612,509],[623,510],[638,510],[661,512],[683,513],
 [711,514],[722,509],[730,499],[744,478],[757,476],[752,496],[747,518],
 [780,511],[796,512],[794,515],[776,519],[767,522],[783,521],[780,525],
 [759,529],[749,534],[727,541],[706,542],[706,545],[705,553],[695,555],
 [691,552],[691,545],[679,544],[678,550],[673,554],[664,554],[660,550],
 [660,542],[651,542],[649,547],[637,548],[630,546],[623,539],[623,545],
 [625,550],[621,553],[615,552],[613,549],[615,541],[607,536],[601,532],[598,528]
];
export function prepareAirport(source,cleanImage){
 if(source.width!==W||source.height!==H||cleanImage.width!==PATCH.w||cleanImage.height!==PATCH.h)throw Error('asset size mismatch');
 const p=PATCH,orig=canvas(p.w,p.h),oc=orig.getContext('2d',{willReadFrequently:true});
 oc.drawImage(source,p.x,p.y,p.w,p.h,0,0,p.w,p.h);
 const clean=canvas(p.w,p.h),cc=clean.getContext('2d',{willReadFrequently:true});cc.drawImage(cleanImage,0,0,p.w,p.h);
 const src=oc.getImageData(0,0,p.w,p.h),bg=cc.getImageData(0,0,p.w,p.h);
 // Existing source pixels are the only sprite colors. Imagegen provided the clean sky.
 // A tight hand-authored polygon limits the cutout to the existing plane; the
 // local color difference gates residual sky pixels and yields soft edge alpha.
 const mask=canvas(p.w,p.h),mc=mask.getContext('2d',{willReadFrequently:true});
 mc.fillStyle='#fff';path(mc,outline.map(([x,y])=>[x-p.x,y-p.y]));mc.fill();
 const ma=mc.getImageData(0,0,p.w,p.h).data;
 const sprite=canvas(p.w,p.h),sc=sprite.getContext('2d'),sp=sc.createImageData(p.w,p.h);
 const replacement=cc.createImageData(p.w,p.h);
 for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++){
  const k=4*(y*p.w+x),d=Math.max(Math.abs(src.data[k]-bg.data[k]),Math.abs(src.data[k+1]-bg.data[k+1]),Math.abs(src.data[k+2]-bg.data[k+2]));
  const a=ma[k+3]/255*smooth((d-10)/31);
  for(let q=0;q<3;q++){
   // Remove source-sky contamination from fractional edge alpha. The opaque
   // pixels are the exact existing aircraft colors; only the fringe is unmixed
   // against imagegen's clean sky for a transparent runtime sprite.
   sp.data[k+q]=a>0?Math.round(clamp((src.data[k+q]-(1-a)*bg.data[k+q])/a,0,255)):0;replacement.data[k+q]=bg.data[k+q]
  }
  sp.data[k+3]=Math.round(255*a);
  replacement.data[k+3]=Math.round(255*smooth(Math.min(x,y,p.w-1-x,p.h-1-y)/p.feather));
 }
 sc.putImageData(sp,0,0);cc.putImageData(replacement,0,0);
 return {source,clean,sprite};
}
// Airport aircraft follows a single right-to-left approach within the sky,
// gradually descending; wraps only after completely leaving viewport.
export function airportPose(elapsed){
 const t=((elapsed%24)+24)%24;
 if(t<10){const x=584-82*t;return {x,y:463+4*t,scale:1,visible:true}}
 if(t<18)return {x:-240,y:502,scale:1,visible:false};
 const f=(t-18)/6;
 return {x:956-(956-584)*f,y:438+25*f,scale:1,visible:true}
}
export function observationPose(elapsed){
 const t=((elapsed%38)+38)%38;
 if(t>=19)return {x:-60,y:296,scale:.23,visible:false};
 return {x:956-1022*t/19,y:228+60*t/19,scale:.23,visible:true}
}
export function renderAirport(ctx,prepared,elapsed,{motion=true}={}){
 ctx.drawImage(prepared.source,0,0,W,H);
 if(!motion)return;
 ctx.drawImage(prepared.clean,PATCH.x,PATCH.y);
 const p=airportPose(elapsed);
 if(p.visible)ctx.drawImage(prepared.sprite,Math.round(p.x),Math.round(p.y));
}
// Observation terrace retains its original parked/taxiing distant aircraft.
// One much smaller airliner moves in a separate high-sky corridor well above
// roof, fences and tree. No live flight feed or specific carrier/flight claim.
export function renderObservation(ctx,source,prepared,elapsed,{motion=true}={}){
 ctx.drawImage(source,0,0,W,H);
 if(!motion)return;
 const p=observationPose(elapsed);
 if(p.visible){ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(prepared.sprite,Math.round(p.x),Math.round(p.y),Math.round(PATCH.w*p.scale),Math.round(PATCH.h*p.scale));ctx.restore()}
}
// Existing Keisei car is baked into perspective. Keep body, tracks, signs and
// collision geometry exactly static. Only window glass warm reflection moves.
// This is a stationary-train ambience, not an animated train arrival/door.
export const WINDOWS=[
 [[0,888],[54,900],[55,1074],[0,1084]],
 [[140,908],[150,911],[151,1057],[140,1062]],
 [[177,917],[186,921],[186,1050],[177,1055]],
 [[228,932],[245,936],[246,1045],[228,1048]],
 [[251,938],[261,941],[261,1040],[251,1043]],
 [[268,940],[282,944],[283,1036],[268,1040]],
 [[309,926],[314,929],[315,1034],[309,1036]],
 [[320,931],[324,936],[324,1027],[320,1029]],
 [[339,949],[347,951],[347,1018],[339,1021]],
 [[350,953],[359,955],[359,1013],[350,1016]],
 [[380,967],[385,967],[385,1011],[380,1013]],
 [[387,968],[393,970],[393,1007],[387,1009]]
];
export function renderTrain(ctx,source,elapsed,{motion=true}={}){
 ctx.drawImage(source,0,0,W,H);if(!motion)return;
 const phase=((elapsed%16)+16)%16,activity=Math.sin(Math.PI*clamp(phase/11,0,1))**2;
 if(activity<.001)return;
 for(let i=0;i<WINDOWS.length;i++){
  const polygon=WINDOWS[i],centre=polygon.reduce((sum,p)=>sum+p[1],0)/polygon.length;
  const glow=(.5+.5*Math.sin(phase*1.6-i*.48))*.025+.016;
  ctx.save();path(ctx,polygon);ctx.clip();ctx.globalCompositeOperation='screen';
  const g=ctx.createLinearGradient(0,centre-48,0,centre+42);
  g.addColorStop(0,'rgba(255,218,154,0)');g.addColorStop(.44,`rgba(255,222,165,${(activity*glow).toFixed(4)})`);g.addColorStop(1,'rgba(255,218,154,0)');
  ctx.fillStyle=g;ctx.fillRect(0,centre-48,W,90);ctx.restore()
 }
}
export class AmbientClock{
 constructor(){this.elapsed=0;this.previous=null}
 update(now,enabled){if(!enabled){this.previous=null;return this.elapsed}if(this.previous!==null)this.elapsed+=Math.min(.1,Math.max(0,(now-this.previous)/1000));this.previous=now;return this.elapsed}
}
