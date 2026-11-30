import assert from 'node:assert/strict';
const api='https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/listings';
const rows=(await (await fetch(api)).json()).items;let failed=0;
for(const ad of rows)for(const photo of ad.gallery||[])if(photo!=='legacy'){
 const g=await fetch(api+'?'+new URLSearchParams({id:ad.id,view:'media-visible',photo}));console.log('gate',ad.id,photo,g.status,await g.text());
 for(const host of ['pakataf.pages.dev','karaex.pages.dev'])for(const variant of ['thumb','display']){
 const r=await fetch('https://'+host+'/media/'+ad.id+'/'+photo+'/'+variant+'.webp');const bytes=Buffer.from(await r.arrayBuffer());console.log(host,ad.id,photo,variant,r.status,r.headers.get('content-type'),bytes.length,r.ok?bytes.toString('ascii',0,12):bytes.toString().slice(0,200));if(r.status!==200||bytes.toString('ascii',8,12)!=='WEBP')failed++;
 }
}
assert.equal(failed,0);
