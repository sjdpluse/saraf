import {useEffect,useState,lazy,Suspense} from 'react';
import {request} from './listings';
import {customerCredential} from '../src/lib/customerTransport';
import {navigate} from './routes.mjs';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
const Admin=lazy(()=>import('./MarketAdmin'));
const SellerPromotions=lazy(()=>import('./Promotions'));
const AdMarket=lazy(()=>import('./AdMarket'));
const reasons={fraud:'تقلب یا فریب',prohibited:'کالای ممنوع',misleading:'معلومات نادرست',duplicate:'اعلان تکراری',other:'سایر'};
export function ReportForm({id}){
 const [open,setOpen]=useState(false),[reason,setReason]=useState('fraud'),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function send(e){e.preventDefault();if(!customerCredential()){navigate('login');return}setBusy(true);setMessage('');try{await request({},{action:'report',id,reason,note});setOpen(false);setMessage('گزارش شما برای بررسی ثبت شد.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <section className="pk-market-tools"><button className="pk-outline" type="button" onClick={()=>setOpen(!open)}>گزارش اعلان</button>{open&&<form onSubmit={send}><label className="sw-field">دلیل<select value={reason} onChange={e=>setReason(e.target.value)}>{Object.entries(reasons).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="sw-field">توضیحات<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label><button disabled={busy} className="sw-primary">ارسال گزارش</button></form>}{message&&<p role="status">{message}</p>}</section>
}
const initial={slug:'',name:'',city:'',description:''};
function ShopEditor({search}){
 const [form,setForm]=useState(initial),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[saved,setSaved]=useState(null),[staff,setStaff]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const c=new AbortController();setLoaded(false);setMessage('');Promise.all([request({},{action:'shop-own'},c.signal),request({},{action:'market-staff'},c.signal)]).then(([s,a])=>{if(c.signal.aborted)return;setForm(s||initial);setSaved(s);setStaff(a.staff);setLoaded(true)}).catch(e=>{if(!c.signal.aborted)setMessage(e.message)});return()=>c.abort()},[retry]);
 async function save(e){e.preventDefault();setBusy(true);setMessage('');try{const s=await request({},{action:'shop-save',...form});setSaved(s);setForm(s);setMessage('فروشگاه ذخیره شد.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <main className="sw-wrap ad-page pm-console"><h1>مدیریت فروشنده</h1><a href="/my-ads">اعلانات من</a>{staff&&<p><a href="/market-admin">مدیریت بازار</a></p>}{loaded?<><SellerPromotions key={search} listing={new URLSearchParams(search).get('promote')}/><details className="pm-section"><summary>مشخصات فروشگاه من</summary><form className="pk-market-tools" onSubmit={save}>{[['name','نام فروشگاه',80],['slug','آدرس انگلیسی فروشگاه',40],['city','شهر',60],['description','معرفی فروشگاه',1000]].map(([k,label,max])=><label key={k} className="sw-field">{label}<input required={k!=='description'} maxLength={max} pattern={k==='slug'?'[a-z0-9][a-z0-9-]{2,39}':undefined} dir={k==='slug'?'ltr':undefined} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}<button disabled={busy} className="sw-primary">ذخیره فروشگاه</button></form>{saved&&(saved.hidden_at?<p>نمایش عمومی فروشگاه توسط مدیریت متوقف شده است.</p>:<a href={'/shops/'+saved.slug}>مشاهدهٔ فروشگاه عمومی</a>)}</details></>:<button onClick={()=>setRetry(n=>n+1)}>بارگیری دوباره</button>}{message&&<p role="status">{message}</p>}</main>
}
function PublicShop({slug,seller,viewer,search}){
 const [shop,setShop]=useState(null),[error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();request(seller?{sellerProfile:slug}:{shopProfile:slug},null,c.signal).then(setShop).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>c.abort()},[slug,seller]);
 return error?<main className="sw-wrap"><p role="alert">{error}</p></main>:!shop?<p role="status">در حال بارگیری فروشگاه…</p>:<><section className="sw-wrap pk-shop-profile"><h1>{shop.name||'اعلانات این فروشنده'}</h1><p>{[shop.city,shop.active_count+' اعلان فعال'].filter(Boolean).join(' · ')}</p>{(shop.opened_at||shop.first_listing_at)&&<small>{shop.opened_at?'آغاز فعالیت فروشگاه':'نخستین نشر ثبت‌شده'} · {formatAfghanDate(shop.opened_at||shop.first_listing_at).split('،')[0]}</small>}{shop.description&&<p>{shop.description}</p>}</section><Suspense fallback={<p>در حال دریافت اعلانات…</p>}><AdMarket key={slug+'-'+search} search={search} shop={seller?'':slug} seller={seller?slug:''} viewer={viewer}/></Suspense></>
}
export function ShopPages({page,viewer,search=''}){return page==='my-shop'?<ShopEditor search={search}/>:page==='market-admin'?<Admin/>:<PublicShop seller={page.startsWith('seller/')} slug={page.split('/')[1]} viewer={viewer} search={search}/>}
