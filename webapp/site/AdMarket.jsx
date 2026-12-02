import {useEffect,useState} from 'react';
import {Tag,MapPin,Plus,MagnifyingGlass,Storefront,SquaresFour} from './icons';
import {categories,priceLabel,request} from './listings';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {latinDigits} from '../src/lib/digits.mjs';
import {galleryOf,mediaUrl} from './media/photos';
import Skeleton from './Skeleton';
import useListingLikes from './useListingLikes';
import {navigate} from './routes.mjs';
import ProvinceSelect from './ProvinceSelect';
import {canonicalProvince} from '../../supabase/functions/saraf-website/provinces.mjs';
import {PromotionButtons} from './MarketExtras';

const emptyFilters={q:'',city:'',category:'',currency:'',min:'',max:'',priceType:'',sort:'latest'};
function Photo({ad}){
  const Icon=categories[ad.category]?.[1]||Tag;
  const cover=galleryOf(ad)[0];
  return cover?<img className="ad-thumb" src={mediaUrl(ad.id,cover,'thumb')} alt="" width="640" height="480" loading="lazy" decoding="async"/>:
    <div className="ad-thumb ad-placeholder"><Icon size={36} aria-hidden="true"/></div>;
}
export default function AdMarket({mine,viewer,category='',shop=''}){
  const initial=()=>{const q=new URLSearchParams(window.location.search);return {...emptyFilters,category,q:q.get('q')||'',city:canonicalProvince(q.get('city')),currency:q.get('currency')||'',min:q.get('min')||'',max:q.get('max')||'',priceType:q.get('priceType')||'',sort:q.get('sort')||'latest'}};
  const [draft,setDraft]=useState(initial),[filters,setFilters]=useState(initial);
  const [rows,setRows]=useState([]),[next,setNext]=useState(null),[before,setBefore]=useState('');
  const [busy,setBusy]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  const likes=useListingLikes(rows,viewer);
  useEffect(()=>{
    const controller=new AbortController();
    setBusy(true);setError('');
    request({...filters,...shop&&{shop},...before&&{before}},mine?{action:'mine'}:null,controller.signal).then(result=>{
      if(controller.signal.aborted)return;
      setRows(previous=>before?[...previous,...result.items.filter(row=>!previous.some(old=>old.id===row.id))]:result.items);setNext(result.next);
    }).catch(e=>{if(!controller.signal.aborted)setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)});
    return ()=>controller.abort();
  },[mine,shop,filters,before,retry]);
  function applyFilters(values){
    if([values.min,values.max].some(v=>v&&!/^[0-9]{1,12}$/.test(v))){setError('قیمت را به عدد صحیح وارد کنید.');return}
    if((values.min||values.max||values.sort!=='latest')&&!values.currency){setError('برای مقایسه قیمت، واحد پول را انتخاب کنید.');return}
    if(values.min&&values.max&&Number(values.min)>Number(values.max)){setError('کمترین قیمت نباید از بیشترین قیمت بزرگ‌تر باشد.');return}
    setBefore('');setNext(null);setRows([]);setBusy(true);setDraft(values);setFilters({...values});
  }
  function search(e){e.preventDefault();applyFilters(draft)}
  return <main className="sw-wrap ad-market">
    <div className={"ad-heading"+(!mine&&!shop?" pk-marketplace-welcome":"")}>
      <div><h1>{mine?'اعلانات من':'بازار اعلانات'}</h1>{!mine&&!shop&&<p>ویترین دیجیتال شما</p>}</div>
      <div className="ad-actions"><a className="ad-account-link" href={mine?'/ads':'/my-ads'}>{mine?'بازار اعلانات':'اعلانات من'}</a>
        <a className="ad-cta" href="/ad-new"><Plus size={17}/>ثبت اعلان</a></div>
    </div>
    {mine&&<p><a href="/my-shop">مدیریت فروشگاه من</a></p>}
    <form className="ad-filters pk-advanced-filters" onSubmit={search}>
      <label className="sw-field">جست‌وجو<input type="search" placeholder="دنبال چه می‌گردید؟" maxLength={100} value={draft.q} onChange={e=>setDraft({...draft,q:latinDigits(e.target.value)})}/></label>
      <label className="sw-field">شهر یا ولایت<ProvinceSelect all value={draft.city} onChange={e=>setDraft({...draft,city:e.target.value})}/></label>
      <label className="sw-field">واحد پول<select value={draft.currency} onChange={e=>setDraft({...draft,currency:e.target.value})}><option value="">همه</option><option value="AFN">افغانی</option><option value="USD">دالر</option></select></label>
      <label className="sw-field">کمترین قیمت<input inputMode="numeric" pattern="[0-9]{1,12}" value={draft.min} onChange={e=>setDraft({...draft,min:latinDigits(e.target.value)})}/></label>
      <label className="sw-field">بیشترین قیمت<input inputMode="numeric" pattern="[0-9]{1,12}" value={draft.max} onChange={e=>setDraft({...draft,max:latinDigits(e.target.value)})}/></label>
      <label className="sw-field">نوع قیمت<select value={draft.priceType} onChange={e=>setDraft({...draft,priceType:e.target.value})}><option value="">همه</option><option value="fixed">ثابت</option><option value="negotiable">جورآمد</option></select></label>
      <label className="sw-field">ترتیب<select value={draft.sort} onChange={e=>setDraft({...draft,sort:e.target.value})}><option value="latest">تازه‌ترین</option><option value="price-low">ارزان‌ترین</option><option value="price-high">گران‌ترین</option></select></label>
      <button type="button" className="pk-outline" onClick={()=>applyFilters({...emptyFilters,category})}>پاک کردن فیلترها</button>
      <button className="sw-primary"><MagnifyingGlass/> جست‌وجو</button>
    </form>
    <div className="ad-layout"><aside className="ad-categories"><h2>دسته‌بندی‌ها</h2>
    <nav className="pk-categories" aria-label="دسته‌بندی اعلانات">{[['','همهٔ اعلانات',SquaresFour],...Object.entries(categories).map(([id,[label,Icon]])=>[id,label,Icon])].map(([id,label,Icon])=>
      <button key={id} type="button" aria-pressed={filters.category===id} onClick={()=>{if(!mine&&!shop&&id!==category){const q=new URLSearchParams();for(const [k,v] of Object.entries(filters))if(k!=='category'&&v)q.set(k,v);navigate(id?'category/'+id:'ads',q.size?'?'+q:'');}else applyFilters({...draft,category:id})}}><Icon size={18}/>{label}</button>)}</nav></aside>
    <section className="ad-results" aria-label="نتایج اعلانات">
    <h2>{mine?'اعلانات ثبت‌شده':Object.entries(filters).some(([k,v])=>k!=='sort'&&!!v)||filters.sort!=='latest'?'نتیجهٔ جست‌وجو':'تازه‌ترین اعلانات'}</h2>
    {likes.error&&<p role="alert">{likes.error}</p>}
    <div className="ad-grid">{rows.map(ad=>{
      const {liked,count,pending}=likes.button(ad);
      return <article className="ad-card" key={ad.id}>
        <a className="pk-ad-link" href={'/ads/'+ad.id}>
          <Photo ad={ad}/><div className="pk-card-body"><h3>{ad.title}</h3>
          {ad.featured_until&&Date.parse(ad.featured_until)>Date.now()&&<span className="pk-featured">Featured</span>}
          {mine&&ad.hidden_at&&<small>از بازار برداشته شده</small>}
          <p>{ad.excerpt||ad.description}</p><strong>{priceLabel(ad.price,ad.currency,ad.negotiable)}</strong>
          <div className="pk-card-meta"><span><MapPin size={15}/> {ad.city}</span><time>{formatAfghanDate(ad.created_at)}</time></div></div>
        </a><button type="button" className="pk-heart" aria-label={(liked?'برداشتن پسند از ':'پسندیدن ')+ad.title+'، '+count+' پسند'}
          title={viewer?'پسندیدن اعلان':'برای پسندیدن وارد حساب شوید'} aria-pressed={liked} disabled={pending} onClick={()=>likes.toggle(ad.id)}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill={liked?'currentColor':'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>
          <span>{count}</span></button>
        {mine&&<><a className="ad-manage" href={'/ad-edit/'+ad.id}>ویرایش یا برداشتن اعلان</a>{!ad.hidden_at&&<PromotionButtons id={ad.id}/>}</>}</article>;
    })}</div>
    {busy&&<Skeleton cards label="در حال دریافت اعلانات…"/>}
    {error&&<p role="alert">{error} <button className="sw-text-button" onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button></p>}
    {!busy&&!error&&!rows.length&&<p className="ad-empty"><Storefront size={36} aria-hidden="true"/>{Object.entries(filters).some(([k,v])=>k!=='sort'&&!!v)||filters.sort!=='latest'?'اعلانی با این مشخصات پیدا نشد.':mine?'هنوز اعلان ثبت نکرده‌اید.':'هنوز اعلانی منتشر نشده است.'}</p>}
    {!busy&&!error&&next&&<button className="sw-text-button" onClick={()=>{setBusy(true);setBefore(String(next))}}>اعلانات بیشتر</button>}
    </section></div>
  </main>;
}
