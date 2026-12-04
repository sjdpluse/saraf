import {roots} from '../../supabase/functions/saraf-website/categoryRoots.mjs';
// Public website only. Telegram Mini App keeps its independent router.
export const publicTitles=Object.freeze({
  plans:'پلن فروشنده و تعرفه‌های پاکت',
  ads:'بازار اعلانات افغانستان',help:'راهنمای پاکت',market:'بازار ارز',metals:'طلا و نقره',convert:'مبدل ارز',directory:'فهرست خدمات',about:'دربارهٔ پاکت',terms:'شرایط استفاده',
  ...Object.fromEntries(Object.entries(roots).map(([id,label])=>['category/'+id,label]))
});
export const privatePages=new Set(['login','register','ad-new','my-ads','reviews','notifications','my-shop','market-admin','messages','saved','purchases']);
// Website-only retired routes; Telegram remains independent.
export const retiredPages=Object.freeze({history:'market',crypto:'market',buy:'market',sell:'market',orders:'my-ads',kyc:'my-ads',justmarkets:'directory','justmarkets-guide':'directory','justmarkets-verification':'directory','justmarkets-deposit':'directory'});
export function retiredTarget(page){return Object.hasOwn(retiredPages,page)?retiredPages[page]:null}
export function retiredRedirects(){return Object.entries(retiredPages).map(([old,target])=>'/'+old+' /'+target+' 301').join('\n')+'\n'}
const uuid='[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
export const adPath=new RegExp('^(ad|ad-edit)/'+uuid+'$','i');
const detailPath=new RegExp('^/ads/('+uuid+')$','i');
const categories=Object.keys(roots);
export const canonicalOrigin='https://pakataf.pages.dev';
export const sellerPath=new RegExp('^seller/'+uuid+'$','i');
export const shopPath=/^(?:store|shops)\/[a-z0-9][a-z0-9-]{2,39}$/;
export function knownPage(page){return Object.hasOwn(publicTitles,page)||privatePages.has(page)||adPath.test(page)||shopPath.test(page)||sellerPath.test(page)}
export function pageHref(page){
  page=retiredTarget(page)||page;
  if(page==='home'||page==='menu')page='ads';
  if(!knownPage(page))return '/ads';
  if(page.startsWith('category/'))return '/'+page.slice(9);
  if(page.startsWith('ad/'))return '/ads/'+page.slice(3);
  return '/'+page;
}
export function pageFromPath(pathname){
  const path=pathname.replace(/\/+$/,'')||'/';
  if(path==='/')return 'ads';
  const detail=path.match(detailPath);
  if(detail)return 'ad/'+detail[1];
  const name=path.slice(1);
  if(categories.includes(name))return 'category/'+name;
  return knownPage(name)&&!name.startsWith('category/')?name:'not-found';
}
export function legacyPage(location){
  if(location.pathname!=='/'||!location.hash.startsWith('#'))return null;
  const name=location.hash.slice(1);
  return knownPage(name)?name:null;
}
export function currentPage(location){return legacyPage(location)||pageFromPath(location.pathname)}
export function migrateLegacy(win){
  const location=win.location;
  const retired=retiredTarget(location.pathname.replace(/^\/+|\/+$/g,''))||(location.pathname==='/'?retiredTarget(location.hash.slice(1)):null);
  if(retired){win.history.replaceState(win.history.state,'',pageHref(retired));return}
  const old=legacyPage(location);
  if(old)win.history.replaceState(win.history.state,'',pageHref(old)+location.search);
}
export function navigate(page,query='',win=window){
  const path=pageHref(page)+query;
  if(win.location.pathname+win.location.search+win.location.hash===path)return;
  win.history.pushState(null,'',path);
  win.dispatchEvent(new Event('pakat:navigate'));
}
export function plainClick(e){return !e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey}
export function installNavigation(win,onChange){
  const click=e=>{
    if(!plainClick(e))return;
    const anchor=e.target?.closest?.('a[href]');
    if(!anchor||anchor.hasAttribute('download')||anchor.target&&anchor.target!=='_self')return;
    const url=new URL(anchor.href,win.location.href);
    if(url.origin!==win.location.origin||url.hash)return;
    const page=pageFromPath(url.pathname);
    if(page==='not-found')return;
    e.preventDefault();navigate(page,url.search,win);
  };
  win.document.addEventListener('click',click);
  for(const event of ['popstate','hashchange','pakat:navigate'])win.addEventListener(event,onChange);
  return ()=>{win.document.removeEventListener('click',click);for(const event of ['popstate','hashchange','pakat:navigate'])win.removeEventListener(event,onChange)};
}

// Only a valid local listing ID can be a login return target.
export function contactReturn(search){const id=new URLSearchParams(search).get('returnAd')||'';return adPath.test('ad/'+id)?'ad/'+id:'ads'}
