import {useEffect,useState} from 'react';
import {MapPin} from './icons';
import {categories,priceLabel,photoUrl,request} from './listings';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {latinDigits} from '../src/lib/digits.mjs';
import Skeleton from './Skeleton';
const emptyForm={title:'',description:'',city:'',category:'goods',price:'',contact:''};
function CategoryOptions(){return Object.entries(categories).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
function Detail({ad}){
  return <main className="sw-wrap ad-page"><a href="#ads" className="ad-back">بازگشت به بازار اعلانات</a>
    <article className="ad-detail">
      {ad.has_photo&&<img className="ad-hero-photo" src={photoUrl(ad.id)} srcSet={photoUrl(ad.id,'thumbnail')+' 240w, '+photoUrl(ad.id)+' 960w'}
        sizes="(max-width:700px) 90vw, 640px" width="640" height="480" decoding="async" alt={ad.title}/>}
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
    function encode(limit,maxChars) {
      const factor=Math.min(1,limit/Math.max(img.width,img.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.width*factor));canvas.height=Math.max(1,Math.round(img.height*factor));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--pk-surface').trim();
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      for(const quality of [.78,.58,.38]){
        const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];
        if(data&&data.length<=maxChars)return data;
      }
      throw Error();
    }
    return {full:encode(960,400000),thumb:encode(240,56000)};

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
        category:form.category,price:form.price===''?null:Number(form.price),photo:photo?.full??photo,thumbnail:photo?.thumb,action});
      window.location.hash=action==='remove'?'my-ads':'ad/'+id;
    }catch(e){setError(e.message)}finally{setBusy('')}
  }
  async function choose(file){
    if(!file)return;
    setBusy('photo');setError('');
    try{setPhoto(await compressPhoto(file))}catch(e){setError(e.message)}finally{setBusy('')}
  }
  const preview=photo?'data:image/jpeg;base64,'+photo.full:photo===undefined&&ad?.has_photo?photoUrl(id):null;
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
  if(page==='ad-new')return <Editor/>;
  if(!ad&&!error)return <Skeleton label="در حال دریافت اعلان…"/>;
  if(!ad)return <main className="sw-wrap ad-page"><a href="#ads">بازار اعلانات</a><p role="status">{error||'در حال دریافت اعلان…'}</p>{error&&<button onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button>}</main>;
  return view==='ad-edit'?<Editor ad={ad}/>:<Detail ad={ad}/>;
}
