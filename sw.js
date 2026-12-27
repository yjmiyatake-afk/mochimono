const prefix='mochimono-'+self.registration.scope+'-'
const key=prefix+'4'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(key)
 await c.addAll(['./','./index.html','./app.js?v=4','./icon.png','./app.webmanifest'].map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const n of await caches.keys())if(n.startsWith(prefix)&&n!==key)await caches.delete(n)
 await self.clients.claim()
})())
self.onfetch=e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)){
  e.respondWith(fetch(e.request).catch(async()=>await caches.match(e.request,{cacheName:key,ignoreSearch:true})||Response.error()))
 }
}
