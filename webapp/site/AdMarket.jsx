import {useEffect,useState} from 'react';
import {Tag,MapPin,Plus,Storefront,SquaresFour} from './icons';
import {categories,priceLabel,request} from './listings';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {galleryOf,mediaUrl} from './media/photos';
import Skeleton from './Skeleton';
import useListingLikes from './useListingLikes';
import {navigate} from './routes.mjs';
import {emptyFilters,readListingFilters,listingDestination,activeFilterCount} from './listingSearch.mjs';


function Photo({ad}){
  const Icon=categories[ad.category]?.[1]||Tag;
  const cover=galleryOf(ad)[0];
  return cover?<img className="ad-thumb" src={mediaUrl(ad.id,cover,'thumb')} alt="" width="640" height="480" loading="lazy" decoding="async"/>:
    <div className="ad-thumb ad-placeholder"><Icon size={36} aria-hidden="true"/></div>;
}
export default function AdMarket({mine,viewer,category='',shop='',search=window.location.search}){
  const page=mine?'my-ads':shop?'shops/'+shop:category?'category/'+category:'ads';
  const [filters]=useState(()=>readListingFilters(search,page));
  const [rows,setRows]=useState([]),[next,setNext]=useState(null),[before,setBefore]=useState('');
  const [busy,setBusy]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  const [featured,setFeatured]=useState([]);
  useEffect(()=>{
    if(mine||shop||filters.sort!=='latest')return;
    const controller=new AbortController();let timeout;
    async function update(){
      try{
        const result=await request({...filters,placement:'featured'},null,controller.signal);
        if(controller.signal.aborted)return;
        const active=result.items.filter(ad=>Date.parse(ad.featured_until)>Date.now());setFeatured(active);
        clearTimeout(timeout);
        if(active.length)timeout=setTimeout(update,Math.max(100,Math.min(3600000-Date.now()%3600000+100,...active.map(ad=>Date.parse(ad.featured_until)-Date.now()+100))));
      }catch{if(!controller.signal.aborted)setFeatured(previous=>previous.filter(ad=>Date.parse(ad.featured_until)>Date.now()))}
    }
    const visible=()=>{if(!document.hidden)void update()};
    void update();document.addEventListener('visibilitychange',visible);
    return ()=>{controller.abort();clearTimeout(timeout);document.removeEventListener('visibilitychange',visible)};
  },[mine,shop,filters,retry]);
  const promoted=new Set(featured.map(ad=>ad.id)),ordinary=rows.filter(ad=>!promoted.has(ad.id));
  const likes=useListingLikes([...featured,...ordinary],viewer);
  useEffect(()=>{
    const controller=new AbortController();
    setBusy(true);setError('');
    request({...filters,...shop&&{shop},...before&&{before}},mine?{action:'mine'}:null,controller.signal).then(result=>{
      if(controller.signal.aborted)return;
      setRows(previous=>before?[...previous,...result.items.filter(row=>!previous.some(old=>old.id===row.id))]:result.items);setNext(result.next);
    }).catch(e=>{if(!controller.signal.aborted)setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)});
    return ()=>controller.abort();
  },[mine,shop,filters,before,retry]);
  function applyFilters(values){const next=listingDestination(page,values);navigate(next.page,next.query)}
  const chips=[
    ['q',filters.q],['city',filters.city],
    ['currency',filters.currency==='AFN'?'افغانی':filters.currency==='USD'?'دالر':''],
    ['min',filters.min?'از '+filters.min:''],['max',filters.max?'تا '+filters.max:''],
    ['priceType',filters.priceType==='fixed'?'قیمت ثابت':filters.priceType==='negotiable'?'جورآمد':''],
    ['sort',filters.sort==='price-low'?'ارزان‌ترین':filters.sort==='price-high'?'گران‌ترین':'']
  ].filter(([,label])=>label);
  function remove(key){
    const next={...filters,[key]:emptyFilters[key]};
    if(key==='currency'){next.min='';next.max='';next.sort='latest'}
    applyFilters(next);
  }
  function card(ad){
      const {liked,count,pending}=likes.button(ad);
      return <article className="ad-card" key={ad.id}>
        <a className="pk-ad-link" href={'/ads/'+ad.id}>
          <Photo ad={ad}/><div className="pk-card-body"><h3>{ad.title}</h3>
          {ad.featured_until&&Date.parse(ad.featured_until)>Date.now()&&<span className="pk-featured">ویژه</span>}
          {mine&&ad.hidden_at&&<small>از بازار برداشته شده</small>}
          <p>{ad.excerpt||ad.description}</p><strong>{priceLabel(ad.price,ad.currency,ad.negotiable)}</strong>
          <div className="pk-card-meta"><span><MapPin size={15}/> {ad.city}</span><time>{formatAfghanDate(ad.created_at)}</time></div></div>
        </a><button type="button" className="pk-heart" aria-label={(liked?'برداشتن پسند از ':'پسندیدن ')+ad.title+'، '+count+' پسند'}
          title={viewer?'پسندیدن اعلان':'برای پسندیدن وارد حساب شوید'} aria-pressed={liked} disabled={pending} onClick={()=>likes.toggle(ad.id)}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill={liked?'currentColor':'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>
          <span>{count}</span></button>
        {mine&&<><a className="ad-manage" href={'/ad-edit/'+ad.id}>ویرایش یا برداشتن اعلان</a>{!ad.hidden_at&&<a className="ad-manage" href={'/my-shop?promote='+ad.id}>ارتقای اعلان</a>}</>}</article>;
  }
  return <main className="sw-wrap ad-market">
    <div className={"ad-heading"+(!mine&&!shop?" pk-marketplace-welcome":"")}>
      <div><h1>{mine?'اعلانات من':'بازار اعلانات'}</h1>{!mine&&!shop&&<p>ویترین دیجیتال شما</p>}</div>
      <div className="ad-actions"><a className="ad-account-link" href={mine?'/ads':'/my-ads'}>{mine?'بازار اعلانات':'اعلانات من'}</a>
        <a className="ad-cta" href="/ad-new"><Plus size={17}/>ثبت اعلان</a></div>
    </div>
    {mine&&<p><a href="/my-shop">مدیریت فروشگاه من</a></p>}
    <div className="ad-layout"><aside className="ad-categories"><h2>دسته‌بندی‌ها</h2>
    <nav className="pk-categories" aria-label="دسته‌بندی اعلانات">{[['','همهٔ اعلانات',SquaresFour],...Object.entries(categories).map(([id,[label,Icon]])=>[id,label,Icon])].map(([id,label,Icon])=>
      <button key={id} type="button" aria-pressed={filters.category===id} onClick={()=>applyFilters({...filters,category:id})}><Icon size={18}/>{label}</button>)}</nav></aside>
    <section className="ad-results" aria-label="نتایج اعلانات">
    {!!featured.length&&<section className="pm-featured-shelf" aria-label="اعلانات ویژه"><h2>اعلانات ویژه</h2><div className="ad-grid">{featured.map(card)}</div></section>}
    <h2>{mine?'اعلانات ثبت‌شده':Object.entries(filters).some(([k,v])=>k!=='sort'&&!!v)||filters.sort!=='latest'?'نتیجهٔ جست‌وجو':'تازه‌ترین اعلانات'}</h2>
    {chips.length>0&&<div className="pk-applied-filters" aria-label="فیلترهای فعال">{chips.map(([key,label])=><button key={key} type="button" aria-label={'حذف '+label} onClick={()=>remove(key)}><span>{label}</span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>)}{activeFilterCount(filters)>1&&<button type="button" onClick={()=>applyFilters({...emptyFilters,q:filters.q,category:filters.category})}>پاک کردن فیلترها</button>}</div>}
    {likes.error&&<p role="alert">{likes.error}</p>}
    <div className="ad-grid">{ordinary.map(card)}</div>
    {busy&&<Skeleton cards label="در حال دریافت اعلانات…"/>}
    {error&&<p role="alert">{error} <button className="sw-text-button" onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button></p>}
    {!busy&&!error&&!rows.length&&<p className="ad-empty"><Storefront size={36} aria-hidden="true"/>{Object.entries(filters).some(([k,v])=>k!=='sort'&&!!v)||filters.sort!=='latest'?'اعلانی با این مشخصات پیدا نشد.':mine?'هنوز اعلان ثبت نکرده‌اید.':'هنوز اعلانی منتشر نشده است.'}</p>}
    {!busy&&!error&&next&&<button className="sw-text-button" onClick={()=>{setBusy(true);setBefore(String(next))}}>اعلانات بیشتر</button>}
    </section></div>
  </main>;
}
