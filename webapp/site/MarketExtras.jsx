import {useEffect,useState,lazy,Suspense} from 'react';
import {request} from './listings';
import {customerCredential} from '../src/lib/customerTransport';
import {navigate} from './routes.mjs';
const AdMarket=lazy(()=>import('./AdMarket'));
const reasons={fraud:'تقلب یا فریب',prohibited:'کالای ممنوع',misleading:'معلومات نادرست',duplicate:'اعلان تکراری',other:'سایر'};
export function ReportForm({id}){
 const [open,setOpen]=useState(false),[reason,setReason]=useState('fraud'),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function send(e){e.preventDefault();if(!customerCredential()){navigate('login');return}setBusy(true);setMessage('');try{await request({},{action:'report',id,reason,note});setOpen(false);setMessage('گزارش شما برای بررسی ثبت شد.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <section className="pk-market-tools"><button className="pk-outline" type="button" onClick={()=>setOpen(!open)}>گزارش اعلان</button>{open&&<form onSubmit={send}><label className="sw-field">دلیل<select value={reason} onChange={e=>setReason(e.target.value)}>{Object.entries(reasons).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="sw-field">توضیحات<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label><button disabled={busy} className="sw-primary">ارسال گزارش</button></form>}{message&&<p role="status">{message}</p>}</section>
}
export function PromotionButtons({id}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function send(kind){if(busy)return;setBusy(true);setMessage('');try{await request({},{action:'promote',id,kind});setMessage('درخواست ثبت شد؛ پس از تأیید مدیریت فعال می‌شود.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <div className="pk-promo"><button title="نشان Featured برای ۷ روز پس از تأیید" disabled={busy} onClick={()=>send('featured')}>Featured</button><button title="انتقال اعلان به ابتدای فهرست تازه‌ترین‌ها پس از تأیید" disabled={busy} onClick={()=>send('boost')}>Boost</button>{message&&<p role="status">{message}</p>}</div>
}
const initial={slug:'',name:'',city:'',description:''};
function ShopEditor(){
 const [form,setForm]=useState(initial),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[saved,setSaved]=useState(null),[promos,setPromos]=useState([]),[staff,setStaff]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const c=new AbortController();setLoaded(false);setMessage('');Promise.all([request({},{action:'shop-own'},c.signal),request({},{action:'promotions-own'},c.signal),request({},{action:'market-staff'},c.signal)]).then(([s,p,a])=>{if(c.signal.aborted)return;setForm(s||initial);setSaved(s);setPromos(p);setStaff(a.staff);setLoaded(true)}).catch(e=>{if(!c.signal.aborted)setMessage(e.message)});return()=>c.abort()},[retry]);
 async function save(e){e.preventDefault();setBusy(true);setMessage('');try{const s=await request({},{action:'shop-save',...form});setSaved(s);setForm(s);setMessage('فروشگاه ذخیره شد.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <main className="sw-wrap ad-page"><h1>فروشگاه من</h1><a href="/my-ads">اعلانات من</a>{staff&&<p><a href="/market-admin">مدیریت بازار</a></p>}{loaded?<><form className="pk-market-tools" onSubmit={save}>{[['name','نام فروشگاه',80],['slug','آدرس انگلیسی فروشگاه',40],['city','شهر',60],['description','معرفی فروشگاه',1000]].map(([k,label,max])=><label key={k} className="sw-field">{label}<input required={k!=='description'} maxLength={max} pattern={k==='slug'?'[a-z0-9][a-z0-9-]{2,39}':undefined} dir={k==='slug'?'ltr':undefined} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}<button disabled={busy} className="sw-primary">ذخیره فروشگاه</button></form>{saved&&<a href={'/shops/'+saved.slug}>مشاهده فروشگاه عمومی</a>}<h2>درخواست‌های تبلیغاتی</h2>{promos.map(p=><p key={p.id}><a href={'/ads/'+p.listing_id}>{p.kind==='featured'?'Featured':'Boost'}</a> · {({pending:'در انتظار بررسی',approved:'تأیید شده',rejected:'رد شده'})[p.status]}</p>)}{!promos.length&&<p>درخواستی ثبت نشده است.</p>}</>:<button onClick={()=>setRetry(n=>n+1)}>بارگیری دوباره</button>}{message&&<p role="status">{message}</p>}</main>
}
function PublicShop({slug,viewer,search}){
 const [shop,setShop]=useState(null),[error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();request({shopProfile:slug},null,c.signal).then(setShop).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>c.abort()},[slug]);
 return error?<main className="sw-wrap"><p role="alert">{error}</p></main>:!shop?<p role="status">در حال بارگیری فروشگاه…</p>:<><section className="sw-wrap pk-shop-profile"><h1>{shop.name}</h1><p>{shop.city}</p><p>{shop.description}</p></section><Suspense fallback={<p>در حال دریافت اعلانات…</p>}><AdMarket key={slug+'-'+search} search={search} shop={slug} viewer={viewer}/></Suspense></>
}
function Admin(){
 const [queue,setQueue]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const c=new AbortController();request({},{action:'market-queue'},c.signal).then(setQueue).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>c.abort()},[retry]);
 async function review(id,kind,decision){setBusy(true);setError('');try{await request({},{action:'market-review',id,queue:kind,decision});setRetry(n=>n+1)}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <main className="sw-wrap ad-page"><h1>مدیریت بازار</h1>{error&&<p role="alert">{error}</p>}{queue&&[['reports','گزارش‌ها','report',[['dismiss','رد گزارش'],['hide','برداشتن اعلان']]] ,['promotions','درخواست‌های Featured / Boost','promotion',[['approve','تأیید'],['reject','رد']]],['hidden','اعلانات برداشته‌شده','listing',[['restore','بازگرداندن']]]].map(([key,label,kind,options])=><section key={key} className="pk-market-tools"><h2>{label}</h2>{queue[key].map(row=><article key={row.id}><p>{row.listing_id&&kind!=='listing'?<a href={'/ads/'+row.listing_id}>{row.listing?.title||'مشاهده اعلان'}</a>:row.title} · {reasons[row.reason]||row.kind||''}</p><p>{row.note}</p>{options.map(([decision,text])=><button key={decision} disabled={busy} onClick={()=>review(row.id,kind,decision)}>{text}</button>)}</article>)}{!queue[key].length&&<p>موردی وجود ندارد.</p>}</section>)}</main>
}
export function ShopPages({page,viewer,search=''}){return page==='my-shop'?<ShopEditor/>:page==='market-admin'?<Admin/>:<PublicShop slug={page.slice(6)} viewer={viewer} search={search}/>}
