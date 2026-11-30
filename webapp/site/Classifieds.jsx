import {useEffect,useState,useRef} from 'react';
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
const emptyForm={title:'',description:'',city:'',category:'goods',price:'',contact:''};
function CategoryOptions(){return Object.entries(categories).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
function Detail({ad}){
  return <main className="sw-wrap ad-page"><a href="#ads" className="ad-back">بازگشت به بازار اعلانات</a>
    <article className="ad-detail">
      <Gallery ad={ad}/>
      <small>{categories[ad.category]?.[0]}</small><h1>{ad.title}</h1>
      <div className="ad-meta"><MapPin/> {ad.city} · {formatAfghanDate(ad.created_at)}</div>
      <p className="ad-price">{priceLabel(ad.price)}</p><h2>توضیحات</h2><p className="ad-description">{ad.description}</p>
      <h2>تماس با اعلان‌دهنده</h2><a className="ad-cta" dir="ltr" href={'tel:'+ad.contact}>{ad.contact}</a>
    </article></main>;
}
function Editor({ad}){
  const [id]=useState(()=>ad?.id||crypto.randomUUID());
  const [form,setForm]=useState(()=>ad?{...ad,price:ad.price??''}:emptyForm);
  const [items,setItems]=useState(()=>galleryOf(ad).map(key=>({key,preview:mediaUrl(id,key,'thumb')}))),[busy,setBusy]=useState(''),[error,setError]=useState('');
  const [confirm,setConfirm]=useState(false);
  const [settings,setSettings]=useState(null),[configRetry,setConfigRetry]=useState(0),[challenge,setChallenge]=useState(''),[cycle,setCycle]=useState(0);
  const last=useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    setSettings(null);
    fetch('/api/gallery-config',{signal:controller.signal}).then(r=>r.json()).then(config=>{if(!controller.signal.aborted)setSettings(config)})
      .catch(()=>{if(!controller.signal.aborted)setSettings({})});
    return ()=>controller.abort();
  },[configRetry]);
  function field(key){return {value:form[key],onChange:e=>setForm({...form,[key]:latinDigits(e.target.value)})}}
  async function save(action){
    if(busy||!challenge)return;
    setBusy(action);setError('');
    try {
      const meta={id,title:form.title,city:form.city,description:form.description,contact:form.contact.trim().replace(/[\s()-]/g,''),
        category:form.category,price:form.price===''?null:Number(form.price),operation:action,revision:ad?.revision??0};
      const selected=action==='remove'?[]:items;
      const signature=JSON.stringify([meta,selected.map(x=>x.key)]);
      if(last.current?.signature!==signature)last.current={signature,mutation:crypto.randomUUID()};
      await saveListing({...meta,mutation:last.current.mutation},selected,challenge);
      window.location.hash=action==='remove'?'my-ads':'ad/'+id;
    }catch(e){setError(e instanceof TypeError?'اتصال قطع شد. عکس‌ها در این فرم باقی مانده‌اند.':e.message)}
    finally{setBusy('');setChallenge('');setCycle(n=>n+1)}
  }
  return <main className="sw-wrap ad-page"><a className="ad-back" href={ad?'#my-ads':'#ads'}>{ad?'اعلانات من':'بازگشت به بازار اعلانات'}</a>
    <h1>{ad?'ویرایش اعلان':'ثبت اعلان'}</h1>
    <form className="ad-editor" onSubmit={e=>{e.preventDefault();save(ad?'edit':'create')}}><fieldset disabled={!!busy}>
      <label className="sw-field">عنوان اعلان<input required minLength={2} maxLength={100} {...field('title')}/></label>
      <div className="ad-pair"><label className="sw-field">دسته‌بندی<select {...field('category')}><CategoryOptions/></select></label>
      <label className="sw-field">شهر یا ولایت<input required minLength={2} maxLength={60} {...field('city')}/></label></div>
      <label className="sw-field">توضیحات<textarea rows={5} required minLength={10} maxLength={3000} {...field('description')}/></label>
      <label className="sw-field">قیمت به افغانی<input dir="ltr" inputMode="numeric" pattern="[0-9]{1,12}" {...field('price')}/><small>برای قیمت توافقی، خالی بگذارید.</small></label>
      <label className="sw-field">شمارهٔ تماس عمومی<input dir="ltr" type="tel" required maxLength={20} {...field('contact')}/><small>این شماره برای همهٔ بازدیدکنندگان اعلان نمایش داده می‌شود.</small></label>
      <PhotoPicker items={items} onChange={setItems} enabled={settings?!!settings.uploads:undefined}
        locked={!!busy} onBusy={active=>setBusy(active?'photo':'')} onError={setError}/>
      <Challenge sitekey={settings?.sitekey} cycle={cycle} onToken={setChallenge}/>
      {settings&&!settings.sitekey&&<button type="button" className="sw-text-button" onClick={()=>setConfigRetry(n=>n+1)}>اتصال دوباره برای تأیید امنیتی</button>}
      <button className="sw-primary" disabled={!challenge||!!busy}>{busy?'لطفاً منتظر بمانید…':ad?'ذخیرهٔ تغییرات':'انتشار عمومی اعلان'}</button>
    </fieldset></form>
    {ad&&(confirm?<p>این اعلان از بازار برداشته شود؟ <button disabled={!!busy||!challenge} onClick={()=>save('remove')}>بلی، برداشته شود</button> <button disabled={!!busy} onClick={()=>setConfirm(false)}>انصراف</button></p>:
      <button className="sw-text-button" onClick={()=>setConfirm(true)}>برداشتن اعلان از بازار</button>)}
    {error&&<p role="alert">{error}</p>}</main>;
}
export default function Classifieds({page}){
  const [ad,setAd]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  const [view,id]=page.split('/');
  useEffect(()=>{if(view==='ad'&&ad)document.title=ad.title+' | پاکت'},[view,ad]);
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
  if(!ad)return <main className="sw-wrap ad-page"><a href="#ads">بازار اعلانات</a><p role="status">{error||'در حال دریافت اعلان…'}</p>{error&&<button onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button>}</main>;
  return view==='ad-edit'?<Editor ad={ad}/>:<Detail ad={ad}/>;
}
