import test from 'node:test';import assert from 'node:assert/strict';import {parseMarketFilters,priceCursor} from '../../supabase/functions/saraf-website/marketFilters.mjs';import {pageHref,pageFromPath} from '../site/routes.mjs';
test('currency required for range and price sorting; rejects injected cursors and invalid ranges',()=>{for(const q of ['sort=price-low','currency=AFN&min=100&max=10','currency=USD&sort=price-high&before=0:1,or','currency=XYZ','min=-1'])assert.equal(parseMarketFilters(new URLSearchParams(q)),null);assert.equal(parseMarketFilters(new URLSearchParams('currency=AFN&min=0&max=100&sort=price-low&before=30:22')).cursor,'30:22');assert.equal(priceCursor({price:0,seq:2}),'0:2')});
test('shop paths and private pages round trip',()=>{for(const p of ['shops/test-shop','my-shop','market-admin'])assert.equal(pageFromPath(pageHref(p)),p);assert.equal(pageFromPath('/shops/INVALID'),'not-found')});

import {marketAction} from '../../supabase/functions/saraf-website/marketExtras.ts';
import {handleListings} from '../../supabase/functions/saraf-website/listings.ts';
const id='660104c4-9dfa-4897-bc22-2176aabfecac';
function fake(rows){const calls=[];const db={from(table){const q={select(...args){calls.push([table,'select',...args]);return q},eq(...args){calls.push([table,'eq',...args]);return q},maybeSingle(){return Promise.resolve({data:rows[table]??null})},insert(value){calls.push([table,'insert',value]);return Promise.resolve({error:null})},upsert(value,opts){calls.push([table,'upsert',value,opts]);return Promise.resolve({error:null})},is(...a){calls.push([table,'is',...a]);return q},contains(...a){calls.push([table,'contains',...a]);return q},in(...a){calls.push([table,'in',...a]);return q},not(...a){calls.push([table,'not',...a]);return q},limit(){return q},order(...a){calls.push([table,'order',...a]);return q},or(...a){calls.push([table,'or',...a]);return q},gte(){return q},lte(){return q},then(resolve){resolve({data:rows[table]??[],error:null})}};return q},rpc(){throw Error('unexpected privileged call')}};return {db,calls}}
test('report identity is derived from authenticated user, own listing forbidden, duplicate is idempotent',async()=>{const {db,calls}=fake({karaex_listings:{id,owner_id:42,hidden_at:null}});assert.equal((await marketAction(db,42,{action:'report',id,reason:'fraud'},{})).status,400);assert.equal((await marketAction(db,43,{action:'report',id,reason:'fraud',reporter_id:99},{})).status,200);const report=calls.find(x=>x[0]==='pakat_listing_reports'&&x[1]==='upsert');assert.equal(report[2].reporter_id,43);assert.equal(report[3].ignoreDuplicates,true)});
test('promotion ownership enforced and nonstaff cannot review',async()=>{const {db,calls}=fake({karaex_listings:{id,owner_id:42,hidden_at:null}});assert.equal((await marketAction(db,43,{action:'promote',id,kind:'boost'},{})).status,404);assert.equal((await marketAction(db,42,{action:'promote',id,kind:'featured'},{})).status,200);assert.equal(calls.find(x=>x[1]==='insert')[2].owner_id,42);assert.equal((await marketAction(db,42,{action:'market-review',id,queue:'promotion',decision:'approve'},{})).status,403)});
test('public queries hide moderated listings and sort price using composite cursor',async()=>{const {db,calls}=fake({karaex_listings:[]});const r=await handleListings(new Request('https://test.invalid/listings?currency=AFN&sort=price-low&before=25:12'),db,{});assert.equal(r.status,200);assert.ok(calls.some(x=>x[1]==='is'&&x[2]==='hidden_at'));assert.ok(calls.some(x=>x[1]==='eq'&&x[2]==='currency'&&x[3]==='AFN'));assert.ok(calls.some(x=>x[1]==='or'&&x[2]==='price.gt.25,and(price.eq.25,seq.lt.12)'));assert.equal((await handleListings(new Request('https://test.invalid/listings',{method:'POST',body:'{"action":"report"}'}),db,{})).status,401)});

test('media visibility checks gallery membership without exposing owner information',async()=>{const {db,calls}=fake({karaex_listings:{id}});const r=await handleListings(new Request('https://test.invalid/listings?id='+id+'&view=media-visible&photo='+id),db,{});assert.deepEqual(await r.json(),{visible:true});assert.ok(calls.some(x=>x[1]==='contains'&&x[2]==='gallery'));assert.ok(calls.some(x=>x[1]==='is'&&x[2]==='hidden_at'))});

import {provinces,canonicalProvince,provinceAliases} from '../../supabase/functions/saraf-website/provinces.mjs';
import {contactReturn} from '../site/routes.mjs';
test('all 34 Afghan provinces are unique, aliases normalize and nonprovince values fail',()=>{
 assert.equal(provinces.length,34);assert.equal(new Set(provinces).size,34);for(const p of provinces)assert.equal(canonicalProvince(p),p);
 assert.equal(canonicalProvince('Kabul'),'کابل');assert.equal(canonicalProvince('وردک'),'میدان وردک');assert.equal(canonicalProvince('London'),'');assert.ok(provinceAliases('کابل').includes('Kabul'));
});
test('public listing strips contact fields, only authenticated POST can retrieve them, no cache',async()=>{
 const fields={id,owner_id:42,contact:'0700000123',whatsapp:'+93700000123',telegram:'sample'};
 const {db,calls}=fake({karaex_listings:fields});
 const r=await handleListings(new Request('https://test.invalid/listings?id='+id),db,{});
 const json=await r.json();for(const key of ['contact','whatsapp','telegram','owner_id'])assert.equal(Object.hasOwn(json,key),false);
 assert.ok(!calls.find(x=>x[1]==='select')[2].includes('contact'));
 const post=()=>new Request('https://test.invalid/listings',{method:'POST',body:JSON.stringify({action:'contacts',id})});
 assert.equal((await handleListings(post(),db,{})).status,401);
 const authenticated=await handleListings(post(),db,{},43);
 assert.equal(authenticated.status,200);assert.equal(authenticated.headers.get('Cache-Control'),'private, no-store');
 assert.deepEqual(await authenticated.json(),{contact:fields.contact,whatsapp:fields.whatsapp,telegram:fields.telegram});
 assert.ok(calls.some(x=>x[1]==='is'&&x[2]==='hidden_at'));
});
test('contact return only accepts valid local listing IDs',()=>{assert.equal(contactReturn('?returnAd='+id),'ad/'+id);assert.equal(contactReturn('?returnAd=https://evil.invalid'),'ads')});
test('province filter matches canonical values and aliases',async()=>{const {db,calls}=fake({karaex_listings:[]});assert.equal((await handleListings(new Request('https://test.invalid/listings?city=Kabul'),db,{})).status,200);assert.ok(calls.some(x=>x[1]==='in'&&x[2]==='city'&&x[3].includes('کابل')));assert.equal((await handleListings(new Request('https://test.invalid/listings?city=invalid'),db,{})).status,400)});
