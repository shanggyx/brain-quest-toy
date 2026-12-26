// Public, immutable runtime files only. The server fills this manifest from disk.
'use strict';
const manifest = __RUNTIME_MAP__;
const cacheName = 'brain-quest-runtime-v1';
const assets = new Map();
const loading = new Map();
for (const file of ['py.js', 'cpp.js', 'std-pch.js', 'quests.js']) {
  const path = '/runtime/' + file;
  const hash = manifest[path];
  if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/i.test(hash)) continue;
  const url = self.location.origin + path;
  assets.set(url, { hash: hash.toLowerCase(), key: url + '?sha256=' + hash });
}

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  try {
    const cache = await caches.open(cacheName);
    const wanted = new Set(Array.from(assets.values(), asset => asset.key));
    for (const request of await cache.keys()) {
      if (!wanted.has(request.url)) await cache.delete(request);
    }
  } catch {
    // A browser can disable Cache Storage independently of service workers.
  }
  await self.clients.claim();
})()));

async function verifiedBytes(response, expected) {
  if (!response || response.status !== 200) return null;
  const bytes = await response.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
  return hex === expected ? bytes : null;
}

function script(bytes) {
  return new Response(bytes, { headers: {
    'Content-Type': 'application/javascript; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  } });
}

async function readAsset(url, { hash, key }) {
  let cache;
  try {
    cache = await caches.open(cacheName);
    const cached = await cache.match(key);
    if (cached) {
      const bytes = await verifiedBytes(cached, hash);
      if (bytes) return bytes;
      await cache.delete(key);
    }
  } catch {
    // Continue with a fresh verified download if the local entry is unreadable.
  }
  const response = await fetch(url, {
    credentials: 'omit', cache: 'no-store', redirect: 'error', mode: 'same-origin'
  });
  const bytes = await verifiedBytes(response, hash);
  if (!bytes) return null;
  if (cache) {
    try { await cache.put(key, script(bytes)); } catch {
      // Quota exhaustion must not block the current session.
    }
  }
  return bytes;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = request.url;
  if (request.method !== 'GET' || !assets.has(url) ||
      request.headers.has('Range') || request.headers.has('Authorization')) return;
  if (!loading.has(url)) {
    loading.set(url, readAsset(url, assets.get(url)).finally(() => loading.delete(url)));
  }
  // Concurrent requests share bytes but each receives an independent body stream.
  event.respondWith(loading.get(url).then(bytes => bytes ? script(bytes) : Response.error()));
});
