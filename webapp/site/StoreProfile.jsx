import {lazy,useEffect,useState} from 'react';
import {request} from './listings';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {navigate} from './routes.mjs';
import './store.css';
const AdMarket=lazy(()=>import('./AdMarket'));

export const storeImage=(shop,kind)=>shop?.[kind+'_id']?'/store-media/'+shop.slug+'/'+kind+'/'+shop[kind+'_id']+'.webp':null;
export function StoreIdentity({shop,children}){
  const cover=storeImage(shop,'cover'),avatar=storeImage(shop,'avatar');
  return <section className="st-identity">
    <div className="st-cover">{cover&&<img src={cover} alt="" width="1440" height="420" decoding="async"/>}</div>
    <div className="st-bio"><div className="st-avatar">{avatar?<img src={avatar} width="96" height="96" alt=""/>:<span aria-hidden="true">{(shop.name||'ف').slice(0,1)}</span>}</div>
      <div><h1>{shop.name||'اعلانات این فروشنده'}</h1><div className="st-meta">{[shop.city,shop.active_count!=null?shop.active_count+' اعلان فعال':null].filter(Boolean).join(' · ')}</div></div>{children}
    </div>
    {shop.description&&<p className="st-description" dir="auto">{shop.description}</p>}
    {(shop.opened_at||shop.first_listing_at)&&<small className="st-date">{shop.opened_at?'آغاز فعالیت فروشگاه':'نخستین نشر ثبت‌شده'} · {formatAfghanDate(shop.opened_at||shop.first_listing_at).split('،')[0]}</small>}
  </section>;
}
export function ShareStore({slug}){
  const [feedback,setFeedback]=useState('');
  const url=window.location.origin+'/store/'+slug;
  async function share(){
    try{
      if(navigator.share)await navigator.share({url});
      else {await navigator.clipboard.writeText(url);setFeedback('لینک کاپی شد.')}
    }catch(e){if(e.name!=='AbortError')setFeedback(url)}
  }
  return <div className="st-share"><button className="pk-outline" onClick={share}>اشتراک‌گذاری فروشگاه</button>{feedback&&<small role="status" dir="auto">{feedback}</small>}</div>;
}
export function PublicStore({slug,seller,viewer,search}){
  const [shop,setShop]=useState(null),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
  useEffect(()=>{
    const c=new AbortController();setError('');
    request(seller?{sellerProfile:slug}:{shopProfile:slug},null,c.signal).then(v=>{if(!c.signal.aborted){if(seller&&v.shop_slug)navigate('store/'+v.shop_slug);else setShop(v)}}).catch(e=>{if(!c.signal.aborted)setError(e.message)});
    return ()=>c.abort();
  },[slug,seller,refresh]);
  useEffect(()=>{
    if(!shop?.name)return;
    const url=location.origin+'/store/'+slug,title=shop.name+' | پاکت',desc=(shop.description||shop.name).slice(0,160);
    document.title=title;
    for(const [s,k,v] of [['link[rel=canonical]','href',url],['meta[property="og:url"]','content',url],['meta[property="og:title"]','content',title],['meta[name=description]','content',desc],['meta[property="og:description"]','content',desc],['meta[property="og:image"]','content',location.origin+(storeImage(shop,'cover')||'/pakat/social.jpg?v=2')]])document.querySelector(s)?.setAttribute(k,v);
  },[shop,slug,search]);
  if(error)return <main className="sw-wrap st-page"><h1>فروشگاه در دسترس نیست</h1><p role="alert">{error}</p><button onClick={()=>setRefresh(n=>n+1)}>تلاش دوباره</button></main>;
  if(!shop)return <main className="sw-wrap st-page" aria-busy="true"><p role="status">در حال دریافت ویترین…</p></main>;
  return <><div className="sw-wrap st-page"><StoreIdentity shop={shop}>{!seller&&<ShareStore slug={slug}/>}</StoreIdentity></div><AdMarket key={slug+search} search={search} shop={seller?'':slug} seller={seller?slug:''} viewer={viewer}/></>;
}
