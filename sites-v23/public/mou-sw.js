const name="mou-art-takeru-monogatari-v62-assets1",files=["/takeru-title.webp","/rourou.webp","/rider.webp","/board-l.webp","/tunic-flap.webp","/closet.webp","/stride.webp","/cats.webp","/gallery.webp","/crouch.webp","/board.webp","/pet.webp","/left.webp","/park.webp","/ride.webp","/workshop.webp","/action.webp","/dawn.webp","/sunset.webp","/midnight.webp",'/takeru.webp','/asanoha.svg','/motuan.webp','/day.webp','/dusk.webp','/kurusu.png','/crest.svg','/takeru-monogatari-192.png','/takeru-monogatari-180.png','/takeru-monogatari-512.png','/reader.html','/reader.js']
// Only exact same-origin public asset paths. Never cache API/profile/private media or navigation.
const readerPaths=["/reader.html","/reader.js"]
function eligible(response,path){
 if(!response||!response.ok||response.redirected)return false
 if(response.url&&response.url!==new URL(path,location.origin).href)return false
 if(/(?:^|,)\s*(?:private|no-store)(?:\s|,|=|$)/i.test(response.headers.get("cache-control")||""))return false
 const type=(response.headers.get("content-type")||"").split(";")[0].trim().toLowerCase()
 return path==="/reader.html"?type==="text/html":path==="/reader.js"?["text/javascript","application/javascript"].includes(type):type.startsWith("image/")
}
async function cached(path){
 try{
  const c=await caches.open(name),r=await c.match(path)
  return eligible(r,path)?r:undefined
 }catch{return undefined}
}
async function remember(path,response){
 if(!eligible(response,path))return
 try{const c=await caches.open(name);await c.put(path,response.clone())}catch{/* Cache is optional. */}
}
async function asset(request,path){
 const hit=await cached(path)
 if(hit)return hit
 const response=await fetch(request,{cache:"reload"})
 await remember(path,response)
 return response
}
async function offlineDocument(){
 const [html,script]=await Promise.all(readerPaths.map(cached))
 if(html&&script)return html
 return new Response("猛物語 6.2 · 当前离线，离线阅读器不可用。请联网重试。 / オフライン。再接続してください。",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}})
}
self.addEventListener("install",e=>e.waitUntil((async()=>{
 for(const path of readerPaths){
  try{await remember(path,await fetch(path,{cache:"reload"}))}catch{/* Retry on a later online request. */}
 }
 await self.skipWaiting()
})()))
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 try{const keys=await caches.keys();await Promise.allSettled(keys.filter(k=>k.startsWith("mou-art-")&&k!==name).map(k=>caches.delete(k)))}catch{/* No cache is required to activate. */}
 await self.clients.claim()
})()))
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=="GET"||url.search)return
 if(files.includes(url.pathname))e.respondWith(asset(e.request,url.pathname))
 else if(e.request.mode==="navigate"&&url.pathname==="/")e.respondWith(fetch(e.request).catch(offlineDocument))
})
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window"}).then(w=>w.length?w[0].focus():self.clients.openWindow("/")))})
