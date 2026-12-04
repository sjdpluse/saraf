import test from 'node:test';
import assert from 'node:assert/strict';
import {sessionKey,storeWebsiteSession,readWebsiteSession,visibleWebsiteAccount,maintainWebsiteSession} from '../src/lib/websiteSession.mjs';

const storage=()=>{const entries=new Map();return {
  getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value),removeItem:key=>entries.delete(key),
}};
const user={id:123,websiteOnly:true};
test('an existing tab session migrates once, and sign-out also clears older tabs',()=>{
  globalThis.localStorage=storage();globalThis.sessionStorage=storage();
  const previous={user,token:'kt.example',expires:Date.now()/1000+3600};
  sessionStorage.setItem(sessionKey,JSON.stringify(previous));
  assert.deepEqual(readWebsiteSession(),previous);
  assert.equal(sessionStorage.getItem(sessionKey),null);
  globalThis.sessionStorage=storage();assert.deepEqual(readWebsiteSession(),previous);
  storeWebsiteSession(null);
  sessionStorage.setItem(sessionKey,JSON.stringify(previous));
  assert.equal(readWebsiteSession(),null);
});
test('email credentials renew once and transient outages preserve the refresh token',async t=>{
  globalThis.localStorage=storage();globalThis.sessionStorage=storage();
  const stale={user,token:'web.old',refreshToken:'original',expires:Date.now()/1000-2};
  storeWebsiteSession(stale);
  const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json({error:'unavailable'},{status:503}));
  await assert.rejects(maintainWebsiteSession());
  assert.equal(readWebsiteSession().refreshToken,'original');
  fetch.mock.mockImplementation(async()=>Response.json({access_token:'new',refresh_token:'rotated',expires_in:3600}));
  const [a,b]=await Promise.all([maintainWebsiteSession(),maintainWebsiteSession()]);
  assert.deepEqual(a,b);assert.ok(visibleWebsiteAccount(readWebsiteSession()));
  assert.equal(readWebsiteSession().refreshToken,'rotated');
  assert.equal(fetch.mock.callCount(),2);
});
test('a renewal response cannot restore a session after logout',async t=>{
  globalThis.localStorage=storage();globalThis.sessionStorage=storage();
  storeWebsiteSession({user,token:'web.old',refreshToken:'original',expires:0});
  t.mock.method(globalThis,'fetch',async()=>{storeWebsiteSession(null);return Response.json({access_token:'new',refresh_token:'rotated',expires_in:3600})});
  assert.equal(await maintainWebsiteSession(),null);assert.equal(readWebsiteSession(),null);
});
