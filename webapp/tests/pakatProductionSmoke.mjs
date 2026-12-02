import assert from 'node:assert/strict';
const site='https://pakataf.pages.dev';
const gateway='https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/';
async function get(url,options={}){return fetch(url,{...options,signal:AbortSignal.timeout(20000),redirect:'error'})}
async function check(name,fn){await fn();console.log('PASS: '+name)}
await check('production config: R2 and Turnstile',async()=>{const r=await get(site+'/api/gallery-config');assert.equal(r.status,200);const j=await r.json();assert.equal(j.uploads,true);assert.ok(j.sitekey);});
await check('public routes and private SEO',async()=>{for(const path of ['/ads','/login','/ad-new']){const r=await get(site+path);assert.equal(r.status,200);const h=await r.text();assert.match(h,/<div id="root"/);if(path!='/ads')assert.match(h,/noindex/)}});
await check('Telegram configuration and unauthenticated session denial',async()=>{const r=await get(gateway+'config');assert.equal(r.status,200);assert.match(String((await r.json()).clientId),/^[1-9][0-9]{4,15}$/);for(const authorization of ['', 'Bearer kt.'+'0'.repeat(64), 'Bearer web.invalid']){const s=await get(gateway+'session',{method:'POST',headers:{Authorization:authorization,'Content-Type':'application/json'},body:'{}'});assert.equal(s.status,401)}});
const result=await get(gateway+'listings');assert.equal(result.status,200);const rows=(await result.json()).items;assert.ok(Array.isArray(rows));
await check('existing public listing and every R2 image variant',async()=>{for(const ad of rows.filter(x=>x.gallery?.length)){const r=await get(gateway+'listings?id='+ad.id);assert.equal(r.status,200);const detail=await r.json();assert.equal(detail.id,ad.id);for(const key of detail.gallery.filter(k=>k!=='legacy'))for(const variant of ['thumb','display']){const url=site+'/media/'+ad.id+'/'+key+'/'+variant+'.webp';const image=await get(url);assert.equal(image.status,200);assert.match(image.headers.get('content-type'),/^image\/webp/);const bytes=Buffer.from(await image.arrayBuffer());assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length<=(variant==='thumb'?100000:500000));const head=await get(url,{method:'HEAD'});assert.equal(head.status,200);assert.equal(Number(head.headers.get('content-length')),bytes.length);console.log(variant+' bytes='+bytes.length)}const page=await get(site+'/ads/'+ad.id);assert.equal(page.status,200);assert.match(await page.text(),/og:title/)}});
await check('production upload rejects missing or invalid authentication and cross-origin requests',async()=>{const id=crypto.randomUUID();function form(token){const f=new FormData();f.set('listing',JSON.stringify({id,mutation:crypto.randomUUID(),operation:'create',revision:0,order:[]}));if(token)f.set('challenge',token);return f}for(const [headers,token,status,code] of [[{Origin:site},null,401,'AUTH'],[{Origin:'https://example.invalid',Authorization:'Bearer fixture'},null,403,'ORIGIN'],[{Origin:site,Authorization:'Bearer web.invalid'},null,401,'INVALID_SESSION']]){const r=await get(site+'/api/gallery-save',{method:'POST',headers,body:form(token)});assert.equal(r.status,status);assert.equal((await r.json()).error,code)}const r=await get(gateway+'listings?id='+id);assert.equal(r.status,404)});
await check('public write API rejects unsigned requests',async()=>{const r=await get(gateway+'listings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'mine'})});assert.equal(r.status,401)});

await check('live marketplace currency filters and keyset price order',async()=>{
 for(const currency of ['AFN','USD'])for(const sort of ['price-low','price-high']){
  const r=await get(gateway+'listings?'+new URLSearchParams({currency,sort,min:'0',max:'999999999999'}));
  assert.equal(r.status,200);const {items}=await r.json();
  assert.ok(items.every(x=>x.currency===currency&&x.price!=null));
  for(let i=1;i<items.length;i++)assert.ok(sort==='price-low'?items[i].price>=items[i-1].price:items[i].price<=items[i-1].price);
 }
 for(const query of ['sort=price-low','currency=AFN&min=100&max=10','currency=AFN&sort=price-high&before=bad']){
   assert.equal((await get(gateway+'listings?'+query)).status,400)
 }
});
await check('marketplace writes require authentication and missing shop is not exposed',async()=>{
 for(const action of ['report','promote','shop-save','market-queue','market-review']){
  const r=await get(gateway+'listings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});assert.equal(r.status,401)
 }
 assert.equal((await get(gateway+'listings?shopProfile=qa-nonexistent-'+crypto.randomUUID().slice(0,8))).status,404)
});
await check('live gallery membership validation',async()=>{
 const ad=rows.find(x=>x.gallery?.some(k=>k!=='legacy'));assert.ok(ad);
 for(const photo of ad.gallery.filter(k=>k!=='legacy'))assert.equal((await get(gateway+'listings?'+new URLSearchParams({id:ad.id,view:'media-visible',photo}))).status,200);
 assert.equal((await get(gateway+'listings?'+new URLSearchParams({id:ad.id,view:'media-visible',photo:crypto.randomUUID()}))).status,404)
});

for(const ad of rows)for(const photo of ad.gallery||[])for(const variant of ['thumb','display']){const u=photo==='legacy'?gateway+'listings?id='+ad.id+'&view='+(variant==='thumb'?'thumbnail':'photo'):site+'/media/'+ad.id+'/'+photo+'/'+variant+'.webp';const r=await get(u);console.log('IMAGE',ad.id,photo,variant,r.status,r.headers.get('content-type'));assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^image\//);}

await check('production contact privacy and province selection',async()=>{
 for(const ad of rows){
   const r=await get(gateway+'listings?id='+ad.id);assert.equal(r.status,200);
   const detail=await r.json();for(const key of ['contact','whatsapp','telegram','owner_id'])assert.equal(Object.hasOwn(detail,key),false,'public contact field '+key);
   for(const auth of ['', 'Bearer web.invalid']){
     const post=await get(gateway+'listings',{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({action:'contacts',id:ad.id})});assert.equal(post.status,401);
   }
 }
 for(const city of ['کابل','Kabul','هرات']){
   const r=await get(gateway+'listings?'+new URLSearchParams({city}));assert.equal(r.status,200);
   const {items}=await r.json();assert.ok(items.every(a=>city==='هرات'?['هرات','Herat'].includes(a.city):['کابل','Kabul'].includes(a.city)));
 }
 assert.equal((await get(gateway+'listings?city=invalid-province')).status,400);
});
