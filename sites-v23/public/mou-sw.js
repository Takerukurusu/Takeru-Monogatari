const name="mou-art-takeru-monogatari-1",files=["/takeru-title.webp","/rourou.webp","/rider.webp","/board-l.webp","/tunic-flap.webp","/closet.webp","/stride.webp","/cats.webp","/gallery.webp","/crouch.webp","/board.webp","/pet.webp","/left.webp","/park.webp","/ride.webp","/workshop.webp","/action.webp","/dawn.webp","/sunset.webp","/midnight.webp",'/takeru.webp','/asanoha.svg','/motuan.webp','/day.webp','/dusk.webp','/kurusu.png','/crest.svg','/takeru-monogatari-192.png','/takeru-monogatari-180.png','/takeru-monogatari-512.png','/reader.html','/reader.js']
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(name);for(const p of files.slice(-2)){const r=await fetch(p);if(r.ok&&!r.redirected)await c.put(p,r)}await self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mou-art-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=="GET")return
 if(files.includes(url.pathname))e.respondWith(caches.open(name).then(async c=>{let r=await c.match(e.request);if(r)return r;r=await fetch(e.request,{cache:"reload"});if(r.ok&&!r.redirected&&r.headers.get("content-type")?.startsWith("image/"))await c.put(e.request,r.clone());return r}))
 else if(e.request.mode==="navigate"&&url.pathname==="/")e.respondWith(fetch(e.request).catch(async()=>await caches.match('/reader.html')||Response.error()))
})
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(w=>w.length?w[0].focus():self.clients.openWindow('/')))})
