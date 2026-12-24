// VERSION, FILES are filled in by tools/build.js. Everything is saved at install, so the app then runs offline.
const VERSION="dev",FILES=[];
// Each file is saved on its own and retried, so a dropped connection only costs that file. A later try skips what is already saved.
async function fill(){const c=await caches.open(VERSION),todo=[];for(const f of FILES)if(!await c.match(f))todo.push(f);
  await Promise.all(Array.from({length:4},async()=>{for(let f;f=todo.shift();)for(let i=0;;i++)try{const r=await fetch(f,{cache:"no-cache"});if(!r.ok)throw Error(f+" "+r.status);await c.put(f,r);break}catch(e){if(i>4)throw e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}))}
self.addEventListener("install",e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!=VERSION)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener("fetch",e=>{if(e.request.method=="GET"&&new URL(e.request.url).origin==location.origin)e.respondWith((async()=>await caches.match(e.request,{ignoreSearch:true})||fetch(e.request))())});
