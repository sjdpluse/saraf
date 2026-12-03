import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../../functions/api/promotion-receipt.js';
import {onRequest as publicImage} from '../../functions/media/[[path]].js';
import {promotionAction} from '../../supabase/functions/saraf-website/promotions.ts';

const origin='https://pakataf.pages.dev',id='660104c4-9dfa-4897-bc22-2176aabfecac';
const webp=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
function makeReceipt({view=false,method='POST',headers={},body=webp}={}){
  return new Request(origin+'/api/promotion-receipt?id='+id+(view?'&view=1':''),{method,
    headers:{Origin:origin,Authorization:'Bearer kt.test','Content-Type':'image/webp','X-Pakat-Reference':'TEST-400',...headers},...method==='POST'&&!view&&{body}});
}
test('receipt access, byte limits and format are checked before storage',async()=>{
  const env={PAKAT_MEDIA_GATE:'internal',PAKAT_IMAGES:{}};
  async function status(options){return (await onRequest({request:makeReceipt(options),env})).status}
  assert.equal(await status({method:'GET'}),405);
  assert.equal(await status({headers:{Origin:'https://example.org'}}),403);
  assert.equal(await status({headers:{Authorization:''}}),401);
  assert.equal(await status({body:new Uint8Array(2000001)}),413);
  assert.equal(await status({body:new Uint8Array(20)}),400);
});
test('R2 and invoice submission are retryable, private receipt reads require authorization',async t=>{
  const objects=new Map(),steps=[];let failPut=true,done=false,allow=false,digest='';
  const env={PAKAT_MEDIA_GATE:'server-gate',PAKAT_IMAGES:{
    async put(k,v,opts){assert.match(k,/^private\/promotions\//);assert.equal(opts.onlyIf.etagDoesNotMatch,'*');if(failPut){failPut=false;throw Error('transient')}objects.set(k,v)},
    async get(k){return objects.has(k)?{body:objects.get(k)}:null}
  }};
  t.mock.method(globalThis,'fetch',async(_,options)=>{
    assert.equal(options.headers['X-Pakat-Gate'],env.PAKAT_MEDIA_GATE);
    const x=JSON.parse(options.body);steps.push(x.action);
    if(x.action==='promo-read')return Response.json(allow?{digest}:{error:'FORBIDDEN'},{status:allow?200:403});
    digest=x.digest;if(x.action==='promo-submit')done=true;return Response.json({done});
  });
  async function run(view=false){return onRequest({env,request:makeReceipt({view})})}
  assert.equal((await run()).status,503);assert.deepEqual(steps,['promo-reserve']);
  assert.equal((await run()).status,200);assert.equal((await run()).status,200);
  assert.deepEqual(steps,['promo-reserve','promo-reserve','promo-submit','promo-reserve']);assert.equal(objects.size,1);
  assert.equal((await run(true)).status,403);allow=true;const response=await run(true);
  assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control'),/private.*no-store/);assert.deepEqual(Buffer.from(await response.arrayBuffer()),webp);
  assert.equal((await publicImage({request:new Request(origin+'/media/private/promotions/'+id+'/'+digest+'.webp'),env})).status,404);
});
test('unprivileged identities cannot request payments queue or access the receipt bridge',async()=>{
  const db={from(table){assert.equal(table,'pakat_market_staff');return {select(){return this},eq(){return this},async maybeSingle(){return {data:null}}}}};
  assert.equal((await promotionAction(db,101,{action:'promo-admin'},{} ,'')).status,403);
  assert.equal((await promotionAction(db,101,{action:'promo-read',id},{},'')).status,403);
});
