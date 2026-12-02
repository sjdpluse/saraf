import test from 'node:test';
import assert from 'node:assert/strict';
import {IMAGE_LIMITS,MAX_IMAGES,MAX_GALLERY_REQUEST} from '../site/media/imagePolicy.mjs';
import {photoGeometry,drawBrand,encodePhoto} from '../site/media/imageEncoder.mjs';
import {isHeif,openPhoto,loadImage} from '../site/media/imageDecoder.mjs';
import {imagePart,onRequestPost} from '../../functions/api/gallery-save.js';
import {galleryWrite} from '../../supabase/functions/saraf-website/gallery.ts';
import {onRequest as serveImage} from '../../functions/media/[[path]].js';

const listing='660104c4-9dfa-4897-bc22-2176aabfecac';
const photo='4da678bd-7688-41bb-bbf9-6a76369029e3';
const mutation='d31f9fe4-2a5b-43a3-97f8-c25aa561bf0d';
const origin='https://pakataf.pages.dev';
const env={TURNSTILE_SECRET:'local',PAKAT_MEDIA_GATE:'0'.repeat(64)};
const full=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
const file=(bytes=full)=>new File([bytes],'photo.webp',{type:'image/webp'});
function submit(order,options={}){
  const form=new FormData();
  form.set('listing',JSON.stringify({id:listing,mutation,operation:'create',revision:0,order}));
  for(const key of order.filter(x=>x.startsWith('new-'))){
    form.set(key+'-display',file());form.set(key+'-thumb',file());
  }
  return new Request(origin+'/api/gallery-save',{method:'POST',headers:{Origin:origin,Authorization:'Bearer fixture',...options},body:form});
}

