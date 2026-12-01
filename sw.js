/* Toquebook: the app moved to /v3/ (it has its own offline cache in /v3/sw.js).
   This worker only replaces the old 2.x worker: it removes the old caches and keeps the small start page offline. */
const V="bb-v49";
const SHELL=["./","index.html","icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("bb-")&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const req=e.request; if(req.method!=="GET"||req.mode!=="navigate")return;
  const url=new URL(req.url); if(url.origin!==self.location.origin||url.pathname.startsWith("/v3/"))return;
  e.respondWith(fetch(req).catch(()=>caches.match("index.html")));
});
