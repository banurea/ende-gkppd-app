// Dibuat otomatis oleh tool/make_sw.js — jangan diedit manual.
const CACHE = 'ende-gkppd-a79bd631c102';
const CORE = ["./",".last_build_id","assets/AssetManifest.bin","assets/AssetManifest.bin.json","assets/FontManifest.json","assets/assets/data/lyrics.json","assets/assets/data/songs.json","assets/assets/lyrics/README.txt","assets/fonts/MaterialIcons-Regular.otf","assets/packages/cupertino_icons/assets/CupertinoIcons.ttf","assets/packages/material_ui/shaders/ink_sparkle.frag","assets/packages/wakelock_plus/assets/no_sleep.js","assets/shaders/ink_sparkle.frag","assets/shaders/stretch_effect.frag","canvaskit/canvaskit.js","canvaskit/canvaskit.wasm","canvaskit/chromium/canvaskit.js","canvaskit/chromium/canvaskit.wasm","favicon.png","flutter.js","flutter_bootstrap.js","icons/Icon-192.png","icons/Icon-512.png","icons/Icon-maskable-192.png","icons/Icon-maskable-512.png","icons/apple-touch-icon.png","main.dart.js","manifest.json","version.json"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

// Lagu yang pernah diputar disimpan di sini (tidak dihapus saat aplikasi diperbarui).
const MUSIC = 'ende-gkppd-musik-v1';

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== MUSIC) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Musik: unduh file utuh sekali, simpan, lalu layani permintaan Range
// (Safari/Chrome selalu meminta potongan) dari simpanan — jadi bisa offline.
async function music(req, url) {
  const cache = await caches.open(MUSIC);
  const key = url.origin + url.pathname;
  let full = await cache.match(key);
  if (!full) {
    const res = await fetch(key, { cache: 'no-store' });
    if (!res.ok || res.status !== 200) return res;
    const blob = await res.blob();
    full = new Response(blob, { headers: { 'Content-Type': 'audio/mp4', 'Content-Length': String(blob.size) } });
    try { await cache.put(key, full.clone()); } catch (_) { /* penyimpanan penuh: tetap putar */ }
  }
  const range = req.headers.get('range');
  const blob = await full.blob();
  const m = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return new Response(blob, { status: 200, headers: { 'Content-Type': 'audio/mp4', 'Content-Length': String(blob.size), 'Accept-Ranges': 'bytes' } });
  const size = blob.size;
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
  if (url.origin !== self.location.origin) return; // selain situs ini: langsung ke internet
  if (url.pathname.endsWith('.m4a')) { e.respondWith(music(req, url)); return; }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = req.mode === 'navigate' ? './' : req;
    try {
      const res = await fetch(req);
      if (res.ok && res.status === 200) cache.put(key, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