test('WebP signature, RIFF bounds and dimensions are checked',async()=>{
  await imagePart(file(),IMAGE_LIMITS.thumb.bytes,IMAGE_LIMITS.thumb.side);
  const oversized=Buffer.from(full);oversized.writeUInt16LE(641,26);
  for(const bytes of [oversized,Buffer.from('not an image'),full.subarray(0,30)])await assert.rejects(imagePart(file(bytes),IMAGE_LIMITS.thumb.bytes,IMAGE_LIMITS.thumb.side));
});
test('ninth image, duplicates, cross-origin requests and missing R2 fail before network access',async()=>{
  for(const [request,status] of [[submit(Array.from({length:9},(_,i)=>'new-'+i)),400],
    [submit(['new-0','new-0']),400],[submit(['new-0']),503],[submit([],{Origin:'https://example.org'}),403]]){
    assert.equal((await onRequestPost({request,env})).status,status);
  }
});
test('unauthenticated and quota-exceeded requests cannot write R2',async(t)=>{
  let writes=0;
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({error:'RATE_LIMIT'},{status:429}));
  const missing=await onRequestPost({env,request:submit([],{Authorization:''})});
  assert.equal(missing.status,401);
  const res=await onRequestPost({env:{...env,PAKAT_IMAGES:{put(){writes++}}},request:submit(['new-0'])});
  assert.equal(res.status,429);assert.equal(mock.mock.callCount(),1);assert.equal(writes,0);
});
function simulate(t,{breakUpload=false,alreadyDone=false,expired=false}={}){
  const puts=[],writes=[],background=[];
  const readback={};
  t.mock.method(globalThis,'fetch',async(input,opts)=>{
    if(String(input).includes('siteverify'))return Response.json({success:true,hostname:expired?'example.org':'pakataf.pages.dev',action:'listing_save'});
    const body=JSON.parse(opts.body);writes.push(body);
    if(body.action==='prepare')return Response.json(alreadyDone?{done:true}:{ids:[photo],existing:['legacy']});
    if(body.action==='garbage')return Response.json([]);
    if(body.action==='commit'){readback.gallery=body.gallery;return Response.json({id:listing})}
    throw Error();
  });
  const bucket={put:async(key,bytes)=>{puts.push(key);if(breakUpload)throw Error('disconnected');assert.ok(bytes.byteLength)}};
  return {puts,writes,readback,background,run:()=>onRequestPost({request:submit(['new-0','legacy']),env:{...env,PAKAT_IMAGES:bucket},
    waitUntil:p=>background.push(p)})};
}
test('thumb and display go to R2 while only ordered identifiers go to PostgreSQL',async(t)=>{
  const sim=simulate(t);
  assert.equal((await sim.run()).status,200);
  assert.deepEqual(sim.readback.gallery,[photo,'legacy']);
  assert.equal(sim.puts.length,2);
  assert.ok(sim.puts.includes(listing+'/'+photo+'/thumb.webp'));
  await Promise.all(sim.background);
});
test('failed object upload leaves listing data untouched',async(t)=>{
  const sim=simulate(t,{breakUpload:true});
  const response=await sim.run();
  assert.equal(response.status,503);assert.deepEqual(await response.json(),{error:'STORAGE'});
  assert.equal(sim.writes.some(x=>x.action==='commit'),false);
  await Promise.all(sim.background);
});
test('authenticated submissions use the supported redirect mode and stop on a gateway redirect',async(t)=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push(url);
    assert.equal(options.redirect,'manual');
    return Response.redirect('https://example.org/',307);
  });
  const response=await onRequestPost({request:submit([]),env});
  assert.equal(response.status,502);assert.deepEqual(await response.json(),{error:'LISTING_SERVICE'});
  assert.equal(calls.length,1);assert.equal(new URL(calls[0]).hostname,'cvernmhpnsgdtegvblyc.supabase.co');
});
test('a retry after a lost success response does not duplicate the gallery',async(t)=>{
  const sim=simulate(t,{alreadyDone:true});assert.equal((await sim.run()).status,200);
  assert.equal(sim.puts.length,0);assert.equal(sim.writes.length,1);
});
test('successful publishing does not depend on Turnstile or a token',async(t)=>{
  const sim=simulate(t);
  assert.equal((await sim.run()).status,200);
  assert.equal(sim.writes[0].action,'prepare');
  await Promise.all(sim.background);
});
test('direct gateway writes are denied before database access',async()=>{
  const result=await galleryWrite(null,7,{action:'commit'},'',{});assert.equal(result.status,403);
});
test('another owner or a stale revision cannot start a write',async()=>{
  const data={owner_id:42,revision:2,gallery:['legacy']};
  const db={from(table){return {select(){return this},eq(){return this},async maybeSingle(){
    return {data:table==='pakat_media_gate'?{digest:'exists'}:data}}}}};
  const req={action:'prepare',operation:'edit',id:listing,revision:1,count:0,mutation};
  assert.equal((await galleryWrite(db,100,req,env.PAKAT_MEDIA_GATE,{})).status,404);
  assert.equal((await galleryWrite(db,42,req,env.PAKAT_MEDIA_GATE,{})).status,409);
});
test('published WebP uses edge caching and GET reuses the cached object',async(t)=>{
  const gate=t.mock.method(globalThis,'fetch',async(_url,options)=>{
    assert.equal(options.redirect,'manual');
    return Response.json({visible:true});
  });
  const prior=globalThis.caches,items=new Map(),pending=[];
  globalThis.caches={default:{match:async k=>items.get(k.url)?.clone(),put:async(k,r)=>items.set(k.url,r)}};
  try {
    let reads=0;
    const r2={get:async()=>{reads++;return {size:full.length,body:full,httpEtag:'"sample"'}}};
    const url=origin+'/media/'+listing+'/'+photo+'/display.webp';
    for(let i=0;i<2;i++){
      const result=await serveImage({request:new Request(url),env:{PAKAT_IMAGES:r2},waitUntil:p=>pending.push(p)});
      assert.equal(result.status,200);assert.equal(result.headers.get('Content-Type'),'image/webp');
      assert.match(result.headers.get('Cache-Control'),/s-maxage/);await Promise.all(pending);
    }
    assert.equal(reads,1);assert.equal(gate.mock.callCount(),1);
  }finally{globalThis.caches=prior}
});
test('all eight pairs are uploaded and committed in the selected order',async(t)=>{
  const ids=Array.from({length:8},()=>crypto.randomUUID());
  const order=['new-5','new-0','new-7','new-2','new-1','new-3','new-6','new-4'];
  const stored=new Map(),pending=[];let gallery;
  t.mock.method(globalThis,'fetch',async(input,opts)=>{
    if(String(input).includes('siteverify'))return Response.json({success:true,hostname:'pakataf.pages.dev',action:'listing_save'});
    const body=JSON.parse(opts.body);
    if(body.action==='prepare'){assert.equal(body.count,8);return Response.json({ids,existing:[]})}
    if(body.action==='garbage')return Response.json([]);
    gallery=body.gallery;return Response.json({id:listing});
  });
  const response=await onRequestPost({request:submit(order),env:{...env,PAKAT_IMAGES:{put:async(k,v)=>stored.set(k,v)}},
    waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  assert.equal(response.status,200);assert.equal(stored.size,16);assert.deepEqual(gallery,ids);
});

test('hidden or uncommitted images are not retrieved from R2 on cache miss',async(t)=>{
  const previous=globalThis.caches;globalThis.caches={default:{match:async()=>null}};
  try{t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:404}));const r=await serveImage({request:new Request(origin+'/media/'+listing+'/'+photo+'/display.webp'),env:{PAKAT_IMAGES:{get:async()=>{throw Error('hidden image was fetched')}}},waitUntil:()=>{}});assert.equal(r.status,404)}finally{globalThis.caches=previous}
});

