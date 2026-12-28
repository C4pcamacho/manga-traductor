const CACHE='manga-v35';
const FILES=['./','index.html','styles.css','manga.css','auto.css','polish.css','app.js','tema.css','ia.js','crear.html','crear.css','crear.js','nexo-worker.js','nexo.py','manga-engine.js','manga-worker.js','local.js','auto.js','fx.js','fx.css','opciones.js','opciones.css','avatar.jpg','color.js','editor.js','editor.css','manifest.json','icon-192.png','icon-512.png','icon-maskable.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))));
  self.skipWaiting();
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('manga-')&&k!==CACHE).map(k=>caches.delete(k)))));
});
self.addEventListener('fetch',e=>{
  if(e.request.method==='GET'&&/^https:\/\/(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(e.request.url)){
    e.respondWith(caches.open('libs-v1').then(async l=>{
      const hay=await l.match(e.request);if(hay)return hay;
      const r=await fetch(e.request);if(r.ok||r.type==='opaque')l.put(e.request,r.clone());return r;
    }));
    return;
  }
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}
    return r;
  }).catch(()=>caches.match(e.request)));
});
