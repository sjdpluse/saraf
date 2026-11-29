import React,{lazy,Suspense,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowsClockwise,ArrowsLeftRight,Clock,UserCircle,SignOut} from '@phosphor-icons/react';
import MarketMotion from './MarketMotion';
import Markets,{tabs} from './Markets';
import {readMarket} from './market';
import Directory from './Directory';
import AccountGate from './AccountGate';
import TelegramApproval from './TelegramApproval';
import {approvalOrigin,approvalHash} from './telegramApproval.mjs';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {restoreWebsiteAccount,endWebsiteSession} from '../src/lib/customerTransport';
import {readWebsiteSession,maintainWebsiteSession,sessionKey} from '../src/lib/websiteSession.mjs';
import {resumeOriginalOrderCards} from '../src/lib/originalAutoOrderCard';
import {api} from '../src/lib/api';
import afghanistanMap from '../src/assets/map(1).webp';
import './site.css';

const Customer = lazy(()=>import('./Customer'));
const Classifieds = lazy(()=>import('./Classifieds'));
const publicPages = new Set([...tabs.map(t=>t[0]),'ads','directory','about','terms','justmarkets','justmarkets-guide','justmarkets-verification','justmarkets-deposit']);
const customerPages = new Set(['login','ad-new','my-ads','register','buy','sell','orders','kyc','reviews','notifications']);
const adPath = /^(ad|ad-edit)\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function knownPage(page){return publicPages.has(page)||customerPages.has(page)||adPath.test(page)}
function currentPage() {
  const name=window.location.hash.slice(1);
  return knownPage(name) ? name : 'ads';
}
function navigate(name) {
  const page = name==='home' || name==='menu' ? 'ads' : name;
  window.location.hash = knownPage(page)?page:'ads';
}
function Website() {
  const [page,setPage]=useState(currentPage),[data,setData]=useState(null),[busy,setBusy]=useState(false),[marketError,setMarketError]=useState('');
  const [refresh,setRefresh]=useState(0),[account,setAccount]=useState(restoreWebsiteAccount),[loginError,setLoginError]=useState('');
  const [asset,setAsset]=useState('USDT'),[resume,setResume]=useState(null);
  const atMarket=tabs.some(t=>t[0]===page);
  useEffect(()=>{const change=()=>{setPage(currentPage());setLoginError('');window.scrollTo({top:0,behavior:'instant'})};
    window.addEventListener('hashchange',change);return ()=>window.removeEventListener('hashchange',change);},[]);
  useEffect(()=>{if(!atMarket)return; const controller=new AbortController();setBusy(true);setMarketError('');
    readMarket(null,controller.signal).then(r=>{if(!controller.signal.aborted)setData(r)}).catch(()=>{
      if(!controller.signal.aborted)setMarketError('دریافت نرخ‌های تازه ممکن نشد.');
    }).finally(()=>{if(!controller.signal.aborted)setBusy(false)});return ()=>controller.abort();
  },[refresh,atMarket]);
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setRefresh(v=>v+1)},300000);return ()=>clearInterval(timer)},[]);
  const [checking,setChecking]=useState(()=>!account&&!!readWebsiteSession()?.refreshToken);
  useEffect(()=>{
    let active=true,timer;
    async function sync(){
      clearTimeout(timer);
      let delay=30000;
      try{
        const next=await maintainWebsiteSession();
        if(!active)return;
        setAccount(old=>old?.user.id===next?.user.id && old?.expires===next?.expires?old:next);
        if(!next)setResume(null);
        const saved=readWebsiteSession();
        if(next)delay=Math.max(1000,next.expires*1000-Date.now()-(saved?.refreshToken?55000:0));
        if(!next&&!saved?.refreshToken)delay=0;
      }catch{if(active)setLoginError('اتصال برای تمدید نشست برقرار نشد. دوباره تلاش می‌کنیم.')}
      finally{if(active){setChecking(false);clearTimeout(timer);if(delay)timer=setTimeout(sync,delay)}}
    }
    const visible=()=>{if(!document.hidden)void sync()};
    const changed=e=>{if(!e.key||e.key===sessionKey)void sync()};
    void sync();window.addEventListener('storage',changed);window.addEventListener('online',visible);
    document.addEventListener('visibilitychange',visible);
    return ()=>{active=false;clearTimeout(timer);window.removeEventListener('storage',changed);
      window.removeEventListener('online',visible);document.removeEventListener('visibilitychange',visible)};
  },[account?.user.id,account?.expires]);
  useEffect(()=>{if(!account)return;
    const retry=()=>{if(!document.hidden)void resumeOriginalOrderCards(row=>api.deliverOriginalOrderCard(row))};
    retry();window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry);
    return ()=>{window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)};
  },[account?.user.id]);
  function startTransaction(side,token='USDT'){setResume(null);setAsset(token);navigate(side)}
  useEffect(()=>{if((page==='register'||page==='login')&&account)navigate('ads')},[page,account]);
  useEffect(()=>{
    const titles={ads:'بازار اعلانات افغانستان','my-ads':'اعلانات من','ad-new':'ثبت اعلان',login:'ورود',register:'ساخت حساب',directory:'فهرست خدمات',orders:'سفارش‌های من',about:'دربارهٔ پاکت',terms:'شرایط استفاده',buy:'خرید تتر',sell:'فروش تتر',kyc:'تأیید هویت',reviews:'نظر مشتریان',notifications:'تنظیم پیام‌ها',justmarkets:'JustMarkets','justmarkets-guide':'راهنمای JustMarkets','justmarkets-verification':'تأیید حساب JustMarkets','justmarkets-deposit':'واریز به JustMarkets'};
    const name=titles[page]||tabs.find(t=>t[0]===page)?.[1]||(page.startsWith('ad-edit/')?'ویرایش اعلان':'جزئیات اعلان');
    document.title=name+' | پاکت';
  },[page]);
  const gate=(customerPages.has(page)||page.startsWith('ad-edit/'))&&!account;
  const classifieds=['ads','ad-new','my-ads'].includes(page)||adPath.test(page);
  return <div className="sw">
    <header className="sw-header"><div className="sw-wrap sw-header-row">
      <a className="sw-wordmark" href="#ads" aria-label="پاکت، صفحهٔ نخست"><img src="/pakat/icon-64.png" alt="" width="48" height="48"/><span>پاکت</span></a>
      <nav aria-label="منوی اصلی"><a href="#ads" aria-current={page==='ads'?'page':undefined}>بازار اعلانات</a><a href="#market" aria-current={page==='market'?'page':undefined}>بازار ارز</a><a href="#metals" aria-current={page==='metals'?'page':undefined}>طلا و نقره</a><a href="#directory" aria-current={page==='directory'?'page':undefined}>فهرست خدمات</a><a href="#about" aria-current={page==='about'?'page':undefined}>دربارهٔ پاکت</a></nav>
      <div className="sw-header-account">{account?<><a href="#orders"><UserCircle/>{account.user.first_name || 'حساب من'}</a>
        <button aria-label="خروج از حساب" onClick={()=>{void endWebsiteSession();setAccount(null);setResume(null);navigate('ads')}}><SignOut/></button></>:
        <><a href="#login"><UserCircle/> ورود</a><a href="#register">ساخت حساب</a></>}</div>
    </div></header>
    {atMarket ? <main className="sw-wrap"><MarketMotion key={page}/>
      {page==='market'&&<section className="sw-hero"><div>
        <h1>بازار ارز <span>افغانستان</span></h1>
        <p>نرخ سرای شهزاده، صرافی‌های محلی و بازار جهانی را در یک‌جا ببینید.</p>
        <div className="sw-hero-actions"><ArrowsLeftRight aria-hidden="true"/><a className="sw-hero-link" href="#buy" onClick={()=>startTransaction('buy')}>خرید تتر</a><a className="sw-hero-link" href="#sell" onClick={()=>startTransaction('sell')}>فروش تتر</a></div>
      </div><img src={afghanistanMap} alt="نقشهٔ افغانستان"/></section>}
      <section className="sw-board">
        <div className="sw-board-title"><div><div className="sw-kicker">بازار کابل</div><h2>{tabs.find(t=>t[0]===page)[1]}</h2></div>
        <button className="sw-refresh" disabled={busy} onClick={()=>setRefresh(v=>v+1)}><ArrowsClockwise size={18}/> تازه‌سازی</button></div>
        <nav className="sw-tabs" aria-label="بازارها و ابزارها">{tabs.map(([id,name,Icon])=><a key={id} href={'#'+id} aria-current={page===id?'page':undefined}><Icon/>{name}</a>)}</nav>
        <div key={page} className="sw-market-content">
          {busy&&!data&&<p role="status">در حال دریافت نرخ‌ها…</p>}
          {marketError&&<p role="status" className="sw-alert">{marketError}{data?' آخرین نرخ دریافت‌شده نمایش داده می‌شود.':''}</p>}
          <Markets page={page} data={data}/>
        </div>
        {data?.fetchedAt&&<div className="sw-time"><Clock/>آخرین دریافت به وقت کابل <bdi>{formatAfghanDate(data.fetchedAt)}</bdi></div>}
      </section>
    </main> : page==='directory' ? <Directory startTransaction={startTransaction}/> : page==='notifications' && account?.user.websiteOnly ? <main className="sw-wrap sw-gate"><p>وضعیت سفارش‌ها در حساب شما قابل پیگیری است.</p><a href="#orders">سفارش‌های من</a></main> : gate && checking ? <p className="sw-wrap" role="status">در حال بازیابی حساب…</p> : gate ? <AccountGate key={page} page={page} onLogin={value=>{setAccount(value);navigate('ads')}} notice={loginError}/> :
      <Suspense fallback={<p className="sw-wrap">در حال بارگذاری…</p>}>{classifieds?<Classifieds key={page} page={page}/>:<Customer {...{page,navigate,asset,setAsset,resume,setResume,startTransaction}}/>}</Suspense>}
    <footer className="pk-footer"><div className="sw-wrap sw-footer"><div className="pk-footer-brand"><a href="#ads" lang="en" dir="ltr">Pakat<span>.</span></a><span lang="en" dir="ltr">Your Digital Showcase</span></div><div className="sw-footer-meta"><bdi>Pakat · SJDplus</bdi><a href="https://www.instagram.com/pakat.af/" aria-label="اینستاگرام پاکت" dir="ltr">@pakat.af</a><a href="#terms">شرایط استفاده</a><a href="#about">دربارهٔ پاکت</a><a href="https://t.me/SJDPLUS">پشتیبانی</a></div></div></footer>
  </div>;
}
createRoot(document.getElementById('root')).render(window.location.origin===approvalOrigin && window.location.hash===approvalHash?<TelegramApproval/>:<Website/>);
