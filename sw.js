const key='florilegium-gift-f877957f-pages';
const resources=["./", "./assets/models/atelier.glb", "./assets/textures/icon.svg", "./cadou.bin", "./index.html", "./manifest.webmanifest", "./src/album.js", "./src/audio/player.js", "./src/engine/studio.js", "./src/interactions/discs.js", "./src/interactions/library.js", "./src/interactions/page-layout.js", "./src/interactions/paper.js", "./src/interactions/photographs.js", "./src/main.js?v=3de504aa", "./src/rendering/engraving.js", "./src/rendering/prints.js", "./src/shaders/cinema.js", "./src/ui/style.css?v=3de504aa", "./vendor/BufferGeometryUtils.js", "./vendor/GLTFLoader.js", "./vendor/LICENSE", "./vendor/RoomEnvironment.js", "./vendor/three.module.min.js", "./amintiri.html", "./amintiri.bin", "./src/main.js?v=f877957f", "./src/album.js?v=f877957f", "./src/ui/style.css?v=f877957f"];
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(resources)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('florilegium-gift-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==location.origin)return;
 e.respondWith(caches.open(key).then(async c=>{
   const full=await c.match(e.request.url);
   if(!full)return fetch(e.request);
   const range=e.request.headers.get('range');
   if(!range)return full;
   const match=/^bytes=([0-9]+)-([0-9]*)$/.exec(range);
   if(!match)return fetch(e.request);
   const blob=await full.blob(), start=Number(match[1]);
   const end=match[2]?Math.min(Number(match[2]),blob.size-1):blob.size-1;
   if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
   return new Response(blob.slice(start,end+1),{status:206,headers:{
     'Content-Type':full.headers.get('Content-Type')||blob.type,'Accept-Ranges':'bytes',
     'Content-Range':'bytes '+start+'-'+end+'/'+blob.size,'Content-Length':String(end-start+1)
   }});
 }));
});
