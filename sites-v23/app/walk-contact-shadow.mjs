// Presentation-only. Coordinates are the existing 941×1672 world and actual ground foot.
// Do not pass the animated sprite's raised y. No time, storage, weather or motion fetch.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const finite=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
const actorShape={
  hero:{rx:26,ry:8,bodyHeight:172,castRx:53,castRy:10},
  rourou:{rx:19,ry:6,bodyHeight:55,castRx:27,castRy:6},
  motuan:{rx:18,ry:5,bodyHeight:53,castRx:25,castRy:6},
  ruanruan:{rx:19,ry:6,bodyHeight:60,castRx:27,castRy:6},
};
// Same five phases as V40 sceneClockPhase. Dawn/夕 daylight only lengthen the
// visually authored direction (never invent a compass-facing or exact sun azimuth).
const phaseShape={
  1:{alpha:.31,castAlpha:.20,length:1.2},
  2:{alpha:.34,castAlpha:.19,length:.70},
  3:{alpha:.32,castAlpha:.21,length:1.22},
  4:{alpha:.21,castAlpha:0,length:0},
  5:{alpha:.18,castAlpha:0,length:0},
};
const supportedWeather=new Set(["clear","cloud","rain","snow","unknown"]);
function direction(v){
 if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))return null;
 const len=Math.hypot(v[0],v[1]);if(len<1e-6)return null;
 return [v[0]/len,v[1]/len];
}
/**
 * @param {object} props
 * actor hero|rourou|motuan|ruanruan; foot {x,y} is WORLD ground pixel; scale
 * is exact existing common depth scale, NOT CSS touch target or sprite opacity.
 * cover indoor|covered|outdoor; phase 1..5; weather is normalized provider state.
 * authoredCast visually verified source-art screen vector, only where reliable.
 * hovering true only for angel airborne mode; lift is final WORLD visual offset
 * after depth scaling; no timer, no animation; reducedMotion disables bob upstream.
 */
export function groundShadow(props){
 const {actor="hero",foot,cover="outdoor",weather="unknown",authoredCast=null}=props||{};
 if(!foot||!Number.isFinite(foot.x)||!Number.isFinite(foot.y)||!actorShape[actor])return [];
 const d=actorShape[actor],scale=clamp(finite(props.scale,1),.4,1.6);
 const p=phaseShape[props.phase]||phaseShape[5];
 const w=supportedWeather.has(weather)?weather:"unknown";
 const indoor=cover==="indoor",covered=cover==="covered";
 const night=props.phase===4||props.phase===5;
 const airborne=actor==="ruanruan"&&props.hovering===true;
 // Height ratio in the same depth scale, keep shadow on actual terrain.
 const h=airborne?clamp(finite(props.lift)/(d.bodyHeight*scale),0,1.6):0;
 // Neutral indoor/covered softness stable at all JST phases.
 let mainAlpha=indoor?.29:covered?.25:p.alpha;
 if(!indoor&&!covered){
   if(w==="rain"||w==="snow")mainAlpha*=.70;
   else if(w==="cloud")mainAlpha*=.79;
   else if(w==="unknown")mainAlpha*=.90;
 }
 const color=night&&!indoor&&!covered?[4,13,30]:indoor?[29,28,34]:[19,26,41];
 const result=[];
 const vec=direction(authoredCast);
 const castEligible=!!vec&&!airborne&&!indoor&&!covered&&w==="clear"&&p.castAlpha>0;
 if(castEligible){
   // Static low-profile ground ellipse flows away from light. Origin near feet,
   // centered at ~70% of half-length to keep it attached without a fake clone.
   const major=d.castRx*scale*p.length,minor=d.castRy*scale;
   result.push({role:"cast",cx:foot.x+major*.70*vec[0],cy:foot.y+major*.70*vec[1],rx:major,ry:minor,angle:Math.atan2(vec[1],vec[0]),alpha:p.castAlpha,color});
 }
 if(airborne){
   // Soft, wide shadow on ground independent of sprite altitude/wing animation.
   // No solid false "paw contact". A higher hover makes shadow faint/wide.
   result.push({role:"hover",cx:foot.x,cy:foot.y,rx:d.rx*scale*(1.12+.42*h),ry:d.ry*scale*(1.18+.38*h),angle:0,alpha:mainAlpha*(.72-.25*h),color});
 }else{
   result.push({role:"contact",cx:foot.x,cy:foot.y+1.15*scale,rx:d.rx*scale,ry:d.ry*scale,angle:0,alpha:mainAlpha,color});
 }
 return result;
}
/** Native Canvas adapter; GPU equivalent: small radial-alpha texture and transform. */
export function drawGroundShadow(ctx,shapes){
 for(const s of shapes){
  if(s.rx<=0||s.ry<=0||s.alpha<=0)continue;
  ctx.save();
  ctx.translate(s.cx,s.cy);ctx.rotate(s.angle);ctx.scale(s.rx,s.ry);
  const rgb=s.color.join(",");
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,`rgba(${rgb},${s.alpha})`);
  g.addColorStop(.46,`rgba(${rgb},${s.alpha*.70})`);
  g.addColorStop(.79,`rgba(${rgb},${s.alpha*.22})`);
  g.addColorStop(1,`rgba(${rgb},0)`);
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI);ctx.fill();
  ctx.restore();
 }
}
