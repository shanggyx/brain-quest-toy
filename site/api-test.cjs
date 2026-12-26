// Node 24 • run against the local integration DB only. Creates two disposable
// accounts and leaves their six-slot data and scores for backup/restore checks.
'use strict';
const assert = require('node:assert/strict');
const {randomBytes} = require('node:crypto');
const origin = 'http://127.0.0.1:18089';
const began = performance.now();
let mark = began, calls = 0, authCalls = 0;
function pass(label){
  const now = performance.now();
  console.log('PASS', label, Math.round(now - mark) + ' ms');
  mark = now;
}

// Each client has an independent refresh cookie and in-memory access token.
function client(){
  let id, cookie, token;
  async function request(path, method='GET', body, expected=200){
    const headers = {'X-Quest':'1', Origin:origin, 'User-Agent':'Quest API integration test'};
    const auth = path.startsWith('/auth/');
    if (auth) assert(++authCalls <= 12);
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (id) headers['X-Account-Id'] = id;
    if (cookie && auth) headers.Cookie = cookie;
    if (token && !auth) headers.Authorization = 'Bearer ' + token;
    ++calls;
    const response = await fetch(origin + '/api' + path, {
      method, headers, body: JSON.stringify(body), redirect:'error',
      signal: AbortSignal.timeout(30000)
    });
    const status = response.status;
    assert([expected].flat().includes(status), method + ' ' + path + ' returned ' + status + ', expected ' + expected);
    if (status !== 200) {
      await response.arrayBuffer();
      return {status};
    }
    const data = await response.json();
    if (auth && data.user) {
      const raw = response.headers.getSetCookie().find(s => s.startsWith('quest_refresh='));
      assert(raw && raw.includes('HttpOnly') && raw.includes('SameSite=Strict'), 'missing cookie attributes');
      const next = raw.split(';')[0];
      assert(next.length > 'quest_refresh='.length && next !== cookie, 'refresh token did not rotate');
      assert(data.accessToken && data.accessToken !== token, 'missing newly issued access token');
      cookie = next;
      token = data.accessToken;
      id = data.user.id;
      return data.user;
    }
    if (path === '/auth/logout') {
      assert(response.headers.getSetCookie().some(v => v.includes('Max-Age=0')), 'cookie not cleared');
      cookie = null; // keep access token for the session revocation assertion
    }
    return data;
  }
  return request;
}

(async()=>{
  const a = client(), b = client(), second = client(), guest = client();
  const tag = randomBytes(6).toString('hex');
  const account = (name, syncEnabled) => ({
    username:'test_' + tag + name, nickname:'联调' + name, avatar:'cat',
    password:randomBytes(20).toString('hex'), syncEnabled
  });
  const first = account('a',true), another = account('b',false);
  assert.equal((await guest('/health')).ok, true);
  const alice = await a('/auth/register','POST',first);
  await guest('/auth/register','POST',first,409);
  const bob = await b('/auth/register','POST',another);
  assert(alice.id && bob.id && alice.id !== bob.id);
  assert.equal(alice.role, 'USER');
  const same = await second('/auth/login','POST',{username:first.username,password:first.password});
  assert.equal(same.id, alice.id);
  const devices = (await a('/sessions')).sessions;
  assert.equal(devices.length,2);
  assert.equal(devices.filter(x=>x.current).length,1);
  await a('/admin','GET',undefined,403);
  pass('register, duplicate rejection, login, session separation and admin role denial');

  const slot = n => '/saves/' + n;
  const profile = syncEnabled => ({nickname:another.nickname,avatar:'sage',syncEnabled});
  const sample = n => ({best:100*n,wrong:['高考'+n], 'acm-pass':[n], 'code-0-py':'print('+n+')'});
  const slots = [1,2,3,4,5,6];
  for (const n of slots) {
    assert.deepEqual(await a(slot(n),'PUT',{version:0,data:sample(n)}), {version:1});
  }
  for (const n of slots) {
    assert.deepEqual(await second(slot(n)), {version:1,data:sample(n)});
  }
  await b(slot(1),'GET',undefined,403);
  await b(slot(1),'PUT',{version:0,data:sample(9)},403);
  assert.equal((await b('/me','PATCH',profile(true))).user.syncEnabled,true);
  assert.deepEqual(await b(slot(1)),{version:0,data:null});
  await b(slot(1),'PUT',{version:0,data:sample(9)});
  assert.deepEqual((await a(slot(1))).data,sample(1));
  await b('/me','PATCH',profile(false));
  await b(slot(1),'GET',undefined,403);
  pass('all six slots, second-device restore, account separation and sync opt-in/out');

  const candidates = [sample(7),sample(8)];
  const writes = await Promise.all([a,second].map((request,i)=>
    request(slot(3),'PUT',{version:1,data:candidates[i]},[200,409])));
  assert.equal(writes.filter(v=>v.status===409).length,1);
  const winner = writes.findIndex(v=>v.version===2);
  assert(winner>=0);
  assert.deepEqual(await second(slot(3)),{version:2,data:candidates[winner]});
  assert.deepEqual((await a(slot(4))).data,sample(4));
  pass('concurrent writes to one revision yield exactly one success and one 409');

  const score = async (request,value,elapsed) => (await request('/scores','POST',{score:value,elapsed})).updated;
  assert(await score(a,370,25000));
  assert(await score(a,450,30000));
  assert(!(await score(a,370,12000)));
  assert(!(await score(a,450,31000)));
  assert(await score(second,450,26000));
  assert(await score(b,450,28000));
  const mine = (await a('/leaderboard')).me, theirs = (await b('/leaderboard')).me;
  assert.equal(mine.userId,alice.id);
  assert.equal(mine.score,450);
  assert.equal(mine.elapsed,26000);
  assert(mine.rank < theirs.rank);
  const publicBoard = await guest('/leaderboard');
  assert.equal(publicBoard.me,null);
  assert(publicBoard.entries.length<=100);
  pass('best score retained, faster tie wins, weekly rank and guest listing');

  assert.equal((await a('/auth/refresh','POST',{})).id,alice.id);
  assert.equal((await a('/sessions')).sessions.length,2);
  assert((await a('/auth/logout','POST',{})).ok);
  await a('/sessions','GET',undefined,401);
  assert.equal((await second('/sessions')).sessions.length,1);
  for (const request of [second,b]) assert((await request('/auth/logout','POST',{})).ok);
  pass('refresh rotation, logout revokes the correct device only');
  console.log('PASS API suite:',calls,'HTTP requests,',authCalls,'auth requests,',Math.round(performance.now()-began),'ms total');
})().catch(error=>{
  // Do not print response bodies, cookies, credentials or bearer tokens.
  console.error('API suite failed after',calls,'requests:', error.message);
  process.exitCode=1;
});
