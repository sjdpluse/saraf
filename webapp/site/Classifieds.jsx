import {useEffect,useState} from 'react';
import {Armchair,Buildings,Car,Briefcase,Wrench,Tag,MapPin,Plus,MagnifyingGlass,Storefront,SquaresFour} from '@phosphor-icons/react';
import {listingsUrl,customerCredential} from '../src/lib/customerTransport';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {latinDigits} from '../src/lib/digits.mjs';

const categories={goods:['لوازم و وسایل',Armchair],vehicles:['وسایط نقلیه',Car],property:['ملک و خانه',Buildings],
  jobs:['کار و استخدام',Briefcase],services:['خدمات',Wrench],other:['سایر',Tag]};
const emptyFilters={q:'',city:'',category:''};
const emptyForm={title:'',description:'',city:'',category:'goods',price:'',contact:''};
const afn=new Intl.NumberFormat('en-US');
const priceLabel=value=>value===null?'قیمت توافقی':afn.format(value)+' افغانی';
const photoUrl=id=>listingsUrl({id,view:'photo'});

async function request(params,body,signal){
  const options={signal,credentials:'omit',cache:'no-store'};
  if(body){
    options.method='POST';options.body=JSON.stringify(body);
    options.headers={'Content-Type':'application/json',Authorization:'Bearer '+customerCredential()};
  }
  const response=await fetch(listingsUrl(params),options).catch(e=>{
    if(e.name==='AbortError')throw e;
    throw Error('اتصال با بازار برقرار نشد. دوباره تلاش کنید.');
  });
  if(!response.ok){
    if(response.status===404)throw Error('اعلان پیدا نشد یا برداشته شده است.');
    if(response.status===401)throw Error('مدت ورود پایان یافت. دوباره وارد حساب شوید.');
    if(response.status===400)throw Error('معلومات اعلان را بررسی کنید.');
    throw Error('درخواست تکمیل نشد. دوباره تلاش کنید.');
  }
  return response.json();
}

