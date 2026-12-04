import {useEffect,useState} from 'react';
import {apiError,request} from './listings';
import {customerCredential} from '../src/lib/customerTransport';
import {latinDigits} from '../src/lib/digits.mjs';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {openPhoto} from './media/imageDecoder.mjs';
import './promotions.css';

export const kindNames={boost:'بالا آوردن اعلان',featured:'اعلان ویژه',membership:'پلن فروشنده'};
export const states={awaiting_payment:'منتظر رسید',pending:'در انتظار بررسی',approved:'تأیید شده',rejected:'رد شده',cancelled:'لغو شده'};
export const amountText=n=>Number(n).toLocaleString('fa-AF')+' افغانی';
export const marketCall=(action,body={},signal)=>request({},{action,...body},signal);
export function useQuery(action,body={},revision=0){
  const key=JSON.stringify(body);
  const [result,setResult]=useState({loading:true});
  useEffect(()=>{
    if(!action){setResult({});return}
    const c=new AbortController();setResult(prev=>prev.key===action+key&&prev.data?{...prev,loading:true}:{loading:true});
    marketCall(action,JSON.parse(key),c.signal).then(data=>{if(!c.signal.aborted)setResult({data,key:action+key})})
      .catch(e=>{if(!c.signal.aborted)setResult({error:e.message})});
    return ()=>c.abort();
  },[action,key,revision]);
  return result;
}
export function Feedback({result}){return result.loading?<p role="status">در حال دریافت…</p>:result.error?<p role="alert">{result.error}</p>:null}
export function Pager({page,more,setPage}){
  return (page>0||more)?<nav className="pm-pages" aria-label="صفحه‌بندی"><button disabled={!page} onClick={()=>setPage(page-1)}>قبلی</button><span>صفحه {page+1}</span><button disabled={!more} onClick={()=>setPage(page+1)}>بعدی</button></nav>:null;
}
async function receiptRequest(id,view,ref,body,signal){
  const headers={Authorization:'Bearer '+customerCredential()};
  if(!view){headers['X-Pakat-Reference']=ref;headers['Content-Type']='image/webp'}
  const r=await fetch('/api/promotion-receipt?id='+encodeURIComponent(id)+(view?'&view=1':''),{method:'POST',headers,credentials:'omit',cache:'no-store',body,signal});
  if(!r.ok)throw Error(await apiError(r)||'درخواست رسید تکمیل نشد. دوباره تلاش کنید.');
  return view?r.blob():r.json();
}
async function receiptImage(file){
  const opened=await openPhoto(file);
  try{
    const img=opened.image,w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
    const scale=Math.min(1,2000/Math.max(w,h)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    for(const q of [.9,.75,.55]){
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',q));
      if(image?.type==='image/webp'&&image.size<=2000000)return image;
    }
    throw Error('ذخیرهٔ عکس رسید ممکن نشد. یک تصویر کوچک‌تر انتخاب کنید.');
  }finally{opened.close()}
}
function Receipt({id,onViewed}){
  const [show,setShow]=useState(false),[src,setSrc]=useState(''),[error,setError]=useState('');
  useEffect(()=>{
    if(!show)return;
    const c=new AbortController();let url;
    receiptRequest(id,true,undefined,undefined,c.signal).then(blob=>{
      if(!c.signal.aborted){url=URL.createObjectURL(blob);setSrc(url)}
    }).catch(e=>{if(!c.signal.aborted)setError(e.message)});
    return ()=>{c.abort();if(url)URL.revokeObjectURL(url)};
  },[id,show]);
  return <div>{!show?<button type="button" onClick={()=>{setShow(true);setError('')}}>مشاهدهٔ رسید</button>:<>{src?<a href={src} target="_blank" rel="noreferrer"><img className="pm-receipt" src={src} alt="رسید پرداخت حساب‌پی" onLoad={()=>onViewed?.()}/></a>:<p role="status">{error||'در حال دریافت رسید…'}</p>}<button type="button" onClick={()=>{setShow(false);setSrc('')}}>بستن رسید</button></>}</div>;
}
function SendReceipt({invoice,refresh}){
  const [ref,setRef]=useState(''),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function send(e){
    e.preventDefault();if(!file||busy)return;setBusy(true);setError('');
    try{await receiptRequest(invoice.id,false,ref.trim(),await receiptImage(file));refresh()}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  async function cancel(){setBusy(true);setError('');try{await marketCall('promo-cancel',{id:invoice.id});refresh()}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <div className="pm-checkout">{invoice.kind!=='membership'&&(!invoice.listing_id||invoice.listing?.hidden_at)?<p role="alert">این اعلان برداشته شده است. پرداخت تازه انجام ندهید. اگر پیشتر پرداخت کرده‌اید، رسید را برای پیگیری بفرستید.</p>:<p>در حساب‌پی، <strong>{amountText(invoice.amount_afn)}</strong> را به شمارهٔ <strong dir="ltr">{invoice.recipient}</strong> انتقال دهید. اگر قبلاً پرداخت کرده‌اید، فقط رسید همان انتقال را بفرستید.</p>}
    <form onSubmit={send}><label className="sw-field">شمارهٔ تراکنش حساب‌پی<input required dir="ltr" value={ref} minLength={4} maxLength={64} pattern="[A-Za-z0-9][A-Za-z0-9_\-]{3,63}" onChange={e=>setRef(latinDigits(e.target.value))}/></label>
    <label className="sw-field">عکس رسید<input type="file" required accept="image/*" onChange={e=>setFile(e.target.files[0])}/></label>
    <button className="sw-primary" disabled={busy||!file}>{busy?'در حال ثبت…':'ارسال رسید برای بررسی'}</button></form>
    <details><summary>لغو درخواست پیش از پرداخت</summary><p>اگر انتقالی انجام نداده‌اید، می‌توانید این درخواست را لغو کنید.</p><button disabled={busy} onClick={cancel}>لغو این درخواست</button></details>
    {error&&<p role="alert">{error}</p>}</div>;
}
function Review({invoice,refresh,viewed}){
  const [ref,setRef]=useState(''),[amount,setAmount]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function review(decision){
    setBusy(true);setError('');
    try{await marketCall('promo-review',{id:invoice.id,decision,ref:ref.trim(),amount:Number(amount),note:note.trim()});refresh()}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <div className="pm-checkout"><p>در تاریخچهٔ حساب‌پی، واریز به شمارهٔ <bdi>{invoice.recipient}</bdi> را پیدا کنید و مشخصات همان تراکنش دریافتی را وارد کنید.</p>
    <label className="sw-field">شمارهٔ تراکنش دریافتی<input dir="ltr" maxLength={64} value={ref} onChange={e=>setRef(latinDigits(e.target.value))}/></label>
    <label className="sw-field">مبلغ دریافتی به افغانی<input type="number" min="1" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <label className="sw-field">یادداشت برای فروشنده (برای رد الزامی است)<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
    <div className="pm-actions"><button className="sw-primary" disabled={busy||!viewed||!invoice.submitted_at||!amount||!ref.trim()} onClick={()=>review('approve')}>تأیید دریافت و فعال‌سازی</button><button disabled={busy||note.trim().length<3} onClick={()=>review('reject')}>رد با ذکر دلیل</button></div>{error&&<p role="alert">{error}</p>}</div>;
}
export function Invoice({item,admin=false,refresh}){
  const [viewed,setViewed]=useState(false);
  return <article className="pm-invoice"><header><div><small>{kindNames[item.kind]}</small><h3>{item.listing_id?<a href={'/ads/'+item.listing_id}>{item.title_snapshot}</a>:item.title_snapshot}</h3></div><span className={'pm-status pm-'+item.status}>{states[item.status]}</span></header>
    <dl className="pm-facts"><dt>مبلغ</dt><dd>{item.amount_afn?amountText(item.amount_afn):'سابقهٔ پیشین بدون مبلغ ثبت‌شده'}</dd>
    {item.discount_afn>0&&<><dt>قیمت عادی بوست</dt><dd>{amountText(item.amount_afn+item.discount_afn)}</dd><dt>تخفیف عضویت</dt><dd>{amountText(item.discount_afn)}</dd></>}
    {item.duration_days>0&&<><dt>مدت ویژه</dt><dd>{item.duration_days} روز</dd></>}
    <dt>تاریخ درخواست</dt><dd>{formatAfghanDate(item.created_at)}</dd>
    {item.transfer_ref&&<><dt>شمارهٔ تراکنش اعلام‌شده</dt><dd><bdi>{item.transfer_ref}</bdi></dd></>}
    {item.submitted_at&&<><dt>ارسال رسید</dt><dd>{formatAfghanDate(item.submitted_at)}</dd></>}
    {item.reviewed_at&&<><dt>آخرین تصمیم</dt><dd>{formatAfghanDate(item.reviewed_at)}</dd></>}
    {item.active_until&&<><dt>{item.kind==='membership'?'پایان این دورهٔ عضویت':'پایان ویژه‌سازی'}</dt><dd>{formatAfghanDate(item.active_until)}</dd></>}
    {item.review_note&&<><dt>یادداشت مدیر</dt><dd>{item.review_note}</dd></>}
    <dt>شمارهٔ درخواست</dt><dd className="pm-id" dir="ltr">{item.id}</dd></dl>
    {item.submitted_at&&<Receipt id={item.id} onViewed={()=>setViewed(true)}/>}
    {!admin&&item.status==='awaiting_payment'&&<SendReceipt invoice={item} refresh={refresh}/>}
    {admin&&item.status==='pending'&&<Review invoice={item} refresh={refresh} viewed={viewed}/>}</article>;
}
export function Payments({admin=false,revision,refresh,exclude}){
  const [status,setStatus]=useState(admin?'pending':''),[page,setPage]=useState(0);
  const result=useQuery(admin?'promo-admin':'promo-own',{status,page},revision);
  const items=result.data?.items.filter(i=>i.id!==exclude);
  return <section className="pm-section"><div className="pm-section-head"><h2>{admin?'درخواست‌های پرداخت':'سابقهٔ پرداخت‌ها'}</h2><label>وضعیت <select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">همه</option>{Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
    <Feedback result={result}/>{items?.map(i=><Invoice key={i.id} item={i} admin={admin} refresh={refresh}/>)}{items?.length===0&&<p>درخواستی در این فهرست وجود ندارد.</p>}<Pager page={page} more={result.data?.more} setPage={setPage}/></section>;
}
export default function SellerPromotions({listing}){
  const [revision,setRevision]=useState(0),[id,setId]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const refresh=()=>setRevision(n=>n+1);
  const plans=useQuery('promo-quotes',{},revision),ad=useQuery(listing?'owned':null,{id:listing}),detail=useQuery(id?'promo-detail':null,{id},revision);
  async function open(p){setBusy(true);setError('');try{const r=await marketCall('promo-open',{id:listing,kind:p.kind,amount:p.amount_afn,days:p.days});setId(r.id);refresh()}catch(e){setError(e.message);refresh()}finally{setBusy(false)}}
  return <><section className="pm-section"><h2>{ad.data?'ارتقای «'+ad.data.title+'»':'تعرفهٔ ارتقای اعلان'}</h2><Feedback result={plans}/><Feedback result={ad}/>
    <div className="pm-plans">{plans.data?.map(p=><article key={p.kind}><h3>{kindNames[p.kind]}</h3><strong>{amountText(p.amount_afn)}</strong><p>{p.kind==='boost'?'پس از تأیید، یک‌بار به ابتدای تازه‌ترین اعلانات می‌آید.':p.days+' روز نشان ویژه و یک‌بار بالا آمدن. 4 جایگاه ویژه بین اعلانات مرتبط هر ساعت به نوبت می‌چرخد.'}</p>
    {p.standard_amount_afn>p.amount_afn&&<p>قیمت عادی {amountText(p.standard_amount_afn)} · تخفیف عضویت {amountText(p.standard_amount_afn-p.amount_afn)}</p>}
    {!p.enabled?<small>فروش این خدمت فعلاً بسته است.</small>:ad.data?<button className="sw-primary" disabled={busy} onClick={()=>open(p)}>دریافت صورتحساب</button>:!listing&&<a href="/my-ads">انتخاب اعلان من</a>}</article>)}</div>
    {error&&<p role="alert">{error}</p>}</section>
    <Feedback result={detail}/>{detail.data&&<Invoice key={detail.data.id} item={detail.data} refresh={refresh}/>}
    <Payments revision={revision} refresh={refresh} exclude={detail.data?.id}/></>;
}
