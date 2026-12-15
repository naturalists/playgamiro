const V="pg-v14",PRE=["/css/style.css","/js/site.js","/js/log.js","/js/ads.js","/games.json","/img/logo.svg","/fonts/orbitron-700.woff2","/fonts/orbitron-900.woff2"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!="GET"||u.origin!=location.origin||r.headers.has("range"))return;
 e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:r.mode=="navigate"});
  const net=fetch(r).then(res=>{if(res.ok&&res.type=="basic"&&!res.redirected)c.put(r,res.clone());return res}).catch(()=>hit||(r.mode=="navigate"?c.match("/"):Response.error()));
  return hit||net}))});
