// Run from any directory with Playwright and Chromium available. Loopback only.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const sw = fs.readFileSync(path.join(__dirname, 'public/sw.js'), 'utf8');
const cpp = '/runtime/cpp.js', py = '/runtime/py.js', pch = '/runtime/std-pch.js';
const bytes = {
  [cpp]: fs.readFileSync(path.join(__dirname, '..', cpp)),
  [py]: fs.readFileSync(path.join(__dirname, '..', py)),
  '/runtime/quests.js': Buffer.from('window.questVersion = 1;'),
  '/api/private': Buffer.from('private')
};
const hashes = {};
function publish() {
  for (const [url, body] of Object.entries(bytes)) {
    hashes[url] = createHash('sha256').update(body).digest('hex');
  }
}
publish();
const calls = {};
const cookies = [];
const server = http.createServer((req, res) => {
  const url = req.url;
  calls[url] = 1 + (calls[url] || 0);
  res.setHeader('Cache-Control', 'no-store');
  if (url === '/') {
    res.setHeader('Content-Type', 'text/html');
    return res.end('<!doctype html><title>Local runtime cache test</title>');
  }
  res.setHeader('Content-Type', 'text/javascript');
  if (url === '/sw.js') return res.end(sw.replace('__RUNTIME_MAP__', JSON.stringify(hashes)));
  if (url === cpp || url === py) cookies.push(req.headers.cookie);
  if (!bytes[url]) return res.writeHead(404).end();
  res.end(bytes[url]);
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await p.goto(url);
    await p.evaluate(async () => {
      document.cookie = 'private=session';
      await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      await navigator.serviceWorker.ready;
    });
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    const read = pathname => p.evaluate(async name => {
      const response = await fetch(name);
      return response.ok ? (await response.arrayBuffer()).byteLength : response.status;
    }, pathname);
    const entries = () => p.evaluate(async () => {
      const cache = await caches.open('brain-quest-runtime-v1');
      return (await cache.keys()).map(key => key.url);
    });
    assert.deepEqual(await entries(), []);
    assert.equal(calls[cpp], undefined);
    assert.equal(await read(pch), 404);
    assert.equal(await read(py), bytes[py].length);
    assert.equal(await read(cpp), bytes[cpp].length);
    assert.deepEqual(cookies, [undefined, undefined]);
    await p.reload();
    await ctx.setOffline(true);
    assert.equal(await read(cpp), bytes[cpp].length);
    assert.equal(await read(py), bytes[py].length);
    await ctx.setOffline(false);
    assert.equal(calls[cpp], 1);
    assert.equal(calls[py], 1);
    console.log('PASS actual C++/Python, lazy downloads, no credentials, missing PCH, offline reuse after reload');

    await read('/api/private');
    await read('/api/private');
    assert.equal(calls['/api/private'], 2);
    assert.equal(await read(py + '?token=123'), 404);
    assert.equal((await entries()).length, 2);
    const original = bytes[py];
    bytes[py] = Buffer.from('bad download');
    await p.evaluate(async key => {
      const cache = await caches.open('brain-quest-runtime-v1');
      await cache.put(key, new Response('bad storage'));
    }, url + py + '?sha256=' + hashes[py]);
    await assert.rejects(read(py), /Failed to fetch/);
    assert.equal((await entries()).length, 1);
    bytes[py] = original;
    assert.equal(await read(py), original.length);
    console.log('PASS private endpoints and query bypass, corrupt cache recovery, download integrity');

    const oldPy = hashes[py];
    bytes[py] = Buffer.from('window.pyVersion = 2;');
    publish();
    await p.evaluate(async () => {
      window.initialController = navigator.serviceWorker.controller;
      await (await navigator.serviceWorker.getRegistration()).update();
    });
    await p.waitForFunction(() => navigator.serviceWorker.controller !== window.initialController &&
      navigator.serviceWorker.controller?.state === 'activated');
    assert.equal((await entries()).some(key => key.endsWith(oldPy)), false);
    assert.equal(await read(py), bytes[py].length);
    assert.equal(await read(cpp), bytes[cpp].length);
    assert.equal(calls[cpp], 1);
    assert.equal((await entries()).length, 2);
    console.log('PASS manifest upgrade, stale entry removed, unchanged compiler retained');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => server.close());