test('media gateway redirects fail closed without retrieving R2 objects',async(t)=>{
  const previous=globalThis.caches;globalThis.caches={default:{match:async()=>null}};
  try{
    const gate=t.mock.method(globalThis,'fetch',async(_url,options)=>{
      assert.equal(options.redirect,'manual');return Response.redirect('https://example.org/',307);
    });
    let reads=0;
    const r=await serveImage({request:new Request(origin+'/media/'+listing+'/'+photo+'/display.webp'),env:{PAKAT_IMAGES:{get:async()=>{reads++;return null}}},waitUntil:()=>{}});
    assert.equal(r.status,503);assert.equal(r.headers.get('Cache-Control'),'no-store');
    assert.equal(reads,0);assert.equal(gate.mock.callCount(),1);
  }finally{globalThis.caches=previous}
});

test('thumbnail budget and server accept 640 pixels, reject 641, preserve eight-image capacity',async()=>{
  const max=Buffer.from(full);max.writeUInt16LE(640,26);
  assert.ok(await imagePart(file(max),IMAGE_LIMITS.thumb.bytes,IMAGE_LIMITS.thumb.side));
  const tooBig=Buffer.from(full);tooBig.writeUInt16LE(641,26);
  await assert.rejects(imagePart(file(tooBig),IMAGE_LIMITS.thumb.bytes,IMAGE_LIMITS.thumb.side));
  assert.ok(MAX_GALLERY_REQUEST>MAX_IMAGES*(IMAGE_LIMITS.thumb.bytes+IMAGE_LIMITS.display.bytes));
});
test('center crop matches market cards; Display retains aspect and never enlarges source',()=>{
  assert.deepEqual(photoGeometry(1920,1080,640,'thumb'),{sx:240,sy:0,sw:1440,sh:1080,width:640,height:480});
  assert.deepEqual(photoGeometry(1080,1920,640,'thumb'),{sx:0,sy:555,sw:1080,sh:810,width:640,height:480});
  assert.equal(photoGeometry(1080,1920,1600,'display').height,1600);
  assert.equal(photoGeometry(1080,1920,1600,'display').width,900);
  assert.equal(photoGeometry(200,150,640,'thumb').width,200);
});
test('brand mark is fully opaque, inset at physical top-left and Dari wordmark is centered below',()=>{
  const calls=[];const ctx={save(){},restore(){},measureText(){return {width:46}},translate(...a){calls.push(['translate',...a])},scale(...a){calls.push(['scale',...a])},beginPath(){},roundRect(...a){calls.push(['badge',...a])},fill(){},drawImage(...a){calls.push(['mark',this.globalAlpha,...a])},fillText(...a){calls.push(['text',this.globalAlpha,...a,this.fillStyle])}};
  drawBrand(ctx,{naturalWidth:144,naturalHeight:72},640,480);
  const mark=calls.find(x=>x[0]==='mark'),word=calls.find(x=>x[0]==='text'),inset=calls.find(x=>x[0]==='translate');
  assert.equal(mark[1],1);assert.equal(word[1],1);assert.equal(word[2],'پاکــت');
  assert.ok(inset[1]>0&&inset[2]>0);assert.ok(word[4]>mark[4]+mark[6]);assert.equal(word[3],mark[3]+mark[5]/2);assert.match(ctx.font,/875 11px "Pakat Dari"/);assert.equal(ctx.textAlign,'center');assert.equal(mark[5],36);assert.ok(word[5]<=mark[5]*.78);
  assert.equal(ctx.direction,'rtl');assert.equal(word.at(-1),'#102A43');assert.equal(calls.some(x=>x[0]==='badge'),false);
});
test('encoder starts at high thumbnail quality, respects cap and reduces dimensions on difficult pictures',async(t)=>{
  const calls=[];const previous=globalThis.document;
  const ctx={save(){},restore(){},fillRect(){},drawImage(){},measureText(){return {width:46}},translate(){},scale(){},beginPath(){},roundRect(){},fill(){},fillText(){}};
  globalThis.document={createElement(){return {width:0,height:0,getContext(){return ctx},toBlob(cb,type,q){calls.push([this.width,this.height,q]);cb(new Blob([new Uint8Array(this.width>560?100001:80000)],{type}))}}}};
  try{const blob=await encodePhoto({naturalWidth:1920,naturalHeight:1080},{naturalWidth:144,naturalHeight:72},'thumb');assert.equal(blob.size,80000);assert.deepEqual(calls[0],[640,480,.88]);assert.equal(calls.at(-1)[0],560)}finally{globalThis.document=previous}
});

