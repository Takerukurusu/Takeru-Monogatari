import {Container,Sprite,Texture,WebGLRenderer} from "pixi.js"

// The map remains an ordinary image with DOM controls. Render only the weather.
export async function precipitate(canvas:HTMLCanvasElement,snow:boolean,signal:AbortSignal){
 if(signal.aborted)return
 const gl=canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:true,antialias:false})
 if(!gl){canvas.remove();return}
 const renderer=new WebGLRenderer()
 const stage=new Container()
 let timer:number|undefined
 function dispose(){
  window.clearInterval(timer)
  document.removeEventListener("visibilitychange",visibility)
  signal.removeEventListener("abort",dispose)
  stage.destroy({children:true})
  renderer.destroy(false)
  canvas.remove()
 }
 const drops=Array.from({length:32},(_,i)=>{
  const s=stage.addChild(new Sprite(Texture.WHITE))
  s.tint=snow?0xfff8db:0xbadfff
  s.width=snow?2:1;s.height=snow?2:5
  s.alpha=.32+i%4*.09
  return s
 })
 let frame=0
 function draw(){
  try{
   drops.forEach((s,i)=>{
    s.x=(i*83+320+Math.round(snow?4*Math.sin(i+frame/10):-(frame%320)))%320
    s.y=(i*47+frame*(snow?1:6))%244-4
   })
   renderer.render(stage)
   frame++
  }catch{dispose()}
 }
 function visibility(){
  window.clearInterval(timer)
  if(!document.hidden){timer=window.setInterval(draw,80);draw()}
 }
 try{
  await renderer.init({canvas,context:gl,width:320,height:240,backgroundAlpha:0,antialias:false})
 }catch{stage.destroy({children:true});gl.getExtension("WEBGL_lose_context")?.loseContext();canvas.remove();return}
 if(signal.aborted){dispose();return}
 signal.addEventListener("abort",dispose,{once:true})
 document.addEventListener("visibilitychange",visibility)
 visibility()
}
