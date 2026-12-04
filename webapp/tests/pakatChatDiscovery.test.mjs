import test from 'node:test';import assert from 'node:assert/strict';
import {chatAction} from '../../supabase/functions/saraf-website/chat.ts';
import {branches,descendants} from '../../supabase/functions/saraf-website/categoryTree.mjs';
import {roots} from '../../supabase/functions/saraf-website/categoryRoots.mjs';
import {browseAttributes,listingAttributes} from '../../supabase/functions/saraf-website/discovery.mjs';
import {pageFromPath,pageHref} from '../site/routes.mjs';
import {listingDestination,readListingFilters} from '../site/listingSearch.mjs';
const id='cb6c7da4-b54b-431a-bd8e-6d7cff60e3aa',nonce='cfe4b777-6153-49a1-b35e-5a3d7ce820b1';
test('chat sender always comes from verified session and action cannot select a seller',async()=>{
 const calls=[];const db={rpc(name,args){calls.push([name,args]);return {data:{id}}}};
 const response=await chatAction(db,10,{action:'chat-send',ad:id,seller:100,actor:100,nonce,text:' hello '},{});
 assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
 assert.deepEqual(calls,[['pakat_chat_send',{p_actor:10,ad_id:id,tid:null,client_nonce:nonce,message:'hello'}]]);
 for(const body of [{ad:id,thread:id,text:'x',nonce},{ad:id,text:' ',nonce},{ad:id,text:'x',nonce:'bad'}])
  assert.equal((await chatAction(db,10,{...body,action:'chat-send'},{})).status,400);
 assert.equal((await chatAction(db,10,{action:'chat-window',thread:id,before:1,after:2},{})).status,400);
});
test('each branch works in browse and edit; an unrelated branch is invalid',()=>{
 for(const [category,groups] of Object.entries(branches)){
  assert.ok(Object.hasOwn(roots,category));assert.equal(pageFromPath(pageHref('category/'+category)),'category/'+category);
  for(const [key,,children] of groups){
   assert.deepEqual(descendants(category,key),[key,...children.map(x=>x[0])]);
   for(const slug of [key,...children.map(x=>x[0])])assert.equal(listingAttributes({category,subcategory:slug},null).subcategory,slug);
  }
 }
 assert.equal(listingAttributes({category:'jobs',subcategory:'cars'}),null);
 assert.deepEqual(listingAttributes({category:'goods'},{}),{subcategory:null,district:null,item_condition:null,rental_deposit:null});
 assert.equal(listingAttributes({category:'property',subcategory:'apartment-rent',rental_deposit:1000},null).rental_deposit,1000);
 assert.equal(listingAttributes({category:'property',subcategory:'apartment-sell',rental_deposit:1000},null),null);
 assert.equal(browseAttributes(new URLSearchParams('photos=yes'),'goods'),null);
 assert.equal(browseAttributes(new URLSearchParams('age=999'),'goods'),null);
 const dest=listingDestination('ads',{...readListingFilters('?photos=1&area=ناحیه&age=7&condition=used','ads'),category:'vehicles',sub:'cars'});
 const f=readListingFilters(dest.query,dest.page);assert.equal(f.photos,'1');assert.equal(f.age,'7');assert.equal(f.sub,'cars');
 assert.equal(pageFromPath('/messages'),'messages');assert.equal(pageFromPath('/seller/'+id),'seller/'+id);
});
