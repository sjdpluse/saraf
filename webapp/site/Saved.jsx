import {useEffect,useState} from 'react';
import {request,priceLabel} from './listings';
import {galleryOf,mediaUrl} from './media/photos';
export default function Saved(){
 const params=new URLSearchParams(window.location.search);
 const [pendingSearch,setPendingSearch]=useState(()=>params.get('save'));
 const [tab,setTab]=useState(pendingSearch?'search':'ads'),[rows,setRows]=useState([]),[next,setNext]=useState(null),[cursor,setCursor]=useState(null),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[rev,setRev]=useState(0);
 useEffect(()=>{const c=new AbortController();setBusy(true);setErr('');
   request({},tab==='ads'?{action:'saved-list',before:cursor}:{action:'searches'},c.signal).then(r=>{if(!c.signal.aborted){setRows(tab==='ads'?r.items:r);setNext(r.next||null)}}).catch(e=>{if(!c.signal.aborted)setErr(e.message)}).finally(()=>{if(!c.signal.aborted)setBusy(false)});return()=>c.abort();
 },[tab,cursor,rev]);
 async function remove(row){setBusy(true);try{await request({},tab==='ads'?{action:'like',id:row.id,liked:false}:{action:'search-forget',id:row.id});setRev(n=>n+1)}catch(e){setErr(e.message);setBusy(false)}}
 async function keepSearch(){
  setBusy(true);setErr('');try{await request({},{action:'search-save',dest:pendingSearch,label:params.get('label')||'جست‌وجوی بازار'});setPendingSearch(null);window.history.replaceState(null,'','/saved');setRev(n=>n+1)}catch(e){setErr(e.message);setBusy(false)}
 }
 return <main className="sw-wrap pk-saved"><h1>ذخیره‌های من</h1>{pendingSearch&&<button className="sw-primary" disabled={busy} onClick={keepSearch}>ذخیرهٔ جست‌وجوی انتخاب‌شده</button>}<nav className="sw-segments">{[['ads','اعلانات پسندیده'],['search','جست‌وجوهای ذخیره‌شده']].map(([k,label])=><button key={k} aria-pressed={tab===k} onClick={()=>{if(k!==tab){setTab(k);setCursor(null);setRows([])}}}>{label}</button>)}</nav>
 {err&&<p role="alert">{err} <button onClick={()=>setRev(n=>n+1)}>تلاش دوباره</button></p>}{busy&&<p role="status">در حال دریافت…</p>}
 {rows.map(row=>{const photo=tab==='ads'&&galleryOf(row)[0];return <article key={row.id}><a href={tab==='ads'?'/ads/'+row.id:row.dest}>{photo&&<img width="72" height="64" alt="" loading="lazy" src={mediaUrl(row.id,photo,'thumb')}/>}<span><strong>{row.title||row.label}</strong>{tab==='ads'&&<small>{priceLabel(row.price,row.currency,row.negotiable)} · {row.city}</small>}</span></a><button disabled={busy} onClick={()=>remove(row)}>برداشتن</button></article>})}
 {!busy&&!err&&!rows.length&&<p>{tab==='ads'?'قلب کنار یک اعلان را بزنید تا اینجا پیدایش کنید.':'در بازار جست‌وجو کنید و «ذخیرهٔ این جست‌وجو» را بزنید.'} <a href="/ads">رفتن به بازار</a></p>}
 {next&&<button onClick={()=>setCursor(next)}>صفحهٔ بعد</button>}{cursor&&<button onClick={()=>setCursor(null)}>بازگشت به ابتدا</button>}</main>;
}
