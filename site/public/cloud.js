// Website only. A document owns one account and one slot for its entire lifetime.
// prepare() runs before the game reads storage. start() runs after Saves.ready.
window.Cloud = (() => {
  'use strict';
  const fixedKeys = new Set([
    'best', 'legacy-score', 'hero', 'level', 'mode', 'mix', 'banks', 'route',
    'stage-order', 'suspended-quizzes', 'wrong', 'wrong-stages', 'records',
    'run-v1', 'music', 'acm-lang', 'acm-reference-lang', 'acm-show-tags',
    'acm-pass', 'last-stage-question', 'desk-layout'
  ]);
  const draft = /^code-(?:\d+|q-[\w-]+)-(?:py|cpp)$/;
  const plan = /^plan-[012]-[0123]{0,4}$/;
  const allowed = key => fixedKeys.has(key) || draft.test(key) || plan.test(key);
  const utf8 = new TextEncoder();
  let prefix, metaKey, slot, path, api, report;
  let active = false, started = false, closed = false, conflict = false;
  let base = {version: 0, hash: ''}, edits = 0, pending, timer, retries = 0;

  function snapshot() {
    const result = {};
    for (const full of Object.keys(localStorage)) {
      if (!full.startsWith(prefix)) continue;
      const key = full.slice(prefix.length);
      if (allowed(key)) result[key] = JSON.parse(localStorage.getItem(full));
    }
    return result;
  }

  // Key ordering may change in JSONB. The fingerprint also detects edits made
  // while syncing was off, or a tab closed before a transfer could finish.
  async function fingerprint(data) {
    const text = JSON.stringify(data, (_, value) =>
      value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
        : value);
    const hash = await crypto.subtle.digest('SHA-256', utf8.encode(text));
    return btoa(String.fromCharCode(...new Uint8Array(hash)));
  }
  function remember(version, hash) {
    if (closed) return;
    base = {version, hash};
    localStorage.setItem(metaKey, JSON.stringify(base));
  }
  function writeSnapshot(data) {
    for (const key of Object.keys(snapshot())) {
      if (!Object.hasOwn(data, key)) localStorage.removeItem(prefix + key);
    }
    for (const [key, value] of Object.entries(data)) {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    }
  }
  function replace(local, remote, hash) {
    try {
      writeSnapshot(remote.data);
      remember(remote.version, hash);
    } catch (err) {
      // A slot may fit in the cloud but exceed this browser's shared quota.
      writeSnapshot(local);
      throw err;
    }
    conflict = false;
    report('已从云端恢复');
    if (started) {
      closed = true;
      location.reload(); // Never swap data underneath the running game.
    }
  }

  // These fields are interpolated by the existing game. Never treat HTML in a
  // draft as markup. Keep source, input, output and free-form answers intact.
  function check(remote) {
    const {version, data} = remote;
    if (version === 0 && data === null) return;
    const object = v => v && typeof v === 'object' && !Array.isArray(v);
    const numbers = v => Array.isArray(v) && v.every(Number.isFinite);
    const validPlan = v => object(v) && Number.isFinite(v.total) &&
      Array.isArray(v.parts) && v.parts.length === 4 && v.parts.every(part =>
        object(part) && Object.entries(part).every(([k, value]) =>
          k === 'each' ? numbers(value) :
          k === 'memoryMode' ? typeof value === 'string' :
          Number.isFinite(value) || typeof value === 'boolean'));
    const invalid = () => {throw new Error('云存档格式异常，已保留本机记录')};
    if (!Number.isSafeInteger(version) || version < 1 || !object(data)) invalid();
    for (const [k, v] of Object.entries(data)) {
      if (!allowed(k) || (draft.test(k) && typeof v !== 'string') ||
          (plan.test(k) && !validPlan(v))) invalid();
      if (['route','stage-order','mix','banks','suspended-quizzes'].includes(k) && !numbers(v)) invalid();
      if (['acm-pass','wrong','records'].includes(k) && !Array.isArray(v)) invalid();
    }
    for (const r of data.records || []) {
      if (!object(r) || !numbers(r.route) || !numbers(r.banks) || !validPlan(r.plan) ||
          ![0,1,2].includes(r.level) || !r.route.every(i => [0,1,2,3].includes(i))) invalid();
    }
    const state = data['run-v1'];
    if (!state) return;
    const r = state.run;
    if (!object(r) || !numbers(r.route) || !validPlan(r.plan) ||
        ![0,1,2].includes(state.level) || !['cat','maodie','ember','sage'].includes(state.hero) ||
        ![r.score,r.hp,r.stage,r.index,r.step,r.total,r.goal,r.hits,r.max].every(Number.isFinite) ||
        ![r.stock?.cut,r.stock?.swap,r.stock?.head].every(Number.isFinite) ||
        !Array.isArray(r.log) || r.log.some(e => e.sequence && !numbers(e.sequence)) ||
        !Array.isArray(r.seen)) invalid();
    if (state.memory && (!numbers(state.memory.typed) || !numbers(state.memory.pattern))) invalid();
    if (state.quiz && (!numbers(state.quiz.order) || !numbers(state.quiz.cut))) invalid();
    if (state.code && (!['py','cpp'].includes(state.code.lang) || !Number.isInteger(state.code.id) ||
        /[<>]/.test(state.code.reason || ''))) invalid();
  }

  function ask() {
    return new Promise(resolve => {
      const dialog = document.createElement('dialog');
      dialog.id = 'cloud-conflict';
      const heading = document.createElement('h2');
      heading.textContent = '存档 ' + slot + ' 在两处都有变化';
      const note = document.createElement('p');
      note.textContent = '选定的一份将替换另一份，包括闯关进度、错题、战绩和代码。也可以暂停同步，稍后再选。';
      dialog.append(heading, note);
      for (const [value, label] of [['defer','暂不同步'],['local','用本机覆盖云端'],['remote','用云端覆盖本机']]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.value = value;
        button.className = 'small';
        button.style.margin = '6px 4px';
        button.textContent = label;
        button.onclick = () => dialog.close(value);
        dialog.append(button);
      }
      dialog.onclose = () => { dialog.remove(); resolve(dialog.returnValue) };
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  // Manual pull and startup are the only times we can replace a local slot.
  // A failed optimistic PUT never retries on a newly fetched version silently.
  async function reconcile() {
    const remote = await api(path);
    check(remote);
    const serial = edits, local = snapshot();
    const [hash, incoming] = await Promise.all([fingerprint(local), fingerprint(remote.data || {})]);
    if (closed || serial !== edits) return false;
    if (hash === incoming) {
      remember(remote.version, hash);
      conflict = false;
      report('已同步');
      return true;
    }
    const clean = base.hash ? base.hash === hash : Object.keys(local).length === 0;
    if (remote.version === base.version) {
      conflict = false;
      return push();
    }
    if (clean && remote.version > base.version) {
      replace(local, remote, incoming);
      return true;
    }
    conflict = true;
    report('存档冲突 · 待选择');
    const choice = await ask();
    if (closed || serial !== edits) return false;
    if (choice === 'local') {
      conflict = false;
      return push(remote.version);
    }
    if (choice === 'remote' && remote.data) {
      replace(local, remote, incoming);
      return true;
    }
    return false;
  }
  async function push(version = base.version) {
    if (closed || conflict) return false;
    const serial = edits, data = snapshot();
    const hash = await fingerprint(data);
    if (closed) return false;
    if (hash !== base.hash || version !== base.version) {
      const body = {version, data};
      if (utf8.encode(JSON.stringify(body)).length > 2097152) {
        throw Object.assign(new Error('存档超过 2 MiB'), {status:413});
      }
      const result = await api(path, {method:'PUT', body});
      if (closed) return false;
      remember(result.version, hash);
    }
    if (edits !== serial) {
      schedule(1000);
      return false;
    }
    retries = 0;
    report('已同步');
    return true;
  }
  function schedule(delay) {
    if (!started || closed || conflict || timer) return;
    timer = setTimeout(() => {timer = null; flush(false)}, delay);
  }
  function fail(err) {
    if (closed) return false;
    if (err.status === 409) {
      conflict = true;
      report('存档冲突 · 请手动同步');
    } else if (err.status === 413) report('存档超出 2 MiB · 仅本机');
    else if (err.status === 401 || err.status === 403) report('请核对登录和同步权限');
    else if (err.name === 'QuotaExceededError') report('本机空间不足');
    else {
      report(err.message?.startsWith('云存档格式') ? err.message : '同步失败 · 已保留本机');
      if (!err.status || err.status >= 500 || err.status === 429) {
        schedule(Math.min(60000, 5000 * 2 ** retries++));
      }
    }
    return false;
  }
  function flush(manual = true) {
    if (!active || !started || closed) return Promise.resolve(!active);
    if (pending) return pending;
    clearTimeout(timer);
    timer = null;
    if (!manual && conflict) return Promise.resolve(false);
    report('同步中…');
    pending = (manual ? reconcile() : push()).catch(fail).finally(() => {pending = null});
    return pending;
  }
  async function prepare(user, request, status) {
    report = status;
    if (!user || !user.syncEnabled) return report(user ? '仅本机' : '游客');
    if (!navigator.locks || !crypto.subtle) return report('浏览器不支持同步');
    api = request;
    const owner = 'brain-quest-toy:website:' + encodeURIComponent(user.id) + ':';
    try {
      slot = Number(sessionStorage.getItem(owner + 'slot'));
      if (!Number.isInteger(slot) || slot < 1 || slot > 6) slot = 1;
      prefix = owner + slot + ':v1:';
      metaKey = owner + slot + ':sync';
      path = '/api/saves/' + slot;
      await navigator.locks.request(prefix + 'writer', {ifAvailable:true}, async lock => {
        if (!lock) return report('存档占用中');
        const saved = JSON.parse(localStorage.getItem(metaKey));
        if (Number.isSafeInteger(saved?.version) && typeof saved.hash === 'string') base = saved;
        active = true;
        report('同步中…');
        await reconcile();
      });
    } catch (err) { fail(err) }
  }
  function start() {
    if (!active || started || Saves.state !== 'ready' || Saves.slot !== slot) return;
    started = true;
    if (edits) schedule(1200);
    addEventListener('online', () => flush(false));
    document.addEventListener('click', e => {
      if (timer && e.target.closest('[data-act=home],[data-act=park],[data-act=quit]')) flush(false);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && timer) flush(false);
    });
    addEventListener('pagehide', () => {closed = true; clearTimeout(timer)});
  }
  function changed(n, key) {
    if (!active || closed || n !== slot || !allowed(key)) return;
    edits++;
    if (key === 'records' && !conflict && !retries) {
      clearTimeout(timer);
      timer = null;
    }
    if (!conflict && !timer) {
      report('待同步');
      // Frequent timer checkpoints must not starve synchronization.
      schedule(key === 'run-v1' ? 8000 : 1200);
    }
  }
  return {prepare, start, changed, flush};
})();
