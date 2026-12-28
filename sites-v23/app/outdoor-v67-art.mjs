// 6.7 candidate, Shiyin: art overlay on the existing Pixi frame clock.
// No additional timers, state persistence, or network; missing optional art falls back.
const specs = {
  motuan: { src:"/walker-art/motuan-outdoor-atlas-v2.webp", cell:[192,208], cols:3, anchor:[.5,198/208], height:175 },
  rourou: { src:"/walker-art/rourou-outdoor-atlas-v2.webp", cell:[576,576], cols:3, anchor:[.5,555/576], height:359 },
  ruanruan: { src:"/walker-art/ruanruan-outdoor-atlas-v2.webp", cell:[576,576], cols:3, anchor:[.5,556/576], height:389 },
};
export function outdoorV67Spec(id){return Object.hasOwn(specs,id)?specs[id]:null}
export function outdoorV67Frame({id,facing,elapsedMs,idleMs=0,isMoving=false,motion=true,visible=true,codeForm=false,available=false}){
  const spec=outdoorV67Spec(id);
  if(!spec||!available||!visible||!motion||codeForm||!Number.isFinite(elapsedMs)||elapsedMs<0)return null;
  const side=facing==='left'||facing==='right';
  if(id==='ruanruan'){
    // A complete same-facing hover pair. Never use side-wing art for a front blink.
    if(facing==='front'){
      const t=(elapsedMs+400)%7900;
      return {spec,frame:t>=75&&t<185?0:4,kind:t>=75&&t<185?'blink':isMoving?'move':'idle'};
    }
    // Three different wing positions; equal-size Pixi cells and continuous flight lift.
    if(side)return {spec,frame:[1,3,2,3][Math.floor(elapsedMs/150)%4],kind:isMoving?'move':'idle'};
    return null;
  }
  // Preserve all four/eight existing side-walk frames and the front/rear pose cycles.
  // New sitting blink cannot be used until a matching eyes-open frame is approved.
  if(!side||isMoving||!Number.isFinite(idleMs)||idleMs<1800)return null;
  const time=(idleMs-1800)%10000;
  if(id==='motuan'){
    if(time<600)return {spec,frame:4,kind:'signature'};
    if(time>=600&&time<1000)return {spec,frame:5,kind:'signature'};
  }else if(id==='rourou'){
    if(time<600)return {spec,frame:4,kind:'signature'};
    if(time>=600&&time<1400)return {spec,frame:5,kind:'signature'};
  }
  return null;
}
