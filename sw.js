/* Ementa360 Beach: cache somente de elementos de instalação.
   Navegação, autenticação, Supabase e pedidos permanecem sempre online. */
const CACHE='ementa360-pwa-static-v1';
const ASSETS=['/manifest.webmanifest','/icons/ementa360.svg','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ementa360-pwa-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 if(req.mode==='navigate')return; // Sempre busca versão mais recente; não cacheia interfaces nem sessões.
 if(!ASSETS.includes(new URL(req.url).pathname))return;
 event.respondWith(caches.match(req).then(hit=>hit||fetch(req)));
});
