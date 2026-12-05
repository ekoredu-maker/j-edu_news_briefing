"use strict";
const CACHE="j-edu-brief-v5";
const ROOT=new URL("./",self.location.href);
const urls=["./","./index.html","./styles.css","./app.js","./pwa.js","./manifest.webmanifest","./icons/icon-192.svg","./icons/icon-512.svg","./data/briefings.json"].map(p=>new URL(p,ROOT).href);
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls.map(url=>new Request(url,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("j-edu-brief-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname))return;
 if(r.mode!=="navigate"&&!urls.includes(u.href))return;
 event.respondWith((async()=>{const c=await caches.open(CACHE);try{
 const response=await fetch(r);
 if(response.ok){await c.put(r,response.clone());return response}
 const cached=await c.match(r);return cached||response;
 }catch(e){return await c.match(r)||(r.mode==="navigate"?await c.match(new URL("./index.html",ROOT).href):null)||new Response("Offline",{status:503});}})());
});
