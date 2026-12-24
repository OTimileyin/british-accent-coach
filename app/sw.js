// VERSION and FILES are filled in by tools/build.js. Everything is saved at install, so the app then runs offline.
const VERSION="dev",FILES=[];
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(VERSION);for(let i=0;i<FILES.length;i+=8)await c.addAll(FILES.slice(i,i+8).map(f=>new Request(f,{cache:"reload"})));await self.skipWaiting()})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!=VERSION)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener("fetch",e=>{if(e.request.method=="GET"&&new URL(e.request.url).origin==location.origin)e.respondWith((async()=>await caches.match(e.request,{ignoreSearch:true})||fetch(e.request))())});
