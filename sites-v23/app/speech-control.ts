export type Recognition={lang:string;interimResults:boolean;continuous:boolean;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onend:(()=>void)|null;onerror:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void}
type End="end"|"error"|"timeout"|"cancel"
type Events={listening:(value:boolean)=>void;text:(value:string)=>void;finished:(reason:End)=>void}
type Clock={set:(f:()=>void,ms:number)=>number;clear:(id:number)=>void}
type Session={rec:Recognition;timer:number|null;stopping:boolean}
export function prefersKeyboardDictation(nav: {userAgent:string;maxTouchPoints?:number}):boolean{
 return /iPhone|iPad|iPod/i.test(nav.userAgent)||(/Macintosh/i.test(nav.userAgent)&&Number(nav.maxTouchPoints)>1)
}
export function createSpeechSession(events: Events, clock: Clock, timeoutMs=15000){
 let active: Session|null=null
 function finish(session:Session, reason:End, abort:boolean, notify=true){
  if(active!==session)return
  active=null
  if(session.timer!==null)clock.clear(session.timer)
  const rec=session.rec
  rec.onresult=null;rec.onend=null;rec.onerror=null
  if(abort)try{rec.abort()}catch{}
  if(notify){events.listening(false);events.finished(reason)}
 }
 function start(Ctor:new()=>Recognition,lang:string){
  if(active)return false
  let rec:Recognition
  try{rec=new Ctor()}catch{events.finished("error");return false}
  const session:Session={rec,timer:null,stopping:false};active=session
  try{
   rec.lang=lang;rec.interimResults=false;rec.continuous=false
   rec.onresult=e=>{if(active!==session)return;const value=e.results[0]?.[0]?.transcript?.slice(0,400)??"";if(value)events.text(value)}
   rec.onend=()=>finish(session,"end",false)
   rec.onerror=()=>finish(session,"error",true)
   events.listening(true)
   session.timer=clock.set(()=>finish(session,"timeout",true),timeoutMs)
   rec.start()
   return active===session
  }catch{finish(session,"error",true);return false}
 }
 function stop(){
  const session=active
  if(!session||session.stopping)return
  session.stopping=true
  if(session.timer!==null)clock.clear(session.timer)
  session.timer=clock.set(()=>finish(session,"timeout",true),1500)
  try{session.rec.stop()}catch{finish(session,"error",true)}
 }
 return {start,stop,cancel:(notify=true)=>{if(active)finish(active,"cancel",true,notify)},isActive:()=>active!==null}
}
