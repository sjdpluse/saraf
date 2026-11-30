import {pageFromPath,canonicalOrigin} from '../../webapp/site/routes.mjs';
import {pageMeta} from '../../webapp/site/seo.mjs';
const api='https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/listings';
export async function onRequestGet({request,env}){
  const url=new URL(request.url),page=pageFromPath(url.pathname);
  const shell=await env.ASSETS.fetch(new URL('/',url));
  if(!shell.ok)return shell;
  let ad=null,status=404;
  if(page.startsWith('ad/')){
    try{const r=await fetch(api+'?'+new URLSearchParams({id:page.slice(3)}),{signal:AbortSignal.timeout(5000)});
      if(r.ok){const data=await r.json();if(data?.id===page.slice(3)&&typeof data.title==='string'){ad=data;status=200}else status=503}
      else status=r.status===404?404:503;
    }catch{status=503}
  }
  const meta=pageMeta(page,ad);
  const headers=new Headers(shell.headers);headers.delete('Content-Length');headers.delete('ETag');headers.delete('Content-Encoding');
  headers.set('Cache-Control',status===200?'public, max-age=60, s-maxage=120':'no-store');
  if(status!==200)headers.set('X-Robots-Tag','noindex');
  const html=new Response(shell.body,{status,headers});
  const rewrite=new HTMLRewriter().on('title',{element:e=>e.setInnerContent(status===404?'اعلان پیدا نشد | پاکت':meta.title)})
    .on('link[rel=canonical]',{element:e=>e.setAttribute('href',meta.url)})
    .on('meta[name=description]',{element:e=>e.setAttribute('content',meta.description)})
    .on('meta[property="og:title"]',{element:e=>e.setAttribute('content',meta.title)})
    .on('meta[property="og:description"]',{element:e=>e.setAttribute('content',meta.description)})
    .on('meta[property="og:url"]',{element:e=>e.setAttribute('content',meta.url)})
    .on('meta[property="og:image"]',{element:e=>e.setAttribute('content',meta.image)})
    .on('meta[property="og:image:alt"]',{element:e=>e.setAttribute('content',ad?.title||'لوگوی پاکت')});
  if(ad)rewrite.on('#root',{element:e=>{e.prepend('<h1>'+escapeText(ad.title)+'</h1><p>'+escapeText(meta.description)+'</p>',{html:true})}});
  return rewrite.transform(html);
}
function escapeText(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
