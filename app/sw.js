// Dibuat otomatis oleh tool/make_sw.js — jangan diedit manual.
const VERSION = 'bd41aaae1410';
const CACHE = 'ende-gkppd-app-' + VERSION;
const MUSIC = 'ende-gkppd-musik-v1'; // lagu yang pernah diputar (tetap ada saat update)
const SMALL = ["./",".last_build_id","assets/AssetManifest.bin","assets/AssetManifest.bin.json","assets/FontManifest.json","assets/assets/data/lyrics.json","assets/assets/data/songs.json","assets/assets/lyrics/README.txt","assets/fonts/MaterialIcons-Regular.otf","assets/packages/cupertino_icons/assets/CupertinoIcons.ttf","assets/packages/material_ui/shaders/ink_sparkle.frag","assets/packages/wakelock_plus/assets/no_sleep.js","assets/shaders/ink_sparkle.frag","assets/shaders/stretch_effect.frag","favicon.png","flutter.js","flutter_bootstrap.js","icons/Icon-192.png","icons/Icon-512.png","icons/Icon-maskable-192.png","icons/Icon-maskable-512.png","icons/apple-touch-icon.png","manifest.json","version.json"];
const SCOPE = self.registration.scope;

async function saveAll(cache, urls) {
  await Promise.all(urls.map(async (u) => {
    try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok && r.status === 200) await cache.put(u, r); } catch (_) {}
  }));
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const urls = new Set(SMALL.map((u) => new URL(u, SCOPE).href));
    // Versi baru: siapkan juga file yang dipakai versi lama di HP ini.
    for (const k of await caches.keys()) {
      if (!k.startsWith('ende-gkppd-app-') || k === CACHE) continue;
      for (const r of await (await caches.open(k)).keys()) urls.add(r.url);
    }
    await saveAll(cache, [...urls]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== MUSIC) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Halaman mengirim daftar file yang sudah dimuat (sudah ada di cache browser,
// jadi menyimpannya hampir tanpa unduhan).
self.addEventListener('message', (e) => {
  const urls = ((e.data && e.data.cache) || []).map((u) => {
    const clean = String(u).split('#')[0].split('?')[0];
    return clean.endsWith('/index.html') ? SCOPE : clean;
  });
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const missing = [];
    for (const u of urls) if (u.startsWith(SCOPE) && !u.endsWith('.m4a') && !(await cache.match(u))) missing.push(u);
    await Promise.all(missing.map(async (u) => {
      try { const r = await fetch(u); if (r.ok && r.status === 200) await cache.put(u, r); } catch (_) {}
    }));
  })());
});

async function music(req, url) {
  const cache = await caches.open(MUSIC);
  const key = url.origin + url.pathname;
  let full = await cache.match(key);
  if (!full) {
    const res = await fetch(key);
    if (!res.ok || res.status !== 200) return res;
    const blob = await res.blob();
    full = new Response(blob, { headers: { 'Content-Type': 'audio/mp4', 'Content-Length': String(blob.size) } });
    try { await cache.put(key, full.clone()); } catch (_) { /* penyimpanan penuh: tetap putar */ }
  }
  const blob = await full.blob();
  const size = blob.size;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return new Response(blob, { status: 200, headers: { 'Content-Type': 'audio/mp4', 'Content-Length': String(size), 'Accept-Ranges': 'bytes' } });
  let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
  let end = m[1] !== '' && m[2] !== '' ? Number(m[2]) : size - 1;
  start = Math.max(0, start); end = Math.min(size - 1, end);
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': 'audio/mp4', 'Content-Length': String(end - start + 1),
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // situs lain: langsung ke internet
  if (url.pathname.endsWith('.m4a')) { e.respondWith(music(req, url)); return; }
  if (!req.url.startsWith(SCOPE)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = req.mode === 'navigate' ? SCOPE : url.origin + url.pathname;
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.status === 200) cache.put(key, res.clone());
    return res;
  })());
});
