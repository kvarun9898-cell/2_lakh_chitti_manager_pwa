'use strict';
const SCOPE=self.registration.scope;
const PREFIX='chitti-fork-shell:'+SCOPE+':';
const CACHE=PREFIX+'20270101-v3';
const LEGACY='2l-chitti-v1';
const ASSETS=['./','./index.html','./styles.css','./model.js','./app.js','./manifest.json','./icon-192.png','./icon-512.png'];
const ASSET_URLS=new Set(ASSETS.map(a=>new URL(a,SCOPE).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  // Cache Storage is shared across all repositories on the same GitHub Pages domain.
  // Remove only legacy shell entries within this app's own scope; preserve other apps.
  if(keys.includes(LEGACY)){const old=await caches.open(LEGACY);const entries=await old.keys();await Promise.all(entries.filter(req=>req.url.startsWith(SCOPE)).map(req=>old.delete(req)));}
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;
  const url=new URL(request.url);if(!url.href.startsWith(SCOPE))return;
  const navigation=request.mode==='navigate';if(!navigation&&!ASSET_URLS.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{const response=await fetch(request);if(response.ok){try{await cache.put(request,response.clone());}catch{}return response;}const previous=await cache.match(request);return previous||response;}
    catch(error){return (await cache.match(request))||(navigation?await cache.match('./index.html'):undefined)||Promise.reject(error);}
  })());
});
