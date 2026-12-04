import {lazy,Suspense,useEffect,useState,useRef} from 'react';
import {MapPin} from './icons';
import {categories,priceLabel,request} from './listings';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {latinDigits} from '../src/lib/digits.mjs';
import {galleryOf,mediaUrl} from './media/photos';
import Gallery from './media/Gallery';
import useListingLikes from './useListingLikes';
import PhotoPicker from './media/PhotoPicker';
import {saveListing} from './media/save';
import './media/gallery.css';
import Skeleton from './Skeleton';
import {navigate,pageHref} from './routes.mjs';
import {pageMeta} from './seo.mjs';
import ProvinceSelect from './ProvinceSelect';
import {canonicalProvince} from '../../supabase/functions/saraf-website/provinces.mjs';
import {ReportForm} from './MarketExtras';
import BranchSelect from './BranchSelect';
import PrivateNote from './PrivateNote';
import {categoryLabel as branchLabel} from '../../supabase/functions/saraf-website/categoryTree.mjs';
import {conditions,supportsCondition,rentalPeriod} from '../../supabase/functions/saraf-website/categoryRoots.mjs';
const ListingMap=lazy(()=>import('./media/ListingMap'));
function MapSection({point,onChange,autoLocate=false,mapsKey}){
  const [open,setOpen]=useState(!!point);
  return <section className="pk-map-section">
    <div className="pk-location-heading"><h2>{onChange?'محل فروش':'موقعیت فروشنده'}</h2>{onChange&&<small>اختیاری</small>}</div>
    {onChange&&!open&&<small>محل فروش در اعلان نمایش داده می‌شود.</small>}
    {open?<Suspense fallback={<div role="status">در حال بارگیری…</div>}><ListingMap point={point} onChange={onChange} autoLocate={autoLocate} mapsKey={mapsKey}/></Suspense>:
      <button className="pk-outline pk-location-add" type="button" onClick={()=>setOpen(true)}><MapPin size={18}/>{onChange?'افزودن موقعیت':'نمایش نقشه'}</button>}
    {onChange&&open&&<small>موقعیت انتخاب‌شده عمومی است.</small>}
    {!onChange&&point&&<a className="pk-map-directions" href={'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(point.latitude+','+point.longitude)} target="_blank" rel="noopener noreferrer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 11 18-8-8 18-2-8-8-2Z" strokeLinejoin="round"/></svg><span>مسیریابی</span><small dir="ltr">Google Maps ↗</small></a>}
  </section>;
}
const emptyForm={title:'',description:'',city:'',category:'goods',subcategory:'',district:'',item_condition:'',price:'',contact:'',whatsapp:'',telegram:'',currency:'AFN',negotiable:false};
function CategoryOptions(){return Object.entries(categories).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
function ShareListing(){
  const [message,setMessage]=useState('');
  async function share(){
    const url=window.location.href;
    try{
      if(navigator.share){await navigator.share({url});return}
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);setMessage('لینک کاپی شد.');return}
      setMessage(url);
    }catch(e){if(e.name!=='AbortError')setMessage(url)}
  }
  return <div className="pk-share-control"><button type="button" className="pk-detail-icon" aria-label="اشتراک اعلان" onClick={share}><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2" strokeLinecap="round" strokeLinejoin="round"/></svg></button>{message&&<span className="pk-share-message" role="status">{message}</span>}</div>;
}
function SellerContacts({id,viewer}){
  const [open,setOpen]=useState(false),[data,setData]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  useEffect(()=>{
    if(viewer&&new URLSearchParams(window.location.search).get('contact')==='1')setOpen(true);
  },[viewer]);
  useEffect(()=>{
    setData(null);setError('');
    if(!open||!viewer)return;
    const c=new AbortController();
    request({},{action:'contacts',id},c.signal).then(value=>{if(!c.signal.aborted)setData(value)})
      .catch(e=>{if(!c.signal.aborted)setError(e.message)});
    return()=>c.abort();
  },[open,viewer,id,retry]);
  const back='?'+new URLSearchParams({returnAd:id});
  return <section className="pk-detail-contact">
    <button type="button" className="pk-contact-reveal" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20 16.5v3a1.5 1.5 0 0 1-1.6 1.5C10.2 20.6 3.4 13.8 3 5.6A1.5 1.5 0 0 1 4.5 4h3l2 5-2.5 1.5a13 13 0 0 0 6.5 6.5l1.5-2.5 5 2Z" strokeLinejoin="round"/></svg>اطلاعات تماس<span aria-hidden="true">{open?'−':'+'}</span></button>
    {open&&(!viewer?<div className="pk-contact-gate"><p>برای دیدن اطلاعات تماس وارد حساب پاکت شوید.</p><a className="pk-outline" href={'/login'+back}>ورود</a><a className="pk-outline" href={'/register'+back}>ساخت حساب</a></div>:
      error?<div role="status"><p>{error}</p><button type="button" className="sw-text-button" onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button></div>:
      !data?<small role="status">در حال دریافت…</small>:<div className="pk-detail-contact-links">
        {data.contact&&<a className="pk-detail-call" href={'tel:'+data.contact}><span>تماس</span><bdi>{data.contact}</bdi></a>}
        {data.whatsapp&&<a href={'https://wa.me/'+data.whatsapp.slice(1)} target="_blank" rel="noopener noreferrer"><span>واتسپ</span><bdi>{data.whatsapp}</bdi></a>}
        {data.telegram&&<a href={'https://t.me/'+data.telegram} target="_blank" rel="noopener noreferrer"><span>تلگرام</span><bdi>@{data.telegram}</bdi></a>}
        {!data.contact&&!data.whatsapp&&!data.telegram&&<small>فروشنده از طریق پیام‌های پاکت پاسخ می‌دهد.</small>}
      </div>)}
  </section>
}
export function Detail({ad,viewer}){
  const likes=useListingLikes([ad],viewer),like=likes.button(ad);
  const category=categories[ad.category]?.[0],price=priceLabel(ad.price,ad.currency,ad.negotiable);
  const period=rentalPeriod(ad.category,ad.subcategory);
  const featured=ad.featured_until&&Date.parse(ad.featured_until)>Date.now();
  return <main className="sw-wrap ad-page pk-detail-page" dir="rtl">
    <nav className="pk-detail-crumb" aria-label="مسیر اعلان"><a href="/ads">بازار اعلانات</a>{category&&<><span aria-hidden="true">‹</span><a href={pageHref('category/'+ad.category)}>{category}</a></>}</nav>
    <article className="pk-detail-layout">
      <div className="pk-detail-media"><Gallery ad={ad}/></div>
      <section className="pk-detail-main" aria-labelledby="pk-detail-title">
        <header className="pk-detail-head">
          <div className="pk-detail-kicker"><small>{branchLabel(ad.category,ad.subcategory)||category}</small>{featured&&<span className="pk-featured">ویژه</span>}</div>
          <div className="pk-detail-title-row"><h1 id="pk-detail-title">{ad.title}</h1><div className="pk-detail-actions">
            <button type="button" className="pk-detail-icon" aria-label={like.liked?'برداشتن لایک':'پسندیدن اعلان'} aria-pressed={like.liked} disabled={like.pending} onClick={()=>likes.toggle(ad.id)}>
              <svg viewBox="0 0 24 24" width="21" height="21" fill={like.liked?'currentColor':'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 20.5S3 15 3 8.9C3 3.6 9.3 2.6 12 7c2.7-4.4 9-3.4 9 1.9 0 6.1-9 11.6-9 11.6Z"/></svg>{like.count>0&&<small>{like.count}</small>}
            </button><ShareListing/></div></div>
          {likes.error&&<small role="status">{likes.error}</small>}
          <div className="pk-detail-meta"><span><MapPin size={17}/>{[ad.city,ad.district].filter(Boolean).join('، ')}</span><time>{formatAfghanDate(ad.created_at)}</time></div>
          <div className="pk-detail-price">{period?'کرایهٔ '+period+' · ':''}{price}</div>{period&&ad.rental_deposit!=null&&<small>پول پیش · {priceLabel(ad.rental_deposit,ad.currency)}</small>}{ad.item_condition&&<small>وضعیت کالا · {conditions[ad.item_condition]}</small>}
        </header>
        <section className="pk-detail-description"><h2>توضیحات</h2><p>{ad.description}</p></section>
      </section>
      <aside className="pk-detail-side">
        {ad.shop&&<a className="sw-primary" href={'/purchases?ad='+ad.id}>درخواست خرید</a>}
        <a className="pk-chat-cta" href={'/messages?ad='+ad.id}>پیام به فروشنده</a>
        <SellerContacts id={ad.id} viewer={viewer}/>
        {viewer&&<PrivateNote key={ad.id+'-'+viewer} id={ad.id}/>}
        {!ad.shop&&ad.seller_page&&<a className="pk-detail-shop" href={'/seller/'+ad.seller_page}>سایر اعلانات این فروشنده</a>}
        {ad.shop&&<a className="pk-detail-shop" href={'/store/'+ad.shop.slug}><span><small>فروشگاه</small><strong>{ad.shop.name}</strong></span><span aria-hidden="true">‹</span></a>}
        {ad.latitude!=null&&ad.longitude!=null&&<div className="pk-detail-location"><MapSection point={{latitude:ad.latitude,longitude:ad.longitude}}/></div>}
        <ReportForm id={ad.id}/>
      </aside>
    </article>
  </main>;
}
export function Editor({ad}){
  const [id]=useState(()=>ad?.id||crypto.randomUUID());
  const [form,setForm]=useState(()=>ad?{...emptyForm,...ad,city:canonicalProvince(ad.city),contact:ad.contact||'',whatsapp:ad.whatsapp||'',telegram:ad.telegram||'',price:ad.price??'',negotiable:ad.negotiable||ad.price==null}:emptyForm);
  const [items,setItems]=useState(()=>galleryOf(ad).map(key=>({key,preview:mediaUrl(id,key,'thumb')}))),[busy,setBusy]=useState(''),[error,setError]=useState('');
  const [point,setPoint]=useState(()=>ad?.latitude!=null?{latitude:ad.latitude,longitude:ad.longitude}:null);
  const [confirm,setConfirm]=useState(false);
  const [settings,setSettings]=useState(null);
  const last=useRef(null),errorRef=useRef(null);
  useEffect(()=>{if(error)errorRef.current?.scrollIntoView({block:'nearest',behavior:'auto'})},[error]);
  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    const timeout=setTimeout(()=>controller.abort(),25000);
    setSettings(null);
    fetch('/api/gallery-config',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(config=>{if(active)setSettings(config)})
      .catch(()=>{if(active)setSettings({})}).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;clearTimeout(timeout);controller.abort()};
  },[]);
  function field(key){return {name:key,value:form[key],onChange:e=>{const value=latinDigits(e.target.value);setForm(previous=>({...previous,[key]:value}))}}}
  async function save(action){
    if(busy)return;
    setBusy(action);setError('');
    try {
      const clean=value=>value.trim().replace(/[\s()-]/g,'');
      const contact=clean(form.contact);
      const whatsapp=clean(form.whatsapp).replace(/^00/,'+').replace(/^0(?=[0-9]{9}$)/,'+93').replace(/^([1-9][0-9]{6,14})$/,'+$1');
      const telegram=form.telegram.trim().replace(/^@/,'');
      if(action!=='remove'){
        if(contact&&!/^\+?[0-9]{7,15}$/.test(contact))throw Error('شمارهٔ تماس را بررسی کنید.');
        if(whatsapp&&!/^\+[1-9][0-9]{6,14}$/.test(whatsapp))throw Error('شمارهٔ واتسپ را با کد کشور وارد کنید.');
        if(telegram&&!/^[a-z][a-z0-9_]{3,31}$/i.test(telegram))throw Error('آی‌دی تلگرام را با حروف انگلیسی، عدد یا خط زیر وارد کنید.');
      }
      const meta={id,title:form.title,city:form.city,description:form.description,contact:contact||null,whatsapp:whatsapp||null,telegram:telegram||null,
        latitude:point?.latitude??null,longitude:point?.longitude??null,currency:form.currency,negotiable:form.negotiable,
        category:form.category,subcategory:form.subcategory||null,district:form.district||null,item_condition:form.item_condition||null,rental_deposit:rentalPeriod(form.category,form.subcategory)&&form.rental_deposit!=null&&form.rental_deposit!==''?Number(form.rental_deposit):null,price:form.price===''?null:Number(form.price),operation:action,revision:ad?.revision??0};
      const selected=action==='remove'?[]:items;
      const signature=JSON.stringify([meta,selected.map(x=>x.key)]);
      if(last.current?.signature!==signature)last.current={signature,mutation:crypto.randomUUID()};
      await saveListing({...meta,mutation:last.current.mutation},selected);
      navigate(action==='remove'?'my-ads':'ad/'+id);
    }catch(e){setError(e instanceof TypeError?'اتصال قطع شد. عکس‌ها در این فرم باقی مانده‌اند.':e.message)}
    finally{setBusy('')}
  }
  const categoryLabel=categories[form.category]?.[0]||'';
  const period=rentalPeriod(form.category,form.subcategory);
  const pricePreview=form.price===''?(form.negotiable?'جورآمد':'قیمت محصول'):priceLabel(Number(form.price),form.currency,form.negotiable);
  return <main className="sw-wrap ad-page pk-editor-page pk-listing-studio" dir="rtl">
    <header className="pk-studio-header">
      <div><a className="ad-back" href={ad?'/my-ads':'/ads'}>{ad?'اعلانات من':'بازار اعلانات'} <span aria-hidden="true">‹</span></a>
      <h1>{ad?'ویرایش اعلان':'ثبت اعلان جدید'}</h1></div>
      <a className="pk-outline pk-studio-cancel" href={ad?'/my-ads':'/ads'}>انصراف</a>
    </header>
    <form className="ad-editor pk-editor pk-studio-form" onSubmit={e=>{e.preventDefault();save(ad?'edit':'create')}}>
      <fieldset disabled={!!busy}><div className="pk-studio-grid">
        <div className="pk-studio-main">
          <section className="pk-studio-card" aria-labelledby="listing-info">
            <h2 id="listing-info">مشخصات اعلان</h2>
            <label className="sw-field">عنوان<input required minLength={2} maxLength={100} placeholder="مثلاً آیفون 14، 128 گیگابایت" {...field('title')}/></label>
            <label className="sw-field">دسته‌بندی<select name="category" value={form.category} onChange={e=>setForm({...form,category:e.target.value,subcategory:'',item_condition:''})}><CategoryOptions/></select></label>
            <BranchSelect root={form.category} value={form.subcategory} onChange={subcategory=>setForm({...form,subcategory})}/>
            {supportsCondition(form.category)&&<label className="sw-field">وضعیت کالا<select {...field('item_condition')} value={form.item_condition||''}><option value="">انتخاب کنید (اختیاری)</option>{Object.entries(conditions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>}
            <label className="sw-field">توضیحات<textarea rows={5} required minLength={10} maxLength={3000} placeholder="مشخصات و وضعیت محصول را بنویسید." {...field('description')}/></label>
          </section>
          <section className="pk-studio-card pk-studio-media"><PhotoPicker items={items} onChange={setItems} enabled={settings?!!settings.uploads:undefined}
            locked={!!busy} onBusy={active=>setBusy(active?'photo':'')} onError={setError}/></section>
          <section className="pk-studio-card" aria-labelledby="listing-price">
            <h2 id="listing-price">قیمت</h2>
            <div className="sw-segments" role="group" aria-label="نوع قیمت">{[[false,'قیمت ثابت'],[true,'جورآمد']].map(([value,label])=>
              <button type="button" key={label} aria-pressed={form.negotiable===value} onClick={()=>setForm(previous=>({...previous,negotiable:value}))}>{label}</button>)}</div>
            <div className="pk-price-fields"><label className="sw-field">{(period?'کرایهٔ '+period:'مبلغ')+(form.negotiable?' (اختیاری)':'')}<input dir="ltr" inputMode="numeric" required={!form.negotiable} pattern="[0-9]{1,12}" placeholder="0" {...field('price')}/></label>
              <label className="sw-field">واحد پول<select {...field('currency')}><option value="AFN">افغانی (AFN)</option><option value="USD">دالر (USD)</option></select></label></div>
            {period&&<label className="sw-field">پول پیش به {form.currency==='USD'?'دالر':'افغانی'} (اختیاری)<input {...field('rental_deposit')} value={form.rental_deposit??''} dir="ltr" inputMode="numeric" pattern="[0-9]{1,12}" placeholder="0"/></label>}
          </section>
        </div>
        <aside className="pk-studio-side">
          <section className="pk-studio-card pk-studio-preview" aria-labelledby="listing-preview">
            <div className="pk-studio-card-title"><h2 id="listing-preview">پیش‌نمایش اعلان</h2><small>قبل از نشر</small></div>
            <div className="pk-preview-card">
              <div className="pk-preview-cover">{items[0]?<img src={items[0].preview} alt="عکس اصلی اعلان"/>:<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.8"/><path d="m3 17 5-5 4 4 4-5 5 6"/></svg>}</div>
              <div className="pk-preview-body"><small>{categoryLabel}</small><h3>{form.title.trim()||'عنوان اعلان شما'}</h3>
                <strong>{pricePreview}</strong><small><MapPin size={15}/>{form.city.trim()||'شهر یا ولایت'}</small></div>
            </div>
          </section>
          <section className="pk-studio-card" aria-labelledby="listing-location">
            <h2 id="listing-location">موقعیت</h2>
            <label className="sw-field">شهر یا ولایت<ProvinceSelect required {...field('city')}/></label>
            <label className="sw-field">محله یا ناحیه (اختیاری)<input {...field('district')} value={form.district||''} maxLength={60} placeholder="مثلاً دشت برچی"/></label>
            <MapSection point={point} onChange={setPoint} autoLocate={!ad} mapsKey={settings?settings.mapsKey||'':undefined}/>
          </section>
          <section className="pk-studio-card" aria-labelledby="listing-contact">
            <div className="pk-studio-card-title"><h2 id="listing-contact">راه‌های تماس</h2><small>اختیاری</small></div>
            <p>خریداران می‌توانند در پاکت به شما پیام بدهند. اگر تماس بیرون از سایت را هم می‌پذیرید، یکی از گزینه‌ها را اضافه کنید.</p>
            <label className="sw-field">شماره تماس<input dir="ltr" type="tel" maxLength={22} placeholder="07XXXXXXXX" {...field('contact')}/></label>
            <label className="sw-field">واتسپ<input dir="ltr" type="tel" maxLength={22} placeholder="+93" {...field('whatsapp')}/></label>
            <label className="sw-field">تلگرام<input dir="ltr" maxLength={33} placeholder="@username" {...field('telegram')}/></label>
            <small>راه‌های تماس برای اعضای پاکت قابل مشاهده است.</small>
          </section>
        </aside>
      </div>
      <div className="pk-studio-footer">
        {error&&<p className="pk-studio-error" ref={errorRef} role="alert">{error}</p>}
        <div className="pk-publish">
          <button className="ad-cta pk-studio-submit" disabled={!!busy}>{busy==='photo'?'آماده‌سازی عکس‌ها…':busy?'در حال ثبت…':ad?'ذخیره تغییرات':'نشر اعلان'}</button>
        </div>
      </div></fieldset>
    </form>
    {ad&&<div className="pk-studio-delete">{confirm?<p>اعلان از بازار برداشته شود؟ <button disabled={!!busy} onClick={()=>save('remove')}>بلی</button> <button disabled={!!busy} onClick={()=>setConfirm(false)}>انصراف</button></p>:
      <button className="sw-text-button" onClick={()=>setConfirm(true)}>برداشتن اعلان از بازار</button>}</div>}
  </main>;
}
export default function Classifieds({page,viewer}){
  const [loaded,setLoaded]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  const ad=loaded?.page===page?loaded.ad:null;
  const [view,id]=page.split('/');
  useEffect(()=>{if(view==='ad'&&ad){const m=pageMeta(page,ad);document.title=m.title;for(const [selector,value] of [['meta[property="og:title"]',m.title],['meta[property="og:description"]',m.description],['meta[name=description]',m.description],['meta[property="og:image"]',m.image]])document.querySelector(selector)?.setAttribute('content',value)}},[view,ad]);
  useEffect(()=>{
    if(!id)return;
    const controller=new AbortController();
    setError('');
    const own=view==='ad-edit';
    request({id},own?{action:'owned',id}:null,controller.signal).then(data=>{if(!controller.signal.aborted)setLoaded({page,ad:data})})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message)});
    return ()=>controller.abort();
  },[id,view,retry]);
  if(page==='ad-new')return <Editor key="new"/>;
  if(!ad&&!error)return <Skeleton label="در حال دریافت اعلان…"/>;
  if(!ad)return <main className="sw-wrap ad-page"><a href="/ads">بازار اعلانات</a><p role="status">{error||'در حال دریافت اعلان…'}</p>{error&&<button onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button>}</main>;
  return view==='ad-edit'?<Editor key={page} ad={ad}/>:<Detail key={page+'-'+(viewer||'guest')} ad={ad} viewer={viewer}/>;
}
