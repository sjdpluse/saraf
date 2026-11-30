import {canonicalOrigin,pageHref,publicTitles,privatePages} from './routes.mjs';
export const defaultDescription='پاکت، ویترین دیجیتال شما. اعلانات کالا، موتر، ملک، کار و خدمات را در افغانستان جست‌وجو و نشر کنید و نرخ ارز و طلا را ببینید.';
export function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export function pageMeta(page,ad){
  const title=ad?.title?ad.title+' | پاکت':(publicTitles[page]||'پاکت')+' | Pakat';
  const description=ad?.description?String(ad.description).replace(/\s+/g,' ').trim().slice(0,160):page==='ads'?defaultDescription:(publicTitles[page]||'حساب پاکت')+' — ویترین دیجیتال شما';
  return {title,description,url:canonicalOrigin+pageHref(page),image:canonicalOrigin+(ad?.gallery?.[0]&&ad.gallery[0]!=='legacy'?'/media/'+ad.id+'/'+ad.gallery[0]+'/display.webp':'/pakat/social.jpg?v=2'),indexable:Object.hasOwn(publicTitles,page)||!!ad};
}
export function staticHtml(html,page){
  const m=pageMeta(page),e=escapeHtml;
  const attr=(selector,value)=>{const re=new RegExp('(<meta '+selector+' content=")[^"]*(">)');html=html.replace(re,(_,a,b)=>a+e(value)+b)};
  html=html.replace(/<title>[^<]*<\/title>/,()=>'<title>'+e(m.title)+'</title>');
  html=html.replace(/(<link rel="canonical" href=")[^"]*(")/,(_,a,b)=>a+e(m.url)+b);
  attr('name="description"',m.description);attr('property="og:title"',m.title);attr('property="og:description"',m.description);attr('property="og:url"',m.url);
  if(!m.indexable)html=html.replace('</head>','<meta name="robots" content="noindex,follow"></head>');
  return html;
}
export function sitemapXml(){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(publicTitles).map(p=>'<url><loc>'+escapeHtml(canonicalOrigin+pageHref(p))+'</loc></url>').join('')+'</urlset>\n'}
