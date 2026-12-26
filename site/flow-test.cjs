// Browser acceptance test against a running local server and a real database.
// Creates a new test account. Use only an isolated local test database.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const url = new URL(process.env.SITE_URL || 'http://127.0.0.1:18089');
assert(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Local tests only');
const suffix = randomBytes(5).toString('hex');
const username = 'player_' + suffix, nick = '闯关' + suffix, password = randomBytes(18).toString('base64url');
const errors = [];
const portal = (p, act) => p.click('[data-site="' + act + '"]:visible');
const play = (p, act) => p.click('[data-act="' + act + '"]:visible');
const fill = (p, name, value) => p.fill('#site-dialog [name="' + name + '"]', value);
const submit = p => p.click('#site-dialog [type=submit]');
const snap = (p, name) => p.screenshot({path:path.join(__dirname, process.env.QUEST_SCREENSHOTS||'test-results', name + '.png')});
const waitUser = (p, name) => p.waitForFunction(expected =>
  window.Site?.user?.username === expected && !!document.querySelector('#site-nav [data-site=account]'), name);

async function visitor(b, width = 1280) {
  const p = await b.newPage({viewport:{width, height:820}});
  p.setDefaultTimeout(30000);
  p.on('pageerror', e => {errors.push(e.message);console.log(e.message)});
  p.on('response', r => {
    if(r.status()>=400)console.log(r.status(),new URL(r.url()).pathname);
    if (r.status() >= 500) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
  });
  await p.goto(url.href);
  await p.waitForSelector('#site-nav [data-site=login]');
  return p;
}

async function login(p, name, secret) {
  await portal(p, 'login');
  await fill(p, 'username', name);
  await fill(p, 'password', secret);
  await submit(p);
  await waitUser(p, name);
}

async function guestAndProfile(p) {
  await portal(p, 'rank');
  await p.waitForSelector('.site-board [data-site=login]');
  await portal(p, 'close');
  await portal(p, 'register');
  await fill(p, 'username', username);
  await fill(p, 'password', password);
  await fill(p, 'nickname', '测试玩家');
  const consent = p.locator('[name=syncEnabled]');
  assert.equal(await consent.isChecked(), false);
  await consent.check();
  await submit(p);
  await waitUser(p, username);
  assert.equal(await p.evaluate(() => Site.user.syncEnabled), true);
  await portal(p, 'account');
  await fill(p, 'nickname', nick);
  await p.locator('.site-avatars label').last().click();
  await submit(p);
  await p.waitForFunction(n => window.Site?.user?.nickname === n && !!document.querySelector('#site-nav [data-site=account]'), nick);
  assert.equal(await p.evaluate(() => Site.user.avatar), 'sage');
  assert.equal(await p.locator('#site-nav [data-site=admin]').count(), 0);
  console.log('PASS guest, opt-in registration and profile');
}

async function answer(p, correct) {
  const index = await p.evaluate(ok => order.indexOf(ok ? 0 : 1), correct);
  await p.click('.option[data-choice="' + index + '"]');
  await play(p, 'next');
}

async function challenge(p) {
  await p.evaluate(() => {route = [0]; refreshPlan()});
  await play(p, 'start');
  const length = await p.evaluate(() => run.deck.length);
  assert(length > 0);
  for (let i = 0; i < length; i++) await answer(p, true);
  await p.waitForSelector('.result-time');
  const score = await p.evaluate(() => run.score);
  assert(score > 0);
  await play(p, 'quit');
  // Let any asynchronous score upload finish without sleeping or posting test scores.
  await p.waitForFunction(async expected => {
    const response = await Site.api('/api/leaderboard');
    return response.me?.score === expected
  }, score, {polling:1000});
  await portal(p, 'rank');
  await p.waitForSelector('.site-board .site-badge');
  assert((await p.innerText('.site-board .site-badge')).includes(score+' 分'));
  await snap(p, 'weekly');
  await portal(p, 'close');
  console.log('PASS completed game and weekly leaderboard', {length,score});
}

async function checkpoint(p) {
  await play(p, 'acm');
  await p.click('[data-oj=open-0]');
  await p.click('[data-oj=py]');
  const draft = 'print("' + suffix + '")';
  await p.fill('#src', draft);
  await p.locator('button.home-link:visible').last().click();
  await p.evaluate(() => {route = [0]; refreshPlan()});
  await play(p, 'start');
  const missed = await p.evaluate(() => question.id);
  await answer(p, false);
  const current = await p.evaluate(() => question.id);
  await p.locator('button.home-link:visible').last().click();
  await portal(p, 'sync');
  await portal(p, 'sync-now');
  await p.waitForFunction(() => Site.status === '已同步');
  await portal(p, 'close');
  const saved = await p.evaluate(() => read('run-v1'));
  assert.equal(saved.run.index, 1);
  return {missed, current, draft, left:saved.time.left};
}

async function restore(p, expected) {
  await login(p, username, password);
  assert.equal(await p.evaluate(() => Site.user.nickname), nick);
  await p.waitForSelector('[data-act=resume]');
  const restored = await p.evaluate(() => ({
    wrong:read('wrong'), records:read('records').length,
    left:read('run-v1').time.left
  }));
  assert(restored.wrong.includes(expected.missed));
  assert.equal(restored.records, 1);
  assert.equal(restored.left, expected.left);
  await snap(p, 'restored-mobile');
  await play(p, 'resume');
  assert.equal(await p.evaluate(() => question.id), expected.current);
  await p.locator('button.home-link:visible').last().click();
  await play(p, 'acm');
  await p.click('[data-oj=open-0]');
  assert.equal(await p.inputValue('#src'), expected.draft);
  await p.locator('button.home-link:visible').last().click();
  console.log('PASS second browser restored score, wrong answer, question, timer and Python draft');
}

async function sessions(first, second) {
  await portal(second, 'account');
  await portal(second, 'devices');
  await portal(second, 'revoke');
  await second.waitForSelector('.site-list .site-badge');
  await second.waitForSelector('[data-site=revoke]', {state:'detached'});
  await portal(second, 'close');
  await first.reload();
  await first.waitForSelector('#site-nav [data-site=login]');
  assert.equal(await first.locator('[data-act=resume]').count(), 0);
  await portal(second, 'account');
  await portal(second, 'logout');
  await second.waitForSelector('#site-nav [data-site=login]');
  assert.equal(await second.locator('[data-act=resume]').count(), 0);
  console.log('PASS device revocation, logout and guest isolation');
}

async function admin(p) {
  await login(p, 'admin', process.env.ADMIN_PASSWORD);
  await portal(p, 'admin');
  await fill(p, 'q', username);
  await submit(p);
  const row = p.locator('[data-username="' + username + '"]');
  await row.waitFor();
  for (const [action, label] of [['hide','恢复成绩'], ['hide','隐藏成绩'], ['block','解封'], ['block','封禁']]) {
    await row.locator('[data-site=' + action + ']').click();
    await portal(p, 'confirm');
    await row.getByRole('button', {name:label, exact:true}).waitFor();
  }
  await snap(p, 'admin');
  await portal(p, 'close');
  await portal(p, 'account');
  await portal(p, 'logout');
  await p.waitForSelector('#site-nav [data-site=login]');
  console.log('PASS admin search, hide/restore leaderboard entry, block/unblock user');
}

(async()=>{
 const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
 try {
   const p = await visitor(b);
   await guestAndProfile(p);
   await challenge(p);
   const saved = await checkpoint(p);
   const second = await visitor(b, 390);
   await restore(second, saved);
   await sessions(p, second);
   if (process.env.ADMIN_PASSWORD) await admin(await visitor(b));
   else console.log('SKIP admin (set ADMIN_PASSWORD to include)');
   assert.deepEqual(errors, []);
   console.log('PASS end-to-end', username);
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
