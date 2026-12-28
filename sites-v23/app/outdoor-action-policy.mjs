// Isolated animation policy, called only by existing frame clock. Never writes save/AI/network.
const CATS=new Set(['rourou','motuan','ruanruan']);
const periods={rourou:7100,motuan:8400,ruanruan:7900},offs={rourou:1200,motuan:2800,ruanruan:400};
const sideDurations={rourou:[420,600,320],motuan:[420,600,320],ruanruan:[180,240,180]};
export function outdoorAction({id,elapsedMs,idleMs=0,facing,walkFrame,angelWingFrame,isMoving=false,outdoors=true,visible=true,motion=true,reducedMotion=false,interacting=false,modal=false,otherAction=false,codeForm=false}){
 if(!CATS.has(id)||!outdoors||!visible||!motion||reducedMotion||interacting||modal||otherAction||codeForm||!Number.isFinite(elapsedMs)||elapsedMs<0)return null;
 // Real moving blink is only a matching open/closed pair: never reset gait phase.
 const offset=(elapsedMs+offs[id])%periods[id];
 const matching=id==='ruanruan'?angelWingFrame===1:walkFrame===0;
 if(facing==='front'&&matching&&offset>=0&&offset<260){
  return {kind:'blink',frame:offset>=75&&offset<185?1:0,mirror:false,geometry:'same-world-foot'};
 }
 // Signature idle action, stop as soon as following resumes. No independent timers.
 if(isMoving||!['left','right'].includes(facing)||!Number.isFinite(idleMs)||idleMs<1800)return null;
 const time=(idleMs-1800)%10000,ds=sideDurations[id];
 if(time>=ds[0]+ds[1]+ds[2])return null;
 const frame=time<ds[0]?2:time<ds[0]+ds[1]?3:2;
 return {kind:'signature',frame,mirror:facing==='left',geometry:'same-world-foot'};
}
