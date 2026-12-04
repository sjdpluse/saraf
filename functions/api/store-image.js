import {imagePart,listingRequest} from './gallery-save.js';

const limits={avatar:[100000,384],cover:[320000,1440]};
const fail=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
async function readImage(request,max,side){
  if(request.headers.get('Content-Type')!=='image/webp'||!request.body)throw Error();
  const reader=request.body.getReader(),chunks=[];
  let size=0;
  while(true){
    const part=await reader.read();
    if(part.done)break;
    size+=part.value.byteLength;
    if(size>max){await reader.cancel();throw Error()}
    chunks.push(part.value);
  }
  return imagePart(new Blob(chunks,{type:'image/webp'}),max,side);
}
export async function onRequestPost({request,env,waitUntil}){
  const url=new URL(request.url),kind=url.searchParams.get('kind'),remove=url.searchParams.get('remove')==='1';
  const auth=request.headers.get('Authorization')||'';
  if(request.headers.get('Origin')!==url.origin)return fail('ORIGIN',403);
  if(!/^Bearer [\w.-]{1,8192}$/.test(auth))return fail('AUTH',401);
  if(!Object.hasOwn(limits,kind))return fail('INVALID',400);
  if(!env.PAKAT_IMAGES||!env.PAKAT_MEDIA_GATE)return fail('STORAGE',503);
  const call=body=>listingRequest(auth,env.PAKAT_MEDIA_GATE,body);
  const own=await call({action:'shop-own'});
  if(!own.ok)return own;
  const shop=await own.json();
  if(!shop||shop.hidden_at)return fail('FORBIDDEN',403);
  const previous=shop[kind+'_id']??null;
  if(previous!==(url.searchParams.get('previous')||null))return fail('STALE',409);
  const next=remove?null:crypto.randomUUID();
  if(next){
    const image=await readImage(request,...limits[kind]).catch(()=>null);
    if(!image)return fail('IMAGE_FORMAT',400);
    await env.PAKAT_IMAGES.put('stores/'+next+'.webp',image,{httpMetadata:{contentType:'image/webp'}});
  }
  const commit=await call({action:'store-image',kind,previous,next});
  if(!commit.ok){
    if(next&&commit.status>=400&&commit.status<500)waitUntil(env.PAKAT_IMAGES.delete('stores/'+next+'.webp'));
    return commit;
  }
  if(previous)waitUntil(env.PAKAT_IMAGES.delete('stores/'+previous+'.webp'));
  return Response.json({id:next},{headers:{'Cache-Control':'no-store'}});
}
