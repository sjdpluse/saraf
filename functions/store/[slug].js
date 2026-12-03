const endpoint='https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/listings';
export async function onRequestGet({request,env,params}){
  const url=new URL(request.url),slug=params.slug;
  const shell=await env.ASSETS.fetch(new URL('/',url));
  if(!shell.ok)return shell;
  let data,status=404;
  if(/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)){
    try{
      const r=await fetch(endpoint+'?shopProfile='+slug,{redirect:'manual',signal:AbortSignal.timeout(5000)});
      status=r.ok?200:r.status===404?404:503;
      if(r.ok)data=await r.json();
    }catch{status=503}
  }
  const title=(data?.name||(status===404?'فروشگاه پیدا نشد':'فروشگاه در دسترس نیست'))+' | پاکت';
  const description=(data?.description||data?.name||'فروشگاه پاکت').slice(0,160);
  const canonical=url.origin+'/store/'+slug, image=data?.cover_id?url.origin+'/store-media/'+slug+'/cover/'+data.cover_id+'.webp':url.origin+'/pakat/social.jpg?v=2';
  const headers=new Headers(shell.headers);
  for(const key of ['Content-Length','Content-Encoding','ETag'])headers.delete(key);
  headers.set('Cache-Control',status===200?'public, max-age=30, s-maxage=60':'no-store');
  if(status!==200)headers.set('X-Robots-Tag','noindex');
  const rewrite=new HTMLRewriter().on('title',{element:e=>e.setInnerContent(title)});
  for(const [selector,attr,value] of [['link[rel=canonical]','href',canonical],['meta[name=description]','content',description],['meta[property="og:title"]','content',title],['meta[property="og:url"]','content',canonical],['meta[property="og:image"]','content',image],['meta[property="og:image:alt"]','content',data?.name||'پاکت'],['meta[property="og:description"]','content',description]]){
    rewrite.on(selector,{element:e=>e.setAttribute(attr,value)});
  }
  return rewrite.transform(new Response(shell.body,{status,headers}));
}
