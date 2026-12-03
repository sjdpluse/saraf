import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost as storeImage} from '../../functions/api/store-image.js';
import {storeAction} from '../../supabase/functions/saraf-website/storefront.ts';
import {pageFromPath,pageHref} from '../site/routes.mjs';
import {listingDestination,readListingFilters} from '../site/listingSearch.mjs';
import {onRequestGet as legacyShop} from '../../functions/shops/[slug].js';
const origin='https://pakataf.pages.dev';
const fixture=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
function upload(kind,previous=''){
  return new Request(origin+'/api/store-image?'+new URLSearchParams({kind,previous}),{method:'POST',headers:{Origin:origin,Authorization:'Bearer fixture','Content-Type':'image/webp'},body:fixture});
}
test('store links retain seller scope and old links preserve search parameters',async()=>{
  const page=pageFromPath('/store/afghan-mart');
  assert.equal(pageHref(page),'/store/afghan-mart');
  const f=readListingFilters('?category=electronics&q=phone',page);
  assert.equal(listingDestination(page,f).page,page);
  assert.equal(listingDestination(page,f).query,'?q=phone&category=electronics');
  const r=legacyShop({request:new Request(origin+'/shops/afghan-mart?q=phone'),params:{slug:'afghan-mart'}});
  assert.equal(r.status,301);assert.equal(r.headers.get('location'),origin+'/store/afghan-mart?q=phone');
});
test('store artwork is versioned, stale writes are rejected, and only one file per slot is retained after a replacement',async t=>{
  const objects=new Map(),shop={avatar_id:null,cover_id:null},pending=[];
  t.mock.method(globalThis,'fetch',async(_url,options)=>{
    const b=JSON.parse(options.body);
    if(b.action==='shop-own')return Response.json(shop);
    assert.equal(b.action,'store-image');
    if(shop[b.kind+'_id']!==b.previous)return Response.json({error:'STALE'},{status:409});
    shop[b.kind+'_id']=b.next;return Response.json({ok:true});
  });
  const env={PAKAT_IMAGES:{put:(k,v)=>objects.set(k,v),delete:k=>objects.delete(k)},PAKAT_MEDIA_GATE:'0'.repeat(64)};
  const post=request=>storeImage({request,env,waitUntil:v=>pending.push(v)});
  assert.equal((await post(upload('avatar'))).status,200);
  const first=shop.avatar_id;
  assert.equal((await post(upload('avatar'))).status,409);
  assert.equal((await post(upload('cover'))).status,200);
  assert.equal((await post(upload('avatar',first))).status,200);
  await Promise.all(pending);assert.equal(objects.size,2);assert.equal(objects.has('stores/'+first+'.webp'),false);
  const foreign=upload('cover');foreign.headers.set('origin','https://elsewhere.example');assert.equal((await post(foreign)).status,403);
});
test('purchase decisions use the verified actor and image mutations require the private bridge',async()=>{
  const id='cb6c7da4-b54b-431a-bd8e-6d7cff60e3aa';
  const calls=[];const db={rpc:(name,args)=>{calls.push([name,args]);return {data:{status:'accepted'}}}};
  assert.equal((await storeAction(db,42,{action:'store-image',kind:'avatar',previous:null,next:id},{},'')).status,403);
  assert.equal((await storeAction(db,42,{action:'store-decide',decision:'accepted',id,actor:99},{},'')).status,200);
  assert.deepEqual(calls,[['pakat_decide_purchase',{actor:42,request_id:id,decision:'accepted'}]]);
});
