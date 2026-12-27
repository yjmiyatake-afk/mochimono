const key='mochimono-'+self.registration.scope+'-1';
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./app.js','./icon.png','./app.webmanifest'])).then(()=>self.skipWaiting()));
self.onactivate=e=>e.waitUntil(self.clients.claim());
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>{try{let r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r}catch{return await c.match(e.request,{ignoreSearch:true})||Response.error()}}))}