test('mobile image loader uses load events, not Image.decode',async(t)=>{
  const old=globalThis.Image;
  globalThis.Image=class {naturalWidth=120;naturalHeight=80;set src(value){if(value)queueMicrotask(()=>this.onload?.())}decode(){throw Error('unsupported')}};
  try{assert.equal((await loadImage('blob:test')).naturalWidth,120)}finally{globalThis.Image=old}
});
test('native failure falls back to HEIF conversion including empty or generic MIME',async()=>{
  const file=new File([new Uint8Array([0,0,0,24,102,116,121,112,104,101,105,99,0,0,0,0])],'photo',{type:'application/octet-stream'});
  assert.equal(await isHeif(file),true);
  const jpg=new Blob(['converted'],{type:'image/jpeg'});let converted=0;
  const result=await openPhoto(file,{native:async input=>{if(input===file)throw Error('native');assert.equal(input,jpg);return {image:{width:100,height:80},close(){}}},convert:async input=>{assert.equal(input,file);converted++;return jpg}});
  assert.equal(converted,1);assert.equal(result.image.width,100);
});
test('regular photo with missing MIME is accepted by native decoder and invalid image has clear error',async()=>{
  const jpeg=new File(['photo'],'camera.jpg');let conversions=0;
  assert.equal((await openPhoto(jpeg,{native:async()=>({image:{width:100},close(){}}),convert:async()=>{conversions++}})).image.width,100);
  assert.equal(conversions,0);
  await assert.rejects(openPhoto(new File(['bad'],'broken.jpg'),{native:async()=>{throw Error('decode')}}),/خوانده نشد/);
});

import {createLocationRequest,normalizedPoint,locationMessage} from '../site/media/location.mjs';
test('GPS starts high accuracy automatically when called and respects manual cancel',()=>{
  let success,fail,options,points=[];
  const controller=createLocationRequest({getCurrentPosition(a,b,c){success=a;fail=b;options=c}});
  controller.request((p,a)=>points.push([p,a]),()=>{throw Error('unexpected failure')});
  assert.deepEqual(options,{enableHighAccuracy:true,timeout:15000,maximumAge:0});
  controller.cancel();success({coords:{latitude:34.5,longitude:69.2,accuracy:7}});
  assert.deepEqual(points,[]);
  controller.request((p,a)=>points.push([p,a]),()=>{throw Error('unexpected failure')});
  success({coords:{latitude:34.51234567,longitude:69.23456789,accuracy:11.3}});
  assert.deepEqual(points,[[{latitude:34.512346,longitude:69.234568},11]]);
  assert.deepEqual(normalizedPoint(34,181),{latitude:34,longitude:-179});
});
test('GPS failure gives actionable message, invalid coordinates rejected',()=>{
  let error;
  const controller=createLocationRequest({getCurrentPosition(a,b){b({code:1})}});
  controller.request(()=>{throw Error('unexpected location')},code=>error=locationMessage(code));
  assert.match(error,/اجازه/);assert.match(locationMessage(2),/GPS/);
  assert.equal(normalizedPoint(91,20),null);
});

test('Google Maps browser configuration is optional and never exposes server secrets',async()=>{
 const {onRequestGet}=await import('../../functions/api/gallery-config.js');
 const empty=await onRequestGet({env:{TURNSTILE_SECRET:'private',PAKAT_MEDIA_GATE:'private'}});
 assert.equal((await empty.json()).mapsKey,'');
 const configured=await onRequestGet({env:{GOOGLE_MAPS_API_KEY:'browser-key',TURNSTILE_SECRET:'private'}});
 const result=await configured.json();assert.equal(result.mapsKey,'browser-key');assert.equal(JSON.stringify(result).includes('private'),false);
});

test('account quota is checked before creating image reservations',async()=>{
 const calls=[];
 const db={from(table){return {select(){return this},eq(){return this},async maybeSingle(){return {data:table==='pakat_media_gate'?{digest:'exists'}:null}},insert(){throw Error('must not allocate')}}},async rpc(name,args){calls.push([name,args]);return {data:false}}};
 const res=await galleryWrite(db,42,{action:'prepare',operation:'create',id:listing,revision:0,count:8,mutation},env.PAKAT_MEDIA_GATE,{});
 assert.equal(res.status,429);assert.deepEqual(calls,[['pakat_reserve_listing_write',{p_owner:42,p_photos:8}]]);
});
