const id='[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const valid=new RegExp('^/media/('+id+'/'+id+'/(?:thumb|display)\\.webp)$');

export async function onRequest({request,env,waitUntil}) {
  const url=new URL(request.url), match=url.pathname.match(valid);
  if(!match || !['HEAD','GET'].includes(request.method))return new Response(null,{status:404});
  if(!env.PAKAT_IMAGES)return new Response(null,{status:503});
  url.search='';
  const key=new Request(url,{method:'GET'});
  const cache=caches.default;
  const hit=await cache.match(key);
  if(hit)return request.method==='HEAD'?new Response(null,hit):hit;
  // Only published attachments are accessible; hidden or removed listings fail closed.
  const [listing,photo]=match[1].split('/');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),5000);
  try{
    const gate=await fetch('https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/listings?'+new URLSearchParams({id:listing,view:'media-visible',photo}),{redirect:'manual',signal:controller.signal});
    if(gate.status===404)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
    if(!gate.ok||!(await gate.json()).visible)return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
  }catch(error){console.warn('Pakat media visibility request failed',error?.name);return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}finally{clearTimeout(timer)}
  const object=request.method==='HEAD'?await env.PAKAT_IMAGES.head(match[1]):await env.PAKAT_IMAGES.get(match[1]);
  if(!object)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
  const response=new Response(object.body||null,{headers:{'Content-Type':'image/webp','Content-Length':String(object.size),
    'Cache-Control':'public, max-age=60, s-maxage=60','ETag':object.httpEtag,'X-Content-Type-Options':'nosniff'}});
  if(request.method==='GET')waitUntil(cache.put(key,response.clone()));
  return response;
}
