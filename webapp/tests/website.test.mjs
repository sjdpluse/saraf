import test from 'node:test';
import assert from 'node:assert/strict';
import {websiteIdentity} from '../../supabase/functions/saraf-website/identity.mjs';

test('website membership uses the OIDC subject and never returns the bot ledger ID',()=>{
  const claims={sub:'123400009999',id:9876,nonce:'a-unique-login',preferred_username:'saraf'};
  assert.deepEqual(websiteIdentity(claims),{subject:claims.sub,first_name:'',last_name:'',username:'saraf'});
  for(const invalid of [{...claims,sub:null},{...claims,nonce:''},{...claims,sub:''}])
    assert.equal(websiteIdentity(invalid),null);
});

import {formatAfghanDate} from '../src/lib/afghanDate.mjs';

test('Kabul midnight crosses the Afghan solar year, including the local month names',()=>{
  assert.equal(formatAfghanDate('2026-03-20T19:29:00Z'),'29 حوت 1404، 23:59');
  assert.equal(formatAfghanDate('2026-03-20T19:30:00Z'),'1 حمل 1405، 00:00');
  assert.match(formatAfghanDate('2026-06-29T10:30:00Z'), /سرطان 1405، 15:00/);
  assert.equal(formatAfghanDate('unavailable'),'');
});

import {telegramLoginUrl} from '../site/telegramPopup.mjs';
import {latinDigits} from '../src/lib/digits.mjs';

test('Telegram popup carries the website origin, callback and the session nonce',()=>{
  const url=new URL(telegramLoginUrl(123456,'https://karaex.pages.dev','example-nonce'));
  assert.equal(url.origin,'https://oauth.telegram.org');
  assert.equal(url.searchParams.get('origin'),'https://karaex.pages.dev');
  assert.equal(url.searchParams.get('redirect_uri'),'https://karaex.pages.dev/');
  assert.equal(url.searchParams.get('scope'),'openid profile');
  assert.equal(url.searchParams.get('nonce'),'example-nonce');
});

test('Afghan and Arabic keyboard input uses ASCII digits for display',()=>{
  assert.equal(latinDigits('۰۱۲۳۴۵۶۷۸۹/٠١٢٣٤٥٦٧٨٩'),'0123456789/0123456789');
});

import {searchServices} from '../site/serviceDirectory.mjs';
test('service search intersects category and text, supporting both Dari and Latin queries',()=>{
  assert.deepEqual(searchServices(' usdt ','معامله').map(x=>x.page),['buy','sell']);
  assert.deepEqual(searchServices('پيگيري سفارش','').map(x=>x.page),['orders']);
  assert.equal(searchServices('usdt','بازار').length,0);
});
