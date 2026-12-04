import {marketingMeta,photos} from './commerceContent.mjs';
import {services} from './serviceDirectory.mjs';
import {canonicalOrigin,pageHref,publicTitles} from './routes.mjs';
export const defaultDescription='پاکت، ویترین دیجیتال شما. اعلانات کالا، موتر، ملک، کار و خدمات را در افغانستان جست‌وجو و نشر کنید و نرخ ارز و طلا را ببینید.';
export function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export function pageMeta(page,ad){
  const info=marketingMeta[page];
  if(info)return {...info,url:canonicalOrigin+pageHref(page),image:canonicalOrigin+(page==='about'?photos.seller.src:'/pakat/social.jpg?v=2'),indexable:true};
  const title=ad?.title?ad.title+' | پاکت':(publicTitles[page]||'پاکت')+' | Pakat';
  const description=ad?.description?String(ad.description).replace(/\s+/g,' ').trim().slice(0,160):page==='ads'?defaultDescription:(publicTitles[page]||'حساب پاکت')+' — ویترین دیجیتال شما';
  return {title,description,url:canonicalOrigin+pageHref(page),image:canonicalOrigin+(ad?.gallery?.[0]&&ad.gallery[0]!=='legacy'?'/media/'+ad.id+'/'+ad.gallery[0]+'/display.webp':'/pakat/social.jpg?v=2'),indexable:Object.hasOwn(publicTitles,page)||!!ad};
}
export function marketingSchema(page){
  const meta=marketingMeta[page];
  if(!meta)return null;
  const url=canonicalOrigin+pageHref(page);
  const org={'@type':'Organization','@id':canonicalOrigin+'/#pakat',name:'پاکت',alternateName:'Pakat',url:canonicalOrigin+'/'};
  const entry={'@type':page==='about'?'AboutPage':page==='directory'?'CollectionPage':'WebPage','@id':url,url,name:meta.title,description:meta.description,inLanguage:'fa-AF',publisher:org};
  if(page==='about'){entry.mainEntity=org;entry.primaryImageOfPage=canonicalOrigin+photos.seller.src}
  if(page==='plans')entry.mainEntity={'@type':'Service',name:'عضویت ماهانهٔ فروشندهٔ پاکت',provider:org,serviceType:'ویترین آنلاین فروشنده',areaServed:{'@type':'Country',name:'Afghanistan'},offers:{'@type':'Offer',url,price:'250',priceCurrency:'AFN',priceSpecification:{'@type':'UnitPriceSpecification',price:'250',priceCurrency:'AFN',referenceQuantity:{'@type':'QuantitativeValue',value:1,unitCode:'MON'}}}};
  if(page==='directory')entry.mainEntity={'@type':'ItemList',itemListElement:services.map((s,i)=>({'@type':'ListItem',position:i+1,name:s.title,description:s.description,url:canonicalOrigin+(s.href||'/'+s.page)}))};
  return {'@context':'https://schema.org',...entry};
}
export function syncMarketingHead(doc,page){
  const schema=marketingSchema(page);let script=doc.getElementById('pakat-page-schema');
  if(schema){
    if(!script){script=doc.createElement('script');script.type='application/ld+json';script.id='pakat-page-schema';doc.head.append(script)}
    script.textContent=JSON.stringify(schema);
  }else script?.remove();
  let robots=doc.querySelector('meta[name="robots"]');
  if(!Object.hasOwn(publicTitles,page)&&!['ad','store','shops','seller'].includes(page.split('/')[0])){
    if(!robots){robots=doc.createElement('meta');robots.name='robots';doc.head.append(robots)}
    robots.content='noindex,follow';
  }else robots?.remove();
  doc.querySelector('meta[property="og:image:alt"]')?.setAttribute('content',page==='about'?photos.seller.alt:'لوگوی رسمی پاکت');
}
export function staticHtml(html,page,markup){
  const m=pageMeta(page),e=escapeHtml;
  const attr=(selector,value)=>{const re=new RegExp('(<meta '+selector+' content=")[^"]*(">)');html=html.replace(re,(_,a,b)=>a+e(value)+b)};
  html=html.replace(/<title>[^<]*<\/title>/,()=>'<title>'+e(m.title)+'</title>');
  html=html.replace(/(<link rel="canonical" href=")[^"]*(")/,(_,a,b)=>a+e(m.url)+b);
  attr('name="description"',m.description);attr('property="og:title"',m.title);attr('property="og:description"',m.description);attr('property="og:url"',m.url);
  attr('property="og:image"',m.image);
  if(page==='about')attr('property="og:image:alt"',photos.seller.alt);
  const schema=marketingSchema(page);
  if(schema)html=html.replace('</head>',()=>'<script type="application/ld+json" id="pakat-page-schema">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script></head>');
  if(markup)html=html.replace(/<div id="root">[\s\S]*?<!--pakat-root-end-->/,()=>'<div id="root">'+markup+'</div>');
  if(!m.indexable)html=html.replace('</head>','<meta name="robots" content="noindex,follow"></head>');
  return html;
}
export function sitemapXml(){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(publicTitles).map(p=>'<url><loc>'+escapeHtml(canonicalOrigin+pageHref(p))+'</loc></url>').join('')+'</urlset>\n'}
