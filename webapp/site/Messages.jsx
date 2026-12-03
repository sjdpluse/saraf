import {useCallback,useEffect,useRef,useState} from 'react';
import {request} from './listings';
import {navigate} from './routes.mjs';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import './messages.css';

const call=(action,data={},signal)=>request({},{action,...data},signal);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function refreshVisible(load,delay){
 let timer,controller,stopped=false;
 async function tick(){
  clearTimeout(timer);
  if(stopped||document.hidden||controller)return;
  controller=new AbortController();
  try{await load(controller.signal)}finally{
    controller=null;if(!stopped&&!document.hidden)timer=setTimeout(tick,delay);
  }
 }
 function visibility(){if(document.hidden){clearTimeout(timer);controller?.abort()}else void tick()}
 void tick();document.addEventListener('visibilitychange',visibility);window.addEventListener('online',tick);
 return ()=>{stopped=true;clearTimeout(timer);controller?.abort();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('online',tick)};
}
function Inbox(){
 const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null),[more,setMore]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>refreshVisible(async signal=>{
   try{const r=await call('chat-inbox',{before:cursor},signal);if(!signal.aborted){setRows(r.items);setMore(r.more);setError('')}}
   catch(e){if(!signal.aborted)setError(e.message)}finally{if(!signal.aborted)setLoading(false)}
 },15000),[cursor,retry]);
 return <><div className="pc-heading"><h1>پیام‌های من</h1><button onClick={()=>setRetry(n=>n+1)}>تازه‌سازی</button></div>
   {error&&<p role="alert">{error}</p>}{loading?<p role="status">در حال دریافت پیام‌ها…</p>:!rows.length&&!error?<section className="pc-empty"><h2>{cursor?'گفت‌وگوی پیشین پیدا نشد':'هنوز پیامی ندارید'}</h2><p>اعلان دلخواه‌تان را باز کنید و «پیام به فروشنده» را بزنید. پاسخ‌های خریداران به اعلانات شما نیز اینجا می‌آیند.</p><a href="/ads">دیدن اعلانات</a></section>:null}
   <div className="pc-inbox">{rows.map(t=><a key={t.id} href={'/messages?thread='+t.id}><div><small>{t.buying?'گفت‌وگو با فروشنده':'خریدار · '+t.id.slice(0,6)}</small><h2>{t.title}</h2><p>{t.last_text}</p></div><div><time>{formatAfghanDate(t.updated_at)}</time>{t.unread&&<strong>خوانده‌نشده</strong>}</div></a>)}</div>
   <div className="pc-toolbar">{cursor&&<button onClick={()=>{setCursor(null);setLoading(true)}}>تازه‌ترین گفت‌وگوها</button>}{more&&<button onClick={()=>{setCursor(rows.at(-1).last_id);setLoading(true)}}>گفت‌وگوهای پیشین</button>}</div></>;
}
function Thread({ad,thread}){
 const [info,setInfo]=useState(null),[items,setItems]=useState([]),[draft,setDraft]=useState(''),[error,setError]=useState(''),[sending,setSending]=useState(false);
 const [older,setOlder]=useState(false),[loadingOlder,setLoadingOlder]=useState(false),[rev,setRev]=useState(0),[changing,setChanging]=useState(false);
 const latest=useRef(0),proof=useRef(null),pane=useRef(null),follow=useRef(true),alive=useRef(true),sendingRef=useRef(false),prepend=useRef(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const merge=useCallback((rows)=>{
  if(!rows?.length)return;
  latest.current=Math.max(latest.current,...rows.map(x=>x.id));
  setItems(old=>Array.from(new Map([...old,...rows].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id));
 },[]);
 useEffect(()=>{
   if(!ad)return;const c=new AbortController();
   call('chat-start',{ad},c.signal).then(v=>{if(c.signal.aborted)return;if(v.thread)navigate('messages','?thread='+v.thread);else{setInfo(v);setError('')}}).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>c.abort();
 },[ad,rev]);
 useEffect(()=>{
  if(!thread)return;
  return refreshVisible(async signal=>{
   try{
    let again;
    do{
     const after=latest.current||null,r=await call('chat-window',{thread,after},signal);
     if(signal.aborted)return;if(r.items.some(m=>!m.mine))window.dispatchEvent(new Event('pakat:chat-read'));merge(r.items);setInfo(r);if(!after)setOlder(r.more);
     again=r.items.length===40&&latest.current<r.latest;
    }while(again&&!signal.aborted&&!document.hidden);
    setError('');
   }catch(e){if(!signal.aborted)setError(e.message)}
  },8000);
 },[thread,rev,merge]);
 useEffect(()=>{const box=pane.current;if(!box)return;
  if(prepend.current!==null){box.scrollTop+=box.scrollHeight-prepend.current;prepend.current=null}
  else if(follow.current)box.scrollTop=box.scrollHeight;
 },[items]);
 async function loadOlder(){
  if(loadingOlder||!items.length)return;setLoadingOlder(true);
  try{const r=await call('chat-window',{thread,before:items[0].id});if(!alive.current)return;
   if(r.items.length)prepend.current=pane.current.scrollHeight;merge(r.items);setOlder(r.more)
  }catch(e){if(alive.current)setError(e.message)}finally{if(alive.current)setLoadingOlder(false)}
 }
 async function send(e){
  e.preventDefault();const text=draft.trim();if(!text||sendingRef.current)return;
  sendingRef.current=true;setSending(true);setError('');
  if(!proof.current||proof.current.text!==text)proof.current={text,nonce:crypto.randomUUID()};
  try{
   const r=await call('chat-send',{...(thread?{thread}:{ad}),...proof.current});
   if(!alive.current)return;proof.current=null;setDraft('');follow.current=true;
   if(ad)navigate('messages','?thread='+r.id);else setRev(n=>n+1);
  }catch(e){if(alive.current)setError(e.message)}finally{sendingRef.current=false;if(alive.current)setSending(false)}
 }
 async function block(){setChanging(true);try{await call('chat-block',{thread,stop:!info.blocked_by_me});if(alive.current)setRev(n=>n+1)}catch(e){if(alive.current)setError(e.message)}finally{if(alive.current)setChanging(false)}}
 const closed=info&&(info.own||info.available===false||info.blocked);
 return <><a href="/messages">همهٔ پیام‌ها</a><header className="pc-heading"><div><small>{thread&&info&&!info.buying?'گفت‌وگو با خریدار · '+thread.slice(0,6):'پیام به فروشنده'}</small><h1>{info?.title||'گفت‌وگوی اعلان'}</h1></div>{(info?.listing_id||ad)&&info?.available!==false&&<a href={'/ads/'+(info?.listing_id||ad)}>دیدن اعلان</a>}</header>
 {error&&<p role="alert">{error} <button onClick={()=>setRev(n=>n+1)}>تلاش دوباره</button></p>}
 {info?<>{info.own?<p>این اعلان شماست. پیام خریداران را در «همهٔ پیام‌ها» ببینید.</p>:<>
 {thread&&<div className="pc-transcript" ref={pane} onScroll={()=>{const p=pane.current;follow.current=p.scrollHeight-p.scrollTop-p.clientHeight<90}} aria-label="پیام‌های این گفت‌وگو">
 {older&&<button disabled={loadingOlder} onClick={loadOlder}>نمایش پیام‌های قبلی</button>}{items.map(m=><article className={m.mine?'pc-mine':''} key={m.id}><small>{m.mine?'شما':info.buying?'فروشنده':'خریدار'}</small><p dir="auto">{m.body}</p><time>{formatAfghanDate(m.sent_at)}</time></article>)}</div>}
 {closed?<p role="status">{info.blocked?'ارسال پیام در این گفت‌وگو متوقف است.':'این اعلان از بازار برداشته شده است. پیام‌های پیشین در دسترس‌اند.'}</p>:
 <form className="pc-compose" onSubmit={send}><label htmlFor="pc-message">پیام شما</label><textarea id="pc-message" dir="auto" maxLength={2000} rows={3} placeholder={thread?'پاسخ خود را بنویسید…':'دربارهٔ قیمت، وضعیت یا محل تحویل بپرسید…'} value={draft} disabled={sending} onChange={e=>setDraft(e.target.value)}/><button className="sw-primary" disabled={sending||!draft.trim()}>{sending?'در حال ارسال…':'ارسال پیام'}</button></form>}
 {thread&&<details className="pc-settings"><summary>تنظیمات گفت‌وگو</summary><p>این تنظیم روی پیام‌های میان شما و این کاربر در تمام اعلانات اثر دارد.</p><button disabled={changing} onClick={block}>{info.blocked_by_me?'برداشتن مسدودیت':'مسدود کردن این کاربر'}</button></details>}</>}</>:!error&&<p role="status">در حال باز کردن گفت‌وگو…</p>}</>;
}
export default function Messages({search}){
 const params=new URLSearchParams(search),thread=params.get('thread'),ad=params.get('ad');
 const valid=(!thread||uuid.test(thread))&&(!ad||uuid.test(ad))&&!(ad&&thread);
 return <main className="sw-wrap pc-page" dir="rtl">{!valid?<><h1>نشانی گفت‌وگو معتبر نیست</h1><a href="/messages">بازگشت به پیام‌ها</a></>:thread||ad?<Thread key={thread||ad} thread={thread} ad={ad}/>:<Inbox/>}</main>;
}
