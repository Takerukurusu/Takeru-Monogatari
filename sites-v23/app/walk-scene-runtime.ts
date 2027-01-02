import {walkPortals,strideFrame,WALK_CYCLE_MS} from "./walk-portals"
import {driveAllowed,driveValid,driveRoute,parkPoint} from "./drive-zone"
import {drawSide,advanceWheel} from "./wheel-motion.mjs"
import {nextVehicleBlend,vehicleFrontScale,vehicleSideScale} from "./vehicle-scale.mjs"
import {Application,Container,Sprite,Texture,Rectangle,Graphics} from "pixi.js"
import {Howl} from "howler"
import {outdoorAction} from "./outdoor-action-policy.mjs"
import {outdoorV67Spec,outdoorV67Frame} from "./outdoor-v67-art.mjs"
import catalog from "./walker-art-catalog.json"
import foreground from "./walk-foreground.json"
import shadowCfg from "./walk-shadow-manifest.json"
import {groundShadow} from "./walk-contact-shadow.mjs"
import {createAssetPredecodeCache} from "./asset-predecode.mjs"
import {sceneCover,ART_WIDTH,ART_HEIGHT} from "./scene-climate"
import {makeWalkKernel,advanceWalk,walkFacing,companionLag,advanceCompanion,type WalkPoint,type WalkFacing} from "./walk-kernel"
import {sceneClockPhase} from "./scene-lighting"
import type {CompanionId} from "./companion-logic"
type Atlas={src:string;cell:number[];cols:number;anchor:number[];height:number;idle?:number[];walk?:number[];frames?:number[]}
type ArtSet=Record<"front"|"rear"|"side",{idle:Atlas;move:Atlas}>
const art=catalog as unknown as {heroes:Record<string,ArtSet>;cats:Record<CompanionId,ArtSet>}
// Shared across walker recreations: switching scene/suit/companion reuses
// decoded actor atlases instead of decoding the same files again (#257).
// Bounded by entries and estimated decoded bytes; each new walker starts
// a generation so stale-only in-flight loads are not retained, while an
// atlas shared with the new scene stays resident. skipCache texture creation
// skips Pixi's shared resource cache: each walker owns its texture/source,
// so release() destroying them cannot kill an overlapping walker's art.
const decodeImage=async(src:string)=>{const img=new Image();img.src=src;await img.decode();return img}
const actorArtCache=createAssetPredecodeCache(decodeImage,{limit:24,byteLimit:64*1024*1024})
export type WalkerOptions={id:string;vertical:number;suit:number;cat:CompanionId|null;motion:boolean;hour:number;weather:number;sound:boolean;volume:number;ja:boolean}
// This candidate draws only actors/shadows over the single existing scene art plane.
export async function createSceneWalker(host:HTMLDivElement,getOptions:()=>WalkerOptions,signal:AbortSignal){
 const opt=getOptions()
 const kernel=makeWalkKernel(opt.id),heroArt=art.heroes[String(opt.suit)]
 if(!kernel||!heroArt)throw Error("walk shape unavailable")
 const catArt=opt.cat?art.cats[opt.cat]:null,all=[...Object.values(heroArt),...(catArt?Object.values(catArt):[])],textures=new Map<string,Texture>(),frames=new Map<string,Texture>(),images=new Map<string,HTMLImageElement>(),digitalFrames=new Map<string,Texture>()
 let app:Application|null=null,dead=false,cleanup=()=>{}
 const release=()=>{if(dead)return;dead=true;cleanup();app?.destroy(true,{children:true,texture:false,textureSource:false});for(const t of digitalFrames.values())t.destroy(true);for(const t of frames.values())t.destroy(false);for(const t of textures.values())t.destroy(true);kernel.dispose()}
 signal.addEventListener("abort",release,{once:true})
 try{
  const canDrive=driveAllowed(opt.id),vehicleAtlas="/vehicle-v66/front-rear-v6-alpha-v2.png",sideMaster="/vehicle-v66/side-v9-master.webp",wheelMaster="/vehicle-v66/wheel-master.webp"
  const sources=[...new Set([...all.flatMap(v=>[v.idle.src,v.move.src]),...(canDrive?[vehicleAtlas,sideMaster,wheelMaster]:[])])]
  actorArtCache.nextGeneration()
  await Promise.all(sources.map(async src=>{const img=await actorArtCache.acquire(src) as HTMLImageElement;if(!dead){images.set(src,img);textures.set(src,Texture.from(img,true))}}))
  // Optional 6.7 art: failure preserves the already-loaded 6.6 assets.
  const optional=opt.cat?outdoorV67Spec(opt.cat):null
  if(optional&&!dead&&!signal.aborted){try{const img=await actorArtCache.acquire(optional.src) as HTMLImageElement;if(!dead&&!signal.aborted){images.set(optional.src,img);textures.set(optional.src,Texture.from(img,true))}}catch{/* Keep the previous verified artwork. */}}
  if(dead||signal.aborted){release();return release}
  const pixi=new Application();await pixi.init({width:Math.max(1,host.clientWidth),height:Math.max(1,host.clientHeight),backgroundAlpha:0,antialias:false,preference:"webgl",resolution:Math.min(3,Math.max(1,window.devicePixelRatio||1)),autoDensity:true});if(dead||signal.aborted){pixi.destroy(true);return release}app=pixi;host.appendChild(pixi.canvas);pixi.canvas.style.cssText="display:block;width:100%;height:100%;pointer-events:none";pixi.ticker.maxFPS=30
  const world=new Container({sortableChildren:true});pixi.stage.addChild(world)
  function frame(spec:Atlas,index:number){const key=spec.src+":"+index;let t=frames.get(key);if(!t){const base=textures.get(spec.src)!;t=new Texture({source:base.source,frame:new Rectangle(index%spec.cols*spec.cell[0],Math.floor(index/spec.cols)*spec.cell[1],spec.cell[0],spec.cell[1])});frames.set(key,t)}return t}
  const hero=new Sprite(frame(heroArt.rear.idle,0)),cat=catArt?new Sprite(frame(catArt.rear.idle,0)):null;const groups=[new Container({sortableChildren:true}),new Container({sortableChildren:true})];groups[0].addChild(hero);if(cat)groups[1].addChild(cat);world.addChild(...groups)
  const occluders=foreground.scenes.find(s=>s.id===opt.id)?.occluders??[],masks=[new Graphics(),new Graphics()],maskKeys=["",""];world.addChild(...masks)
  // Inverse masks expose the *original* graded DOM painting behind actors.
  // No duplicated texture, grade mismatch, or change in valid ground. Each actor has its own depth.
  function occlude(at:number,point:WalkPoint){const active=occluders.filter(o=>point.y<o.depthY*ART_HEIGHT),key=active.map(o=>o.id).join("|");groups[at].zIndex=point.y;if(key===maskKeys[at])return;maskKeys[at]=key;const graphic=masks[at];graphic.clear();for(const o of active)graphic.poly(o.polygon.flatMap(([x,y])=>[x*ART_WIDTH,y*ART_HEIGHT])).fill(0xffffff);groups[at].setMask({mask:active.length?graphic:null,inverse:true});host.dataset[at===0?"heroOccluders":"catOccluders"]=key}

  const vehicle=canDrive?new Sprite():null,vehicleGroup=new Container({sortableChildren:true})
  if(vehicle){vehicleGroup.addChild(vehicle);world.addChild(vehicleGroup)}
  const wheelCanvas=document.createElement("canvas");wheelCanvas.width=550;wheelCanvas.height=550
  const wheelCtx=wheelCanvas.getContext("2d")!,wheelTexture=canDrive?Texture.from(wheelCanvas):null
  let wheelAngle=0,vehicleBlend=0,lastWheelKey="",parking=parkPoint(opt.id),mode:"walk"|"approach"|"ready"|"mount"|"ride"|"dismount"="walk"
  const vehicleFrames=new Map<number,Texture>()
  function vehicleFrame(index:number){let tex=vehicleFrames.get(index);if(!tex){tex=new Texture({source:textures.get(vehicleAtlas)!.source,frame:new Rectangle(index%2*627,Math.floor(index/2)*627,627,627)});vehicleFrames.set(index,tex)}return tex}
  const radial=document.createElement("canvas");radial.width=64;radial.height=64;const ctx=radial.getContext("2d")!;const grd=ctx.createRadialGradient(32,32,0,32,32,32);for(const [i,a] of [[0,1],[.46,.7],[.79,.22],[1,0]])grd.addColorStop(i,"rgba(255,255,255,"+a+")");ctx.fillStyle=grd;ctx.fillRect(0,0,64,64);const shadowTex=Texture.from(radial),shadows=[0,1,2,3].map((_)=>{const spr=new Sprite(shadowTex);spr.anchor.set(.5);groups[Math.floor(_/2)].addChild(spr);return spr})
  const media=matchMedia("(prefers-reduced-motion: reduce)"),conf=shadowCfg.scenes.find(s=>s.id===opt.id)
  let heroPos={...kernel.spawn},catPos={...kernel.catSpawn},catMoving=false,trail=[{...catPos},{...heroPos}],path:WalkPoint[]=[],heroFacing:WalkFacing="rear",catFacing:WalkFacing="rear",elapsed=0,worldElapsed=0,idleMs=0,lastFoot=-1,cover=sceneCover(host.clientWidth,host.clientHeight,getOptions().vertical),running=true
  const sounds=new Map<string,Howl>()
  const portals=walkPortals(opt.id);let pendingPortal:typeof portals[number]|null=null;let pace=30
  function setPace(moving:boolean){const next=moving&&mode!=="ride"?60:30;if(pace!==next){pace=next;pixi.ticker.maxFPS=next;host.dataset.targetFps=String(next)}}
  host.dataset.targetFps="30"
 const direction=(f:WalkFacing)=>f==="left"||f==="right"?"side":f
  // Single alpha-matched body. Code-form derives from the approved current atlas
  // frame rather than a second cat or a new silhouette. Glyphs are decorative.
  function digitalTexture(spec:Atlas,index:number){const key=spec.src+":"+index;let found=digitalFrames.get(key);if(found)return found;const image=images.get(spec.src);if(!image)return frame(spec,index)
   const c=document.createElement("canvas"),[w,h]=spec.cell;c.width=w;c.height=h;const ctx=c.getContext("2d")!;ctx.drawImage(image,index%spec.cols*w,Math.floor(index/spec.cols)*h,w,h,0,0,w,h)
   ctx.globalCompositeOperation="source-in";ctx.fillStyle="#123b62";ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation="source-atop"
   const band=Math.max(2,Math.round(h/48));for(let y=0;y<h;y+=band*3){ctx.fillStyle="#67d8f6";ctx.fillRect(0,y,w,band)}
   const f=Math.max(7,Math.round(h/16));ctx.font="bold "+f+"px monospace";ctx.fillStyle="#c8faff";for(let y=f;y<h;y+=f+2)ctx.fillText((y%2?"01 10 01 11 ":"10 01 00 11 ").repeat(4),1,y)
   found=Texture.from(c);digitalFrames.set(key,found);return found
  }
  function pose(sprite:Sprite,set:ArtSet,f:WalkFacing,point:WalkPoint,target:number,move:boolean,lift=0,isCat=false){
   let state=set[direction(f)][move?"move":"idle"];const seq=isCat?state.frames??[0]:move?state.walk??[0]:state.idle??[0];let i=!isCat&&move&&animate()?strideFrame(seq,state.idle??[],elapsed):seq[animate()?Math.floor(elapsed/(isCat?180:500))%seq.length:0]
   let code=false,action=null
   if(isCat&&opt.cat){
    code=opt.cat==="motuan"&&animate()&&worldElapsed%14000>=10800&&worldElapsed%14000<12600
    action=outdoorAction({id:opt.cat,elapsedMs:worldElapsed,idleMs,facing:f,walkFrame:i,angelWingFrame:i,isMoving:move,motion:animate(),visible:!document.hidden,codeForm:code})
    if(action){state=action.kind==="blink"&&opt.cat!=="ruanruan"?set.front.idle:set.side.idle;i=action.frame}
    else if(!move&&(f==="left"||f==="right")&&opt.cat!=="ruanruan")i=2
    const overlay=outdoorV67Frame({id:opt.cat,facing:f,elapsedMs:worldElapsed,idleMs,isMoving:move,motion:animate(),visible:!document.hidden,codeForm:code,available:!!optional&&textures.has(optional.src)})
    if(overlay){state=overlay.spec;i=overlay.frame}
    mark("catFacing",f);mark("catAction",code?"code":overlay?.kind??action?.kind??(move?"move":"idle"));mark("catArtVersion",overlay?"v2":"v1")
   }
   sprite.texture=code?digitalTexture(state,i):frame(state,i);sprite.anchor.set(state.anchor[0],state.anchor[1]);sprite.position.set(point.x,point.y-lift);const k=target/state.height*kernel!.scale(point);sprite.scale.set(f==="left"?-k:k,k);sprite.zIndex=point.y+.01
  }
  function shadow(at:number,actor:string,point:WalkPoint,lift:number){const shapes=groundShadow({actor,foot:point,scale:kernel!.scale(point),cover:kernel!.geometry.weather,phase:sceneClockPhase(getOptions().hour),weather:getOptions().weather===2?"rain":getOptions().weather===4?"snow":"unknown",authoredCast:conf?.authoredCast,hovering:actor==="ruanruan",lift});for(let i=0;i<2;i++){const s=shadows[at*2+i],v=shapes[i];s.visible=!!v;if(v){s.position.set(v.cx,v.cy);s.width=v.rx*2;s.height=v.ry*2;s.rotation=v.angle;s.tint=(v.color[0]<<16)|(v.color[1]<<8)|v.color[2];s.alpha=v.alpha;s.zIndex=point.y-.02-i*.01}}}
  const animate=()=>getOptions().motion&&!media.matches&&!document.hidden
  // Avoid triggering DOM observers/style work on unchanged idle values.
  function mark(key:string,value:string){if(host.dataset[key]!==value)host.dataset[key]=value}
  function render(){const step=path.length>0&&animate();hero.visible=mode!=="ride";pose(hero,heroArt,heroFacing,heroPos,174,step);shadow(0,"hero",heroPos,0);occlude(0,heroPos);if(mode==="ride"){shadows[0].visible=false;shadows[1].visible=false}
   if(vehicle&&parking){const riding=mode==="ride",pos=riding?heroPos:parking,scale=kernel!.scale(pos),f=riding?heroFacing:"rear";vehicleGroup.zIndex=pos.y;vehicle.position.set(pos.x,pos.y);vehicle.zIndex=pos.y+.02
    if(riding&&(f==="left"||f==="right")){const k=f+":"+wheelAngle.toFixed(2);if(lastWheelKey!==k){drawSide(wheelCtx,images.get(sideMaster)!,images.get(wheelMaster)!,f,wheelAngle);wheelTexture!.source.update();lastWheelKey=k}vehicle.texture=wheelTexture!;vehicle.anchor.set(.5,494/550);vehicle.scale.set(vehicleSideScale(vehicleBlend)*scale)}
    else {const n=riding?(f==="front"?1:3):2;vehicle.texture=vehicleFrame(n);vehicle.anchor.set([355,272,346,255][n]/627,[620,620,622,622][n]/627);vehicle.scale.set(vehicleFrontScale(vehicleBlend)*scale)}
    mark("vehicleMode",mode);mark("vehicleX",String(pos.x));mark("vehicleY",String(pos.y));mark("wheelAngle",String(wheelAngle))
   }if(cat&&catArt&&opt.cat){const lift=opt.cat==="ruanruan"?28*kernel!.scale(catPos):0;pose(cat,catArt,catFacing,catPos,54,catMoving&&animate(),lift,true);shadow(1,opt.cat,catPos,lift);occlude(1,catPos)}else{shadows[2].visible=false;shadows[3].visible=false}mark("heroX",String(heroPos.x));mark("heroY",String(heroPos.y));mark("facing",heroFacing);mark("walking",path.length?"true":"false");mark("valid",String(kernel!.valid(heroPos)&&(!cat||kernel!.valid(catPos))));mark("cat",opt.cat??"")}
  function resize(){cover=sceneCover(host.clientWidth,host.clientHeight,getOptions().vertical);if(!cover)return;pixi.renderer.resize(host.clientWidth,host.clientHeight);world.scale.set(cover.scale);world.position.set(cover.left,cover.top);render();if(!animate())pixi.render()}
  const observer=new ResizeObserver(resize);observer.observe(host);resize()
  function follow(dt=16,instant=false){if(!cat)return;const target=companionLag(trail,catPos,kernel!.valid,mode==="ride"?96:72);if(instant||!animate()){catFacing=walkFacing(catFacing,target.x-catPos.x,target.y-catPos.y);catPos=target;catMoving=false;return}const speed=mode==="ride"?.92:.44,next=advanceCompanion(catPos,target,catFacing,dt,kernel!.valid,speed);catPos=next.point;catFacing=next.facing;catMoving=next.moving;if(!next.moving&&!next.arrived){const route=kernel!.path(catPos,target);if(route?.length){const stepped=advanceWalk(catPos,route,catFacing,dt*(speed/.36),kernel!.valid);catMoving=stepped.point.x!==catPos.x||stepped.point.y!==catPos.y;catPos=stepped.point;catFacing=stepped.facing}}}
  function foot(){const {sound,volume}=getOptions();if(!sound||volume<=0||!animate())return
   const phase=Math.floor(elapsed/(WALK_CYCLE_MS/2));if(phase===lastFoot)return;lastFoot=phase
   const indoor=kernel!.geometry.weather==="indoor"||kernel!.geometry.weather==="covered",female=opt.suit===9
   const surface=indoor?"tile":!female&&["naritasan-park","naritasan-main-hall"].includes(opt.id)?"stone":"asphalt"
   const key=female?surface+"-"+(phase%2?"b":"a"):"male-"+surface;let clip=sounds.get(key)
   if(!clip){clip=female?new Howl({src:["/walker-art/loafer-"+key+".mp3"],volume:0}):new Howl({src:["/walker-art/step-"+surface+"-v1.wav"],sprite:{variant1:[0,170],variant2:[250,170],variant3:[500,170],variant4:[750,170]},volume:0});sounds.set(key,clip)}
   clip.volume(Math.min(.17,volume*.0017));if(female)clip.play();else clip.play("variant"+(phase%4+1))
  }
  pixi.ticker.add(t=>{if(dead||document.hidden||!running||document.querySelector('[aria-modal="true"],dialog[open]'))return;if(animate()){const dt=Math.min(t.deltaMS,80);elapsed+=dt;worldElapsed+=dt;idleMs=path.length||catMoving?0:idleMs+dt;}else idleMs=0;if(path.length){const before=heroPos;const next=advanceWalk(heroPos,path,heroFacing,t.deltaMS*(mode==="ride"?2.1:1),p=>kernel!.valid(p)&&(mode!=="ride"||driveValid(opt.id,p)));heroPos=next.point;if(mode==="ride"&&(next.facing==="left"||next.facing==="right"))wheelAngle=advanceWheel(wheelAngle,Math.hypot(next.point.x-before.x,next.point.y-before.y)*(next.facing==="left"?-1:1),15,true);heroFacing=next.facing;path=next.remaining;trail.push({...heroPos});while(trail.length>200)trail.shift();follow(t.deltaMS);if(path.length&&mode!=="ride")foot();if(!path.length){if(next.rejected)pendingPortal=null;finishVehicleTransition();finishPortal()}}else follow(t.deltaMS);vehicleBlend=animate()?nextVehicleBlend(vehicleBlend,mode==="ride"?1:0,t.deltaMS):(mode==="ride"?1:0);setPace(path.length>0||catMoving);render()})
  const outer=host.closest('.home') as HTMLElement|null
  function announceMode(){host.dispatchEvent(new CustomEvent("walker-vehicle-mode",{detail:mode}))}
  function readyVehicle(){mode="ready";announceMode();host.dispatchEvent(new Event("walker-vehicle-ready"));render();pixi.render()}
  function finishVehicleTransition(){if(mode==="approach")readyVehicle();else if(mode==="mount"){mode="ride";heroPos={...parking!};trail=[{...catPos},{...heroPos}];announceMode()}else if(mode==="dismount"){mode="walk";announceMode()}}
  function finishPortal(){
   const target=pendingPortal;pendingPortal=null
   if(target&&Math.hypot(heroPos.x-target.point.x,heroPos.y-target.point.y)<1&&!dead&&!document.hidden){
    host.dispatchEvent(new CustomEvent("walker-portal-arrive",{detail:target.target}))
   }
  }
  function walkPortal(target:string){
   if(mode!=="walk"||dead||!running)return false
   const portal=portals.find(p=>p.target===target);if(!portal)return false
   const next=kernel!.path(heroPos,portal.point);if(!next)return false
   pendingPortal=portal;if(!path.length){elapsed=0;lastFoot=-1}idleMs=0;path=next
   if(!path.length){finishPortal();return true}
   setPace(animate());snap();return true
  }
  function portalCommand(e:Event){walkPortal((e as CustomEvent).detail)}
  function snap(){if(!animate()&&path.length){const dest=path.at(-1)!;heroFacing=walkFacing(heroFacing,dest.x-heroPos.x,dest.y-heroPos.y);trail=[...trail,...path];heroPos={...dest};path=[];follow(0,true);finishVehicleTransition();finishPortal();setPace(false);render();pixi.render()}}
  function approach(){if(!parking||mode==="ride"||mode==="mount"||mode==="dismount")return;pendingPortal=null;const target={x:parking.x-60,y:parking.y};const next=kernel!.path(heroPos,target);if(!next)return;path=next;mode="approach";announceMode();if(!path.length)readyVehicle();else snap()}
  function vehicleCommand(e:Event){if(!parking)return;const cmd=(e as CustomEvent).detail;
   if(cmd==="approach")approach()
   else if(cmd==="ride"&&mode==="ready"&&driveValid(opt.id,parking)&&kernel!.valid(parking)){const next=kernel!.path(heroPos,parking);if(!next)return;mode="mount";announceMode();path=next;if(!path.length)finishVehicleTransition();else snap()}
   else if(cmd==="park"&&mode==="ride"){const adjacent=[-100,100,-75,75,-50,50].map(dx=>({x:heroPos.x+dx,y:heroPos.y})).find(p=>kernel!.valid(p)&&kernel!.path(heroPos,p)!==null);if(!adjacent)return;parking={...heroPos};path=kernel!.path(heroPos,adjacent)!;mode="dismount";announceMode();if(!path.length)finishVehicleTransition();else snap()}
   else if(cmd==="cancel"&&mode!=="ride"){mode="walk";announceMode();path=[]}
   render();pixi.render()
  }
  function tap(e:PointerEvent){if(mode==="mount"||mode==="dismount")return;if(e.button!==0||!cover||dead||!running||document.querySelector('[aria-modal="true"],dialog[open]'))return;const target=e.target as Element;if(target.closest('button,a,input,textarea,select,details,dialog,[role="dialog"],nav,.top,.scene,.controls,.shade,.mouMusic'))return;const b=host.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)return;const p={x:(e.clientX-b.left-cover.left)/cover.scale,y:(e.clientY-b.top-cover.top)/cover.scale};if(parking&&mode!=="ride"&&Math.abs(p.x-parking.x)<65*kernel!.scale(parking)&&p.y>=parking.y-160*kernel!.scale(parking)&&p.y<=parking.y+12){approach();return}
   const portal=mode==="walk"?portals.find(exit=>Math.hypot(exit.point.x-p.x,exit.point.y-p.y)<28):undefined;if(portal&&walkPortal(portal.target))return;
   const next=mode==="ride"?driveRoute(opt.id,heroPos,p,kernel!.valid):kernel!.path(heroPos,p);if(!next){host.dataset.rejected=String(Number(host.dataset.rejected??0)+1);return}pendingPortal=null;if(!path.length){lastFoot=-1;elapsed=0}idleMs=0;if(mode==="approach"||mode==="ready"){mode="walk";announceMode()}path=next;setPace(path.length>0&&animate());snap()}
  function syncMotion(){running=!document.hidden;if(!animate()){pendingPortal=null;setPace(false);if(mode==="mount"||mode==="dismount"||mode==="approach"){if(document.hidden){path=[];mode="walk";announceMode()}else snap()}else path=[];idleMs=0;pixi.ticker.stop();for(const clip of sounds.values())clip.stop();render();pixi.render()}else if(!pixi.ticker.started){pixi.ticker.start();render();pixi.render()}}
  outer?.addEventListener("pointerup",tap);document.addEventListener("visibilitychange",syncMotion);media.addEventListener("change",syncMotion);host.addEventListener("walker-options",syncMotion);host.addEventListener("walker-vehicle-command",vehicleCommand);host.addEventListener("walker-portal-command",portalCommand);syncMotion();render();pixi.render();host.dataset.walkerReady="true"
  cleanup=()=>{observer.disconnect();outer?.removeEventListener("pointerup",tap);document.removeEventListener("visibilitychange",syncMotion);media.removeEventListener("change",syncMotion);host.removeEventListener("walker-options",syncMotion);host.removeEventListener("walker-vehicle-command",vehicleCommand);host.removeEventListener("walker-portal-command",portalCommand);for(const tex of vehicleFrames.values())tex.destroy(false);wheelTexture?.destroy(true);for(const clip of sounds.values())clip.unload();shadowTex.destroy(true);host.replaceChildren()};return release
 }catch(e){release();throw e}
}