function Photo({ad}){
  const Icon=categories[ad.category]?.[1]||Tag;
  return ad.has_photo?<img className="ad-thumb" src={photoUrl(ad.id)} alt="" loading="lazy"/>:
    <div className="ad-thumb ad-placeholder"><Icon size={36} aria-hidden="true"/></div>;
}
function Market({mine}){
  const [draft,setDraft]=useState(emptyFilters),[filters,setFilters]=useState(emptyFilters);
  const [rows,setRows]=useState([]),[next,setNext]=useState(null),[before,setBefore]=useState('');
  const [busy,setBusy]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setBusy(true);setError('');
    request({...filters,...before&&{before}},mine?{action:'mine'}:null,controller.signal).then(result=>{
      if(controller.signal.aborted)return;
      setRows(previous=>before?[...previous,...result.items]:result.items);setNext(result.next);
    }).catch(e=>{if(!controller.signal.aborted)setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)});
    return ()=>controller.abort();
  },[mine,filters,before,retry]);
  function applyFilters(values){
    setBefore('');setNext(null);setRows([]);setBusy(true);setDraft(values);setFilters({...values});
  }
  function search(e){e.preventDefault();applyFilters(draft)}
  return <main className="sw-wrap ad-market">
    {mine?<div className="ad-heading"><div><a className="ad-back" href="#ads">بازار اعلانات</a><h1>اعلانات من</h1></div><a className="ad-cta" href="#ad-new"><Plus/> ثبت اعلان</a></div>:
      <section className="pk-showcase">
        <img className="pk-showcase-art" src="/pakat/showcase.webp" alt="" fetchPriority="high"/>
        <div className="pk-showcase-copy"><span>بازار اعلانات افغانستان</span><h1>ویترین دیجیتال شما</h1>
          <div className="ad-actions"><a className="ad-cta" href="#ad-new"><Plus/> ثبت اعلان</a><a href="#my-ads">اعلانات من</a></div>
        </div>
      </section>}
    <form className="ad-filters" onSubmit={search}>
      <label className="sw-field">جست‌وجو<input type="search" placeholder="دنبال چه می‌گردید؟" maxLength={100} value={draft.q} onChange={e=>setDraft({...draft,q:latinDigits(e.target.value)})}/></label>
      <label className="sw-field">شهر یا ولایت<input placeholder="همهٔ شهرها" maxLength={60} value={draft.city} onChange={e=>setDraft({...draft,city:latinDigits(e.target.value)})}/></label>
      <button className="sw-primary"><MagnifyingGlass/> جست‌وجو</button>
    </form>
    <nav className="pk-categories" aria-label="دسته‌بندی اعلانات">{[['','همهٔ اعلانات',SquaresFour],...Object.entries(categories).map(([id,[label,Icon]])=>[id,label,Icon])].map(([id,label,Icon])=>
      <button key={id} type="button" aria-pressed={filters.category===id} onClick={()=>applyFilters({...draft,category:id})}><Icon size={23}/>{label}</button>)}</nav>
    <h2>{mine?'اعلانات ثبت‌شده':Object.values(filters).some(Boolean)?'نتیجهٔ جست‌وجو':'تازه‌ترین اعلانات'}</h2>
    <div className="ad-grid">{rows.map(ad=><article className="ad-card" key={ad.id}><a href={'#ad/'+ad.id}>
      <Photo ad={ad}/><div><small>{categories[ad.category]?.[0]}</small><h3>{ad.title}</h3><strong>{priceLabel(ad.price)}</strong><div><MapPin/> {ad.city}</div><small>{formatAfghanDate(ad.created_at)}</small></div>
    </a>{mine&&<a className="ad-manage" href={'#ad-edit/'+ad.id}>ویرایش یا برداشتن اعلان</a>}</article>)}</div>
    {busy&&<p role="status">در حال دریافت اعلانات…</p>}
    {error&&<p role="alert">{error} <button className="sw-text-button" onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button></p>}
    {!busy&&!error&&!rows.length&&<p className="ad-empty"><Storefront size={36} aria-hidden="true"/>{Object.values(filters).some(Boolean)?'اعلانی با این مشخصات پیدا نشد.':mine?'هنوز اعلان ثبت نکرده‌اید.':'هنوز اعلانی منتشر نشده است.'}</p>}
    {!busy&&!error&&next&&<button className="sw-text-button" onClick={()=>{setBusy(true);setBefore(String(next))}}>اعلانات بیشتر</button>}
  </main>;
}
function CategoryOptions(){return Object.entries(categories).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
function Detail({ad}){
  return <main className="sw-wrap ad-page"><a href="#ads" className="ad-back">بازگشت به بازار اعلانات</a>
    <article className="ad-detail">
      {ad.has_photo&&<img className="ad-hero-photo" src={photoUrl(ad.id)} alt={ad.title}/>}
      <small>{categories[ad.category]?.[0]}</small><h1>{ad.title}</h1>
      <div className="ad-meta"><MapPin/> {ad.city} · {formatAfghanDate(ad.created_at)}</div>
      <p className="ad-price">{priceLabel(ad.price)}</p><h2>توضیحات</h2><p className="ad-description">{ad.description}</p>
      <h2>تماس با اعلان‌دهنده</h2><a className="ad-cta" dir="ltr" href={'tel:'+ad.contact}>{ad.contact}</a>
    </article></main>;
}
async function compressPhoto(file){
  if(!file.type.startsWith('image/')||file.size>15*1024*1024)throw Error('یک عکس کوچک‌تر از 15 مگابایت انتخاب کنید.');
  const url=URL.createObjectURL(file),img=new Image();
  try{
    img.src=url;await img.decode();
    const factor=Math.min(1,960/Math.max(img.width,img.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.width*factor));canvas.height=Math.max(1,Math.round(img.height*factor));
    const ctx=canvas.getContext('2d');ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--pk-surface').trim();ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    for(const quality of [.79,.58,.38]){
      const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];
      if(data&&data.length<=400000)return data;
    }
    throw Error();
  }catch{throw Error('آماده‌کردن عکس ممکن نشد. عکس دیگری انتخاب کنید.')}
  finally{URL.revokeObjectURL(url)}
}
function Editor({ad}){
  const [id]=useState(()=>ad?.id||crypto.randomUUID());
  const [form,setForm]=useState(()=>ad?{...ad,price:ad.price??''}:emptyForm);
  const [photo,setPhoto]=useState(undefined),[busy,setBusy]=useState(''),[error,setError]=useState('');
  const [confirm,setConfirm]=useState(false);
  function field(key){return {value:form[key],onChange:e=>setForm({...form,[key]:latinDigits(e.target.value)})}}
  async function save(action){
    if(busy)return;
    setBusy(action);setError('');
    try {
      await request({}, {id,title:form.title,city:form.city,description:form.description,contact:form.contact.trim().replace(/[\s()-]/g,''),
        category:form.category,price:form.price===''?null:Number(form.price),photo,action});
      window.location.hash=action==='remove'?'my-ads':'ad/'+id;
    }catch(e){setError(e.message)}finally{setBusy('')}
  }
  async function choose(file){
    if(!file)return;
    setBusy('photo');setError('');
    try{setPhoto(await compressPhoto(file))}catch(e){setError(e.message)}finally{setBusy('')}
  }
  const preview=photo?'data:image/jpeg;base64,'+photo:photo===undefined&&ad?.has_photo?photoUrl(id):null;
  return <main className="sw-wrap ad-page"><a className="ad-back" href={ad?'#my-ads':'#ads'}>{ad?'اعلانات من':'بازگشت به بازار اعلانات'}</a>
    <h1>{ad?'ویرایش اعلان':'ثبت اعلان'}</h1>
    <form className="ad-editor" onSubmit={e=>{e.preventDefault();save(ad?'edit':'create')}}><fieldset disabled={!!busy}>
      <label className="sw-field">عنوان اعلان<input required minLength={2} maxLength={100} {...field('title')}/></label>
      <div className="ad-pair"><label className="sw-field">دسته‌بندی<select {...field('category')}><CategoryOptions/></select></label>
      <label className="sw-field">شهر یا ولایت<input required minLength={2} maxLength={60} {...field('city')}/></label></div>
      <label className="sw-field">توضیحات<textarea rows={5} required minLength={10} maxLength={3000} {...field('description')}/></label>
      <label className="sw-field">قیمت به افغانی<input dir="ltr" inputMode="numeric" pattern="[0-9]{1,12}" {...field('price')}/><small>برای قیمت توافقی، خالی بگذارید.</small></label>
      <label className="sw-field">شمارهٔ تماس عمومی<input dir="ltr" type="tel" required maxLength={20} {...field('contact')}/><small>این شماره برای همهٔ بازدیدکنندگان اعلان نمایش داده می‌شود.</small></label>
      <label className="sw-field">عکس اعلان (اختیاری)<input type="file" accept="image/*" onChange={e=>choose(e.target.files[0])}/></label>
      {preview&&<div><img className="ad-thumb" src={preview} alt="عکس انتخاب‌شده"/><button className="sw-text-button" type="button" onClick={()=>setPhoto(null)}>برداشتن عکس</button></div>}
      <button className="sw-primary">{busy?'لطفاً منتظر بمانید…':ad?'ذخیرهٔ تغییرات':'انتشار عمومی اعلان'}</button>
    </fieldset></form>
    {ad&&(confirm?<p>این اعلان از بازار برداشته شود؟ <button disabled={!!busy} onClick={()=>save('remove')}>بلی، برداشته شود</button> <button disabled={!!busy} onClick={()=>setConfirm(false)}>انصراف</button></p>:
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
  if(page==='ads'||page==='my-ads')return <Market mine={page==='my-ads'}/>;
  if(page==='ad-new')return <Editor/>;
  if(!ad)return <main className="sw-wrap ad-page"><a href="#ads">بازار اعلانات</a><p role="status">{error||'در حال دریافت اعلان…'}</p>{error&&<button onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button>}</main>;
  return view==='ad-edit'?<Editor ad={ad}/>:<Detail ad={ad}/>;
}
