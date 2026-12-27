// 6.6 approved 17-track, authored by 拾音. Catalog is separate from the user CD player.
// Original private V2 manifest pinned at 01b7ef7d53bb2114972f24c7b1bcfceabf80c09b.
export const SCENE_BGM = [
  {
    "id": "soyora-narita-newtown",
    "title": "買い物日和",
    "src": "/scene-bgm/soyora-narita-newtown-v2.mp3",
    "bpm": 106
  },
  {
    "id": "higashi-narita-platform",
    "title": "時の余白",
    "src": "/scene-bgm/higashi-narita-platform-v2.mp3",
    "bpm": 68
  },
  {
    "id": "terminal1-arrivals",
    "title": "ただいまの光",
    "src": "/scene-bgm/terminal1-arrivals-v2.mp3",
    "bpm": 82
  },
  {
    "id": "naritasan-main-hall",
    "title": "石段の祈り",
    "src": "/scene-bgm/naritasan-main-hall-v2.mp3",
    "bpm": 64
  },
  {
    "id": "keisei-narita-platform",
    "title": "青いレール",
    "src": "/scene-bgm/keisei-narita-platform-v2.mp3",
    "bpm": 96
  },
  {
    "id": "narita-city-hall",
    "title": "小さな手続き 大きな一歩",
    "src": "/scene-bgm/narita-city-hall-v2.mp3",
    "bpm": 80
  },
  {
    "id": "kozunomori-station-plaza",
    "title": "杜の風",
    "src": "/scene-bgm/kozunomori-station-plaza-v2.mp3",
    "bpm": 90
  },
  {
    "id": "naritasan-park",
    "title": "竜智の水面",
    "src": "/scene-bgm/naritasan-park-v2.mp3",
    "bpm": 62
  },
  {
    "id": "higashi-narita-entrance",
    "title": "入口の向こう",
    "src": "/scene-bgm/higashi-narita-entrance-v2.mp3",
    "bpm": 72
  },
  {
    "id": "higashi-narita-concourse",
    "title": "古い改札",
    "src": "/scene-bgm/higashi-narita-concourse-v2.mp3",
    "bpm": 66
  },
  {
    "id": "higashi-narita-link-corridor",
    "title": "地下の残響",
    "src": "/scene-bgm/higashi-narita-link-corridor-v2.mp3",
    "bpm": 64
  },
  {
    "id": "narita-airport-t1-observation",
    "title": "空の向こうへ",
    "src": "/scene-bgm/narita-airport-t1-observation-v2.mp3",
    "bpm": 86
  },
  {
    "id": "original-dawn-residential",
    "title": "朝の住宅街",
    "src": "/scene-bgm/original-dawn-residential-v2.mp3",
    "bpm": 76
  },
  {
    "id": "original-day-runway",
    "title": "青空の滑走路",
    "src": "/scene-bgm/original-day-runway-v2.mp3",
    "bpm": 94
  },
  {
    "id": "original-sunset-jr",
    "title": "夕映えの駅前",
    "src": "/scene-bgm/original-sunset-jr-v2.mp3",
    "bpm": 86
  },
  {
    "id": "original-dusk-convenience",
    "title": "夜の買い物",
    "src": "/scene-bgm/original-dusk-convenience-v2.mp3",
    "bpm": 92
  },
  {
    "id": "original-midnight-omotesando",
    "title": "参道の星",
    "src": "/scene-bgm/original-midnight-omotesando-v2.mp3",
    "bpm": 60
  }
] as const
export type SceneBgmId=(typeof SCENE_BGM)[number]["id"]
export const SCENE_BGM_VOLUME=.24
const legacyIds=["original-dawn-residential","original-day-runway","original-sunset-jr","original-dusk-convenience","original-midnight-omotesando"] as const
export function sceneBgmForLegacyLocation(location:number){return Number.isInteger(location)&&location>=1&&location<=5?legacyIds[location-1]:null}
export function sceneBgmTrack(id:unknown){return SCENE_BGM.find(t=>t.id===id)??null}
export type SceneBgmStatus="off"|"waiting"|"loading"|"playing"|"paused"|"error"
type AudioEvent="play"|"pause"|"error"|"load-error"
export type SceneBgmHandle={start:()=>void;pause:()=>void;dispose:()=>void;playing:()=>boolean;fadeOut?:(finish:()=>void)=>void}
type Factory=(track:(typeof SCENE_BGM)[number],notify:(event:AudioEvent)=>void)=>SceneBgmHandle
// Each scene owns one lazily created handle. The record controller is independent.
// Block before CD loading, not just after playback. Keep same-scene position
// when blocked, never keep an old scene loaded, never globally stop audio.
export class SceneBgmController {
 private enabled=false
 private visible=true
 private recordBusy=false
 private selected:ReturnType<typeof sceneBgmTrack>=null
 private handle:SceneBgmHandle|null=null
 private handleTrack:SceneBgmId|null=null
 private retiring:SceneBgmHandle|null=null
 private generation=0
 private started=false
 private interrupted=false
 private failed=false
 private retryUsed=false
 status:SceneBgmStatus="off"
 private readonly make:Factory
 private readonly onChange:(s:SceneBgmStatus)=>void
 constructor(make:Factory,onChange:(s:SceneBgmStatus)=>void=()=>{}){this.make=make;this.onChange=onChange}
 private emit(s:SceneBgmStatus){if(this.status!==s){this.status=s;this.onChange(s)}}
 private eligible(){return this.enabled&&this.visible&&!this.recordBusy&&!!this.selected}
 private clearRetiring(){const old=this.retiring;this.retiring=null;try{old?.dispose()}catch{}}
 private release(){this.clearRetiring();this.generation++;const h=this.handle;this.handle=null;this.handleTrack=null;this.started=false;try{h?.dispose()}catch{}}
 private pause(){if(this.started){this.started=false;try{this.handle?.pause()}catch{}}}
 setScene(id:unknown){
  const next=sceneBgmTrack(id);if(next?.id===this.selected?.id)return
  const old=this.handle,canFade=!!next&&this.eligible()&&this.started&&this.status==="playing"&&old?.fadeOut
  this.selected=next;this.failed=false;this.interrupted=false;this.retryUsed=false
  // Fade one old scene to silence before advancing to the latest selection.
  // A CD or visibility interruption below cancels this retire immediately.
  if(this.retiring){this.sync();return}
  if(canFade&&old){
   this.generation++;this.handle=null;this.handleTrack=null;this.started=false;this.retiring=old
   try{old.fadeOut?.(()=>{if(this.retiring!==old)return;this.clearRetiring();this.sync()})}catch{this.clearRetiring()}
  }else this.release()
  this.sync()
 }
 setEnabled(enabled:boolean){if(!enabled){this.enabled=false;this.failed=false;this.interrupted=false;this.retryUsed=false;this.release();this.emit("off");return}this.enabled=true;this.failed=false;this.interrupted=false;this.retryUsed=false;this.sync()}
 setRecordBusy(busy:boolean){if(this.recordBusy===busy)return;this.recordBusy=busy;if(!busy)this.interrupted=false;this.sync()}
 setVisible(visible:boolean){if(this.visible===visible)return;this.visible=visible;if(visible)this.interrupted=false;this.sync()}
 private sync(){
  if(!this.enabled){this.release();this.emit("off");return}
  if(!this.selected){this.release();this.emit("waiting");return}
  if(!this.eligible()){this.clearRetiring();this.pause();this.emit("paused");return}
  if(this.retiring){this.emit("loading");return}
  if(this.failed){this.emit("error");return}
  if(this.interrupted){this.emit("paused");return}
  if(this.started)return
  if(!this.handle||this.handleTrack!==this.selected.id){
   this.release();const gen=this.generation,track=this.selected
   try{this.handle=this.make(track,event=>this.onEvent(gen,event));this.handleTrack=track.id}
   catch{this.failed=true;this.emit("error");return}
  }
  this.started=true;this.emit("loading")
  try{this.handle.start()}catch{this.started=false;this.failed=true;this.release();this.emit("error")}
 }
 private onEvent(gen:number,event:AudioEvent){
  if(gen!==this.generation||!this.handle)return
  if(event==="play"){if(!this.eligible()||!this.started){try{this.handle.pause()}catch{};return}this.emit("playing");return}
  if(event==="pause"){if(this.started&&this.eligible()&&this.status==="playing"&&!this.handle.playing()){this.started=false;this.interrupted=true;this.emit("paused")}return}
  if(event==="load-error"&&this.started&&this.eligible()&&!this.retryUsed){this.retryUsed=true;this.release();this.sync();return}
  if(this.started&&this.eligible()){this.started=false;this.failed=true;this.release();this.emit("error")}
 }
 dispose(){this.enabled=false;this.release();this.status="off"}
}
