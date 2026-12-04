import {lazy,Suspense,useEffect,useState} from 'react';
import {request} from './listings';
import {navigate} from './routes.mjs';
import {ShareStore} from './StoreProfile';
import './store.css';
const AdMarket=lazy(()=>import('./AdMarket'));
const StoreImages=lazy(()=>import('./StoreImages'));
const Requests=lazy(()=>import('./StoreRequests').then(m=>({default:m.RequestList})));
const Promotions=lazy(()=>import('./Promotions'));
const Membership=lazy(()=>import('./Membership'));
const tabs={profile:'مشخصات ویترین',ads:'اعلانات من',requests:'درخواست‌های خرید',promotions:'ارتقای اعلان',membership:'عضویت فروشنده'};
const empty={name:'',slug:'',city:'',description:''};
function ProfileEditor({shop,onSaved}){
  const [form,setForm]=useState(shop||empty),[saving,setSaving]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
  function field(name,value){setForm(prev=>({...prev,[name]:value}));setNotice('')}
  async function save(e){
    e.preventDefault();if(saving)return;setSaving(true);setError('');
    try{
      const saved=await request({},{action:'shop-save',name:form.name,slug:form.slug,city:form.city,description:form.description});
      setForm(saved);onSaved(saved);setNotice('مشخصات ویترین ذخیره شد.');
    }catch(e){setError(e.message)}finally{setSaving(false)}
  }
  return <><form onSubmit={save} className="st-panel st-form"><h2>{shop?'مشخصات ویترین':'فروشگاه‌تان را بسازید'}</h2>
    <div className="st-form-grid"><label className="sw-field">نام فروشگاه<input required minLength={2} maxLength={80} value={form.name} onChange={e=>field('name',e.target.value)} placeholder="مثلاً افغان مارت"/></label>
    <label className="sw-field">شهر<input required minLength={2} maxLength={60} value={form.city} onChange={e=>field('city',e.target.value)} placeholder="مثلاً کابل"/></label></div>
    <label className="sw-field">آدرس فروشگاه<input required readOnly={!!shop} pattern="[a-z0-9](?:[a-z0-9]|-){2,39}" dir="ltr" minLength={3} maxLength={40} placeholder="afghan-mart" value={form.slug} onChange={e=>field('slug',e.target.value.toLowerCase())}/>
      <small>{shop?'این لینک برای مشتریان شما ثابت می‌ماند.':'بین 3 تا 40 حرف انگلیسی کوچک، عدد یا خط تیره بنویسید. پس از ساخت، آدرس ثابت می‌ماند.'}</small>
      <small dir="ltr" className="st-url">{window.location.host}/store/{form.slug||'…'}</small></label>
    <label className="sw-field">معرفی فروشگاه<textarea rows={3} maxLength={1000} value={form.description} onChange={e=>field('description',e.target.value)} placeholder="چه می‌فروشید و از کدام شهر تحویل می‌دهید؟"/></label>
    <div className="st-actions"><button disabled={saving} className="sw-primary">{saving?'در حال ذخیره…':shop?'ذخیرهٔ تغییرات':'ساخت ویترین من'}</button>{notice&&<span role="status">{notice}</span>}</div>{error&&<p role="alert">{error}</p>}</form>
    {shop&&!shop.hidden_at&&<StoreImages shop={shop} onChange={patch=>onSaved(prev=>({...prev,...patch}))}/>}</>;
}
export default function StoreStudio({viewer,search}){
  const [data,setData]=useState(null),[loaded,setLoaded]=useState(false),[error,setError]=useState(''),[rev,setRev]=useState(0),[staff,setStaff]=useState(false);
  const [membership,setMembership]=useState(null);
  const refresh=()=>setRev(n=>n+1);
  const params=new URLSearchParams(search);
  const tab=params.has('promote')?'promotions':Object.hasOwn(tabs,params.get('tab'))?params.get('tab'):data?'ads':'profile';
  useEffect(()=>{
    const c=new AbortController();setError('');
    Promise.all([request({},{action:'shop-own'},c.signal),request({},{action:'membership-status'},c.signal)])
      .then(([shop,plan])=>{if(!c.signal.aborted){setData(shop);setMembership(plan);setLoaded(true)}}).catch(e=>{if(!c.signal.aborted)setError(e.message)});
    request({},{action:'market-staff'},c.signal).then(v=>{if(!c.signal.aborted)setStaff(v.staff)}).catch(()=>{});
    return ()=>c.abort();
  },[rev]);
  useEffect(()=>{
    if(!membership?.active)return;
    const timer=setTimeout(refresh,Math.min(2147483647,Math.max(1000,Date.parse(membership.expires_at)-Date.now()+100)));
    return ()=>clearTimeout(timer);
  },[membership]);
  function saved(value){if(!data&&!params.has('tab'))navigate('my-shop','?tab=profile');setData(value)}
  return <main className="sw-wrap st-page"><header className="st-studio-head"><div><small>پنل فروشنده</small><h1>{data?.name||'فروشگاه من'}</h1></div><div className="st-actions">
    {data&&!data.hidden_at&&<a href={'/store/'+data.slug}>دیدن ویترین</a>}<a className="sw-primary" href="/ad-new">ثبت اعلان</a></div></header>
    {error?<p role="alert">{error} <button onClick={()=>setRev(n=>n+1)}>دوباره تلاش کنید</button></p>:!loaded?<p role="status">در حال دریافت فروشگاه…</p>:<>
    {data?.hidden_at&&<p role="status">نمایش عمومی این فروشگاه توسط مدیریت متوقف شده است.</p>}
    <nav aria-label="مدیریت فروشگاه" className="st-tabs">{Object.entries(tabs).map(([key,label])=><a key={key} aria-current={key===tab?'page':undefined} href={'/my-shop?tab='+key}>{label}</a>)}</nav>
    <Suspense fallback={<p role="status">در حال دریافت…</p>}>{tab==='membership'||(tab==='profile'&&!membership.active)?<Membership membership={membership} refresh={refresh} revision={rev}/>:tab==='profile'?<ProfileEditor shop={data} onSaved={saved}/>:tab==='ads'?<AdMarket key={search} embedded mine viewer={viewer} search={search}/>:tab==='requests'?<Requests side="seller"/>:<Promotions listing={params.get('promote')}/>}</Suspense>
    <nav className="st-links" aria-label="دسترسی‌های حساب"><a href="/messages">پیام‌های من</a><a href="/purchases">خریدهای من</a><a href="/saved">ذخیره‌های من</a>{staff&&<a href="/market-admin">مدیریت بازار</a>}{data&&!data.hidden_at&&<ShareStore slug={data.slug}/>}</nav></>}</main>;
}
