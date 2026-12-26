// 离线缓存：本站文件先用缓存打开，同时在后台取新版本更新缓存
const C = 'china-history-v1';
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "app.js", "data-dynasties.js", "data-events.js", "data-extra.js", "data-places.js", "data-rulers.js", "lib/china.js", "lib/echarts.min.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request, {ignoreSearch: true}).then(hit => {
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
