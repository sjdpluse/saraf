const pattern=/^\/store-media\/([a-z0-9][a-z0-9-]{2,39})\/(avatar|cover)\/([a-f0-9-]{36})\.webp$/;
const endpoint='https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/listings';
export async function onRequest({request,env}){
  const url=new URL(request.url),match=url.pathname.match(pattern);
  const empty=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
  if(!match||!['GET','HEAD'].includes(request.method))return empty(404);
  if(!env.PAKAT_IMAGES)return empty(503);
  try{
    const profile=await fetch(endpoint+'?shopProfile='+match[1],{redirect:'manual',signal:AbortSignal.timeout(5000)});
    if(!profile.ok)return empty(profile.status===404?404:503);
    if((await profile.json())[match[2]+'_id']!==match[3])return empty(404);
    const key='stores/'+match[3]+'.webp';
    const obj=request.method==='GET'?await env.PAKAT_IMAGES.get(key):await env.PAKAT_IMAGES.head(key);
    if(!obj)return empty(404);
    return new Response(obj.body||null,{headers:{'Content-Type':'image/webp','Content-Length':String(obj.size),'ETag':obj.httpEtag,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}});
  }catch{return empty(503)}
}
