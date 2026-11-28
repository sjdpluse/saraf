import test from 'node:test';
import assert from 'node:assert/strict';
import {websiteIdentity} from '../../supabase/functions/saraf-website/identity.mjs';

test('website accounts use the signed Telegram profile id, never the OIDC subject as chat id',()=>{
  const claims={sub:'123400009999',id:9876,nonce:'a-unique-login',preferred_username:'saraf'};
  assert.deepEqual(websiteIdentity(claims),{id:9876,first_name:'',last_name:'',username:'saraf'});
  for(const invalid of [{...claims,id:null},{...claims,id:-1},{...claims,nonce:''},{...claims,sub:''}])
    assert.equal(websiteIdentity(invalid),null);
});

import {formatAfghanDate} from '../src/lib/afghanDate.mjs';

test('Kabul midnight crosses the Afghan solar year, including the local month names',()=>{
  assert.equal(formatAfghanDate('2026-03-20T19:29:00Z'),'۲۹ حوت ۱۴۰۴، ۲۳:۵۹');
  assert.equal(formatAfghanDate('2026-03-20T19:30:00Z'),'۱ حمل ۱۴۰۵، ۰۰:۰۰');
  assert.match(formatAfghanDate('2026-06-29T10:30:00Z'), /سرطان ۱۴۰۵، ۱۵:۰۰/);
  assert.equal(formatAfghanDate('unavailable'),'');
});
