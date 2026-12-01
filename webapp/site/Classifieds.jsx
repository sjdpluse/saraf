import {lazy,Suspense,useEffect,useState,useRef} from 'react';
import {MapPin} from './icons';
import {categories,priceLabel,request} from './listings';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {latinDigits} from '../src/lib/digits.mjs';
import {galleryOf,mediaUrl} from './media/photos';
import Gallery from './media/Gallery';
import Challenge from './media/Challenge';
import PhotoPicker from './media/PhotoPicker';
import {saveListing} from './media/save';
import './media/gallery.css';
import Skeleton from './Skeleton';
import {navigate} from './routes.mjs';
import {pageMeta} from './seo.mjs';
import {ReportForm} from './MarketExtras';
const ListingMap=lazy(()=>import('./media/ListingMap'));
function MapSection({point,onChange,autoLocate=false}){
  const [open,setOpen]=useState(!!onChange);
  return <section className="pk-map-section"><h2>موقعیت روی نقشه</h2>
    {onChange&&<small>موقعیت فعلی با اجازهٔ شما دریافت می‌شود. نقطه‌ای که هنگام نشر تأیید می‌کنید در اعلان عمومی نمایش داده می‌شود؛ در صورت نیاز محل را تغییر دهید یا حذف کنید.</small>}
    {open?<Suspense fallback={<div className="pk-map" role="status">در حال بارگیری نقشه…</div>}><ListingMap point={point} onChange={onChange} autoLocate={autoLocate}/></Suspense>:
      <button className="pk-outline" type="button" onClick={()=>setOpen(true)}><MapPin size={18}/>{onChange?(point?'ویرایش موقعیت':'انتخاب محل روی نقشه'):'نمایش محل روی نقشه'}</button>}
    {!onChange&&point&&<a className="ad-back" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(point.latitude+','+point.longitude)} target="_blank" rel="noopener noreferrer">باز کردن در Google Maps</a>}
  </section>;
}
const emptyForm={title:'',description:'',city:'',category:'goods',price:'',contact:'',whatsapp:'',telegram:'',currency:'AFN',negotiable:false};
function CategoryOptions(){return Object.entries(categories).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
function Detail({ad}){
  return <main className="sw-wrap ad-page"><a href="/ads" className="ad-back">بازگشت به بازار اعلانات</a>
    <article className="ad-detail">
      <Gallery ad={ad}/>
      <small>{categories[ad.category]?.[0]}</small><h1>{ad.title}</h1>
      <div className="ad-meta"><MapPin/> {ad.city} · {formatAfghanDate(ad.created_at)}</div>
      <p className="ad-price">{priceLabel(ad.price,ad.currency,ad.negotiable)}</p><h2>توضیحات</h2><p className="ad-description">{ad.description}</p>
      <h2>تماس با فروشنده</h2><div className="pk-contacts">
        {ad.contact&&<a href={'tel:'+ad.contact}>تماس <bdi>{ad.contact}</bdi></a>}
        {ad.whatsapp&&<a href={'https://wa.me/'+ad.whatsapp.slice(1)} target="_blank" rel="noopener noreferrer">واتسپ <bdi>{ad.whatsapp}</bdi></a>}
        {ad.telegram&&<a href={'https://t.me/'+ad.telegram} target="_blank" rel="noopener noreferrer">تلگرام <bdi>@{ad.telegram}</bdi></a>}</div>
      {ad.shop&&<p><a href={'/shops/'+ad.shop.slug}>فروشگاه {ad.shop.name}</a></p>}
      <ReportForm id={ad.id}/>
      {ad.latitude!=null&&<MapSection point={{latitude:ad.latitude,longitude:ad.longitude}}/>}
    </article></main>;
}
function Editor({ad}){
  const [id]=useState(()=>ad?.id||crypto.randomUUID());
  const [form,setForm]=useState(()=>ad?{...emptyForm,...ad,contact:ad.contact||'',whatsapp:ad.whatsapp||'',telegram:ad.telegram||'',price:ad.price??'',negotiable:ad.negotiable||ad.price==null}:emptyForm);
  const [items,setItems]=useState(()=>galleryOf(ad).map(key=>({key,preview:mediaUrl(id,key,'thumb')}))),[busy,setBusy]=useState(''),[error,setError]=useState('');
  const [point,setPoint]=useState(()=>ad?.latitude!=null?{latitude:ad.latitude,longitude:ad.longitude}:null);
  const [confirm,setConfirm]=useState(false);
  const [settings,setSettings]=useState(null),[configRetry,setConfigRetry]=useState(0),[challenge,setChallenge]=useState(''),[cycle,setCycle]=useState(0);
  const last=useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    const timeout=setTimeout(()=>controller.abort(),25000);
    setSettings(null);
    fetch('/api/gallery-config',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(config=>{if(active)setSettings(config)})
      .catch(()=>{if(active)setSettings({})}).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;clearTimeout(timeout);controller.abort()};
  },[configRetry]);
  function field(key){return {value:form[key],onChange:e=>setForm({...form,[key]:latinDigits(e.target.value)})}}
  async function save(action){
    if(busy||!challenge)return;
    setBusy(action);setError('');
    try {
      const clean=value=>value.trim().replace(/[\s()-]/g,'');
      const contact=clean(form.contact);
      const whatsapp=clean(form.whatsapp).replace(/^00/,'+').replace(/^0(?=[0-9]{9}$)/,'+93').replace(/^([1-9][0-9]{6,14})$/,'+$1');
      const telegram=form.telegram.trim().replace(/^@/,'');
      if(action!=='remove'){
        if(!contact&&!whatsapp&&!telegram)throw Error('حداقل یک راه تماس وارد کنید.');
        if(contact&&!/^\+?[0-9]{7,15}$/.test(contact))throw Error('شمارهٔ تماس را بررسی کنید.');
        if(whatsapp&&!/^\+[1-9][0-9]{6,14}$/.test(whatsapp))throw Error('شمارهٔ واتسپ را با کد کشور وارد کنید.');
        if(telegram&&!/^[a-z][a-z0-9_]{3,31}$/i.test(telegram))throw Error('آی‌دی تلگرام را با حروف انگلیسی، عدد یا خط زیر وارد کنید.');
      }
      const meta={id,title:form.title,city:form.city,description:form.description,contact:contact||null,whatsapp:whatsapp||null,telegram:telegram||null,
        latitude:point?.latitude??null,longitude:point?.longitude??null,currency:form.currency,negotiable:form.negotiable,
        category:form.category,price:form.price===''?null:Number(form.price),operation:action,revision:ad?.revision??0};
      const selected=action==='remove'?[]:items;
      const signature=JSON.stringify([meta,selected.map(x=>x.key)]);
      if(last.current?.signature!==signature)last.current={signature,mutation:crypto.randomUUID()};
      await saveListing({...meta,mutation:last.current.mutation},selected,challenge);
      navigate(action==='remove'?'my-ads':'ad/'+id);
    }catch(e){setError(e instanceof TypeError?'اتصال قطع شد. عکس‌ها در این فرم باقی مانده‌اند.':e.message)}
    finally{setBusy('');setChallenge('');setCycle(n=>n+1)}
  }
  return <main className="sw-wrap ad-page pk-editor-page"><a className="ad-back" href={ad?'/my-ads':'/ads'}>{ad?'اعلانات من':'بازگشت به بازار اعلانات'}</a>
    <h1>{ad?'ویرایش اعلان':'ثبت اعلان'}</h1>
    <form className="ad-editor pk-editor" onSubmit={e=>{e.preventDefault();save(ad?'edit':'create')}}>
      <fieldset disabled={!!busy}><div className="pk-editor-grid"><div className="pk-form-info">
        <section><h2>مشخصات اعلان</h2>
          <label className="sw-field">عنوان اعلان<input required minLength={2} maxLength={100} {...field('title')}/></label>
          <div className="ad-pair"><label className="sw-field">دسته‌بندی<select {...field('category')}><CategoryOptions/></select></label>
          <label className="sw-field">شهر یا ولایت<input required minLength={2} maxLength={60} {...field('city')}/></label></div>
          <label className="sw-field">توضیحات<textarea rows={4} required minLength={10} maxLength={3000} {...field('description')}/></label>
        </section>
        <section><h2>قیمت</h2>
          <div className="sw-segments" role="group" aria-label="نوع قیمت">{[[false,'قیمت ثابت'],[true,'جورآمد / توافقی']].map(([value,label])=>
            <button type="button" key={label} aria-pressed={form.negotiable===value} onClick={()=>setForm({...form,negotiable:value})}>{label}</button>)}</div>
          <div className="ad-pair"><label className="sw-field">{form.negotiable?'قیمت پیشنهادی (اختیاری)':'مبلغ'}<input dir="ltr" inputMode="numeric" required={!form.negotiable} pattern="[0-9]{1,12}" {...field('price')}/></label>
          <label className="sw-field">واحد پول<select {...field('currency')}><option value="AFN">افغانی</option><option value="USD">دالر امریکایی</option></select></label></div>
        </section>
        <section><h2>راه‌های تماس</h2><small>حداقل یک راه تماس وارد کنید. این معلومات در اعلان عمومی نمایش داده می‌شود.</small>
          <label className="sw-field">شمارهٔ تماس<input dir="ltr" type="tel" maxLength={22} {...field('contact')}/></label>
          <div className="ad-pair"><label className="sw-field">شمارهٔ واتسپ<input dir="ltr" type="tel" maxLength={22} placeholder="+93" {...field('whatsapp')}/></label>
          <label className="sw-field">آی‌دی تلگرام<input dir="ltr" maxLength={33} placeholder="@username" {...field('telegram')}/></label></div>
        </section>
        <MapSection point={point} onChange={setPoint} autoLocate={!ad}/>
      </div><div className="pk-form-media"><PhotoPicker items={items} onChange={setItems} enabled={settings?!!settings.uploads:undefined}
        locked={!!busy} onBusy={active=>setBusy(active?'photo':'')} onError={setError}/></div></div>
      <div className="pk-publish">
        <Challenge sitekey={settings?settings.sitekey||'':undefined} cycle={cycle} onToken={setChallenge}/>
        {settings&&!settings.sitekey&&<button type="button" className="sw-text-button" onClick={()=>setConfigRetry(n=>n+1)}>اتصال دوباره برای تأیید امنیتی</button>}
        <button className="ad-cta" disabled={!challenge||!!busy}>{busy?'لطفاً منتظر بمانید…':ad?'ذخیرهٔ تغییرات':'انتشار عمومی اعلان'}</button>
      </div></fieldset></form>
    {ad&&(confirm?<p>این اعلان از بازار برداشته شود؟ <button disabled={!!busy||!challenge} onClick={()=>save('remove')}>بلی، برداشته شود</button> <button disabled={!!busy} onClick={()=>setConfirm(false)}>انصراف</button></p>:
      <button className="sw-text-button" onClick={()=>setConfirm(true)}>برداشتن اعلان از بازار</button>)}
    {error&&<p role="alert">{error}</p>}</main>;
}
export default function Classifieds({page}){
  const [ad,setAd]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  const [view,id]=page.split('/');
  useEffect(()=>{if(view==='ad'&&ad){const m=pageMeta(page,ad);document.title=m.title;for(const [selector,value] of [['meta[property="og:title"]',m.title],['meta[property="og:description"]',m.description],['meta[name=description]',m.description],['meta[property="og:image"]',m.image]])document.querySelector(selector)?.setAttribute('content',value)}},[view,ad]);
  useEffect(()=>{
    if(!id)return;
    const controller=new AbortController();
    setError('');
    const own=view==='ad-edit';
    request({id},own?{action:'owned',id}:null,controller.signal).then(data=>{if(!controller.signal.aborted)setAd(data)})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message)});
    return ()=>controller.abort();
  },[id,view,retry]);
  if(page==='ad-new')return <Editor/>;
  if(!ad&&!error)return <Skeleton label="در حال دریافت اعلان…"/>;
  if(!ad)return <main className="sw-wrap ad-page"><a href="/ads">بازار اعلانات</a><p role="status">{error||'در حال دریافت اعلان…'}</p>{error&&<button onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button>}</main>;
  return view==='ad-edit'?<Editor ad={ad}/>:<Detail ad={ad}/>;
}
