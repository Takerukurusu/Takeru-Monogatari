import {Howl} from "howler"
import {SCENE_BGM_VOLUME,type SceneBgmHandle,SCENE_BGM} from "./scene-bgm"
// Dedicated low-level scene channel; record audio is never touched.
// Loading is explicit; a scene suppressed during download cannot queue a play.
export function makeSceneBgm(track:(typeof SCENE_BGM)[number],notify:(event:"play"|"pause"|"error"|"load-error")=>void):SceneBgmHandle{
 let desired=false,disposed=false,id:number|undefined,starting=false,retireTimer:ReturnType<typeof setTimeout>|null=null
 const begin=()=>{
  if(!desired||disposed||starting||clip.state()!=="loaded")return
  if(id!==undefined&&clip.playing(id)){notify("play");return}
  starting=true
  try{clip.volume(0);id=id===undefined?clip.play():clip.play(id)}catch{starting=false;notify("error")}
 }
 const clip=new Howl({src:[track.src],format:["mp3"],html5:true,preload:false,volume:0,loop:true,
  onload:begin,
  onplay:(playingId)=>{starting=false;if(disposed||!desired){clip.volume(0,playingId);clip.pause(playingId);return}id=playingId;clip.fade(0,SCENE_BGM_VOLUME,170,playingId);notify("play")},
  onpause:(pausedId)=>{if(!disposed&&id===pausedId&&!clip.playing(pausedId))notify("pause")},
  onloaderror:()=>{starting=false;if(desired&&!disposed)notify("load-error")},
  onplayerror:()=>{starting=false;if(desired&&!disposed)notify("error")}
 })
 return {
  start(){if(disposed)return;desired=true;if(clip.state()==="loaded")begin();else if(clip.state()!=="loading")clip.load()},
  pause(){desired=false;starting=false;if(id!==undefined){clip.volume(0,id);clip.pause(id)}},
  playing(){return id!==undefined&&clip.playing(id)},
  fadeOut(finish){
   desired=false;starting=false
   if(id===undefined||!clip.playing(id)){finish();return}
   const active=id,level=clip.volume(active)
   clip.fade(typeof level==="number"?level:SCENE_BGM_VOLUME,0,120,active)
   retireTimer=setTimeout(()=>{retireTimer=null;if(disposed)return;clip.volume(0,active);clip.pause(active);finish()},150)
  },
  dispose(){if(disposed)return;disposed=true;desired=false;if(retireTimer!==null)clearTimeout(retireTimer);clip.unload()}
 }
}
