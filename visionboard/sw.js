const C='vb-v4',ANH='vb-anh';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./manifest.json','./icon-192.png','./apple-touch-icon.png','./style.css?v=4','./app.js?v=4','./store.js?v=4','./cloud.js?v=4','./photos.js?v=4'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('vb-')&&k!==C&&k!==ANH).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 /* ảnh Unsplash không đổi nên lấy bản đã lưu trước; dữ liệu GitHub thì không bao giờ lưu vào đây */
 if(u.hostname==='images.unsplash.com'){e.respondWith(caches.open(ANH).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}));return}
 if(u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:u.pathname.endsWith('/')})))});
