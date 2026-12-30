const CACHE='asobi-lab-v3';
const urls=['./','./index.html','./lab.css?v=1','./home.js?v=3','../home-status.js?v=lab1',
 './play.html?mix','./play.html?flow','./play.css?v=2','./play.js?v=3','./mix.js?v=3','./prism.js?v=1','./flow.js?v=1'
].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
  await cache.put(new URL('installed',self.registration.scope),new Response(String(Date.now())));
 }catch(error){
  await caches.delete(CACHE);
  throw error;
 }
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(/^asobi-lab-v\d+$/.test(key)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!urls.includes(r.url))return;
 e.respondWith(caches.match(r,{cacheName:CACHE}).then(hit=>hit||fetch(r)));
});
