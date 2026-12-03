import {useEffect,useRef,useState} from 'react';
import {priceLabel,request} from './listings';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import './store.css';

const stateNames={pending:'منتظر پاسخ فروشنده',accepted:'تأیید شده',declined:'رد شده',cancelled:'لغو شده',completed:'تحویل شده'};
const actionNames={accepted:'تأیید خرید',declined:'رد درخواست',completed:'ثبت تحویل',cancelled:'لغو درخواست'};
function PlaceRequest({id}){
  const [ad,setAd]=useState(null),[result,setResult]=useState(null),[error,setError]=useState('');
  const [busy,setBusy]=useState(false),[revision,setRevision]=useState(0);
  const nonce=useRef(null),lock=useRef(false);
  useEffect(()=>{
    const c=new AbortController();setAd(null);setError('');
    request({id},null,c.signal).then(v=>{if(!c.signal.aborted)setAd(v)}).catch(e=>{if(!c.signal.aborted)setError(e.message)});
    return ()=>c.abort();
  },[id,revision]);
  async function submit(){
    if(lock.current)return;lock.current=true;setBusy(true);setError('');
    nonce.current??=crypto.randomUUID();
    try{setResult(await request({},{action:'store-request',ad:id,nonce:nonce.current,price:ad.price,currency:ad.currency}))}
    catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}
  }
  if(result)return <section className="st-panel"><h2>درخواست خرید شما ثبت است</h2><p>وضعیت درخواست را در «خریدهای من» ببینید. زمان و محل تحویل را در چت با فروشنده تعیین کنید.</p><div className="st-actions"><a className="sw-primary" href={'/messages?thread='+result.thread}>گفت‌وگو با فروشنده</a><a href="/purchases">خریدهای من</a></div></section>;
  return <section className="st-panel">{ad?<><small>{ad.shop?.name}</small><h2>{ad.title}</h2><strong>{priceLabel(ad.price,ad.currency,ad.negotiable)}</strong>
    {ad.shop?<><p>درخواست شما برای فروشنده فرستاده می‌شود. پس از تأیید، زمان و محل تحویل را در چت هماهنگ کنید.</p><button className="sw-primary" onClick={submit} disabled={busy}>{busy?'در حال فرستادن…':'فرستادن درخواست خرید'}</button></>:<p>این اعلان در ویترین فروشگاه فعال نیست. <a href={'/messages?ad='+id}>پیام به فروشنده</a></p>}</>:!error&&<p role="status">در حال دریافت معلومات اعلان…</p>}
    {error&&<p role="alert">{error} <button onClick={()=>setRevision(n=>n+1)}>دریافت دوبارهٔ اعلان</button></p>}</section>;
}

export function RequestList({side}){
  const [rows,setRows]=useState([]),[before,setBefore]=useState(null),[next,setNext]=useState(null),[rev,setRev]=useState(0);
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(''),[error,setError]=useState(''),[message,setMessage]=useState('');
  const lock=useRef(false);
  useEffect(()=>{
    const c=new AbortController();setLoading(true);setError('');
    request({},{action:'store-requests',side,before},c.signal).then(r=>{if(!c.signal.aborted){setRows(r.items);setNext(r.next)}}).catch(e=>{if(!c.signal.aborted)setError(e.message)}).finally(()=>{if(!c.signal.aborted)setLoading(false)});
    return ()=>c.abort();
  },[side,before,rev]);
  async function decide(row,decision){
    if(lock.current)return;lock.current=true;setBusy(row.id);setError('');setMessage('');
    try{
      const r=await request({},{action:'store-decide',id:row.id,decision});
      setRows(prev=>prev.map(item=>item.id===row.id?{...item,status:r.status}:item));
      setMessage(decision==='accepted'?'خرید تأیید شد و پیام هماهنگی تحویل برای خریدار فرستاده شد.':'وضعیت درخواست به‌روز شد.');
    }catch(e){setError(e.message)}finally{lock.current=false;setBusy('')}
  }
  return <section className="st-panel"><header className="st-row"><h2>{side==='buyer'?'خریدهای من':'درخواست‌های خریداران'}</h2><button className="sw-text-button" disabled={loading||!!busy} onClick={()=>setRev(n=>n+1)}>تازه‌سازی</button></header>
    {loading&&<p role="status">در حال دریافت درخواست‌ها…</p>}{error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    {!loading&&!error&&!rows.length&&<p>{side==='buyer'?'از صفحهٔ یک کالا در فروشگاه، «درخواست خرید» را انتخاب کنید.':'وقتی خریداری از ویترین شما درخواست خرید بفرستد، اینجا نمایش داده می‌شود.'}</p>}
    {rows.map(row=>{
      const actions=row.status==='pending'?(side==='seller'?['accepted','declined']:['cancelled']):row.status==='accepted'&&side==='seller'?['completed']:[];
      return <article key={row.id} className="st-request"><div className="st-row"><h3>{row.title}</h3><span className={'st-status st-status-'+row.status}>{stateNames[row.status]}</span></div>
        <p>{row.store_name} · {priceLabel(row.price,row.currency)} · <time>{formatAfghanDate(row.created_at)}</time></p>
        <div className="st-actions">{actions.map(key=><button key={key} disabled={!!busy} className={key==='accepted'?'sw-primary':'pk-outline'} onClick={()=>decide(row,key)}>{actionNames[key]}</button>)}<a href={'/messages?thread='+row.thread_id}>{side==='seller'?'چت با خریدار':'چت با فروشنده'}</a></div></article>;
    })}
    <div className="st-actions">{before&&<button onClick={()=>setBefore(null)}>تازه‌ترین درخواست‌ها</button>}{next&&<button onClick={()=>setBefore(next)}>درخواست‌های پیشین</button>}</div></section>;
}
export default function StoreRequests({search}){
  const ad=new URLSearchParams(search).get('ad');
  return <main className="sw-wrap st-page st-purchases"><a href="/ads">بازار اعلانات</a><h1>{ad?'درخواست خرید':'پیگیری خرید'}</h1>{ad?<PlaceRequest id={ad}/>:<RequestList side="buyer"/>}</main>;
}
