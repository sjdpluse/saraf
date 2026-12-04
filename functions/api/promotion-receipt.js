import {imagePart,listingRequest} from './gallery-save.js';

const maxBytes=2000000;
const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(error,status)=>Response.json({error},{status,headers:privateHeaders});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const key=(id,digest)=>'private/promotions/'+id+'/'+digest+'.webp';
export async function onRequest({request,env}){
  const url=new URL(request.url),auth=request.headers.get('Authorization')||'',id=url.searchParams.get('id');
  if(request.method!=='POST')return fail('METHOD',405);
  if(request.headers.get('Origin')!==url.origin)return fail('ORIGIN',403);
  if(!/^Bearer [\w.-]{1,8192}$/.test(auth))return fail('AUTH',401);
  if(!env.PAKAT_MEDIA_GATE||!env.PAKAT_IMAGES)return fail('STORAGE',503);
  if(!uuid.test(id))return fail('INVALID',400);
  const api=(action,extra={})=>listingRequest(auth,env.PAKAT_MEDIA_GATE,{action,id,...extra});
  try{
    if(url.searchParams.get('view')==='1'){
      const result=await api('promo-read');
      if(!result.ok)return result;
      const {digest}=await result.json();
      if(!/^[0-9a-f]{64}$/.test(digest))return fail('MISSING',404);
      const receipt=await env.PAKAT_IMAGES.get(key(id,digest));
      return receipt?new Response(receipt.body,{headers:{...privateHeaders,'Content-Type':'image/webp'}}):fail('STORAGE',503);
    }
    const ref=(request.headers.get('X-Pakat-Reference')||'').trim().toUpperCase();
    if(!/^[A-Z0-9][A-Z0-9_-]{3,63}$/.test(ref))return fail('REFERENCE',400);
    if(request.headers.get('Content-Type')!=='image/webp'||!request.body)return fail('IMAGE_FORMAT',400);
    if(Number(request.headers.get('Content-Length'))>maxBytes)return fail('SIZE',413);
    const reader=request.body.getReader(),parts=[];let size=0;
    for(;;){
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;if(size>maxBytes){await reader.cancel();return fail('SIZE',413)}
      parts.push(value);
    }
    const bytes=await imagePart(new Blob(parts,{type:'image/webp'}),maxBytes,2000).catch(()=>null);
    if(!bytes)return fail('IMAGE_FORMAT',400);
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
    const info={ref,digest},reserved=await api('promo-reserve',info);
    if(!reserved.ok)return reserved;
    if(!(await reserved.json()).done){
      await env.PAKAT_IMAGES.put(key(id,digest),bytes,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'image/webp'}});
      const submitted=await api('promo-submit',info);
      if(!submitted.ok)return submitted;
    }
    return Response.json({ok:true},{headers:privateHeaders});
  }catch{return fail('STORAGE',503)}
}
