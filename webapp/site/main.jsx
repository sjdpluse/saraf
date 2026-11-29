import React,{lazy,Suspense,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowsClockwise,ArrowsLeftRight,Clock,UserCircle,Wallet,ClipboardText,ChatCircleDots,SignOut,Bell} from '@phosphor-icons/react';
import MarketMotion from './MarketMotion';
import Markets,{tabs} from './Markets';
import {readMarket} from './market';
import Directory from './Directory';
import AccountGate from './AccountGate';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import {setWebsiteLogin,restoreWebsiteAccount} from '../src/lib/customerTransport';
import {resumeOriginalOrderCards} from '../src/lib/originalAutoOrderCard';
import {api} from '../src/lib/api';
import afghanistanMap from '../src/assets/map(1).webp';
import './site.css';

const Customer = lazy(()=>import('./Customer'));
const Classifieds = lazy(()=>import('./Classifieds'));
const publicPages = new Set([...tabs.map(t=>t[0]),'ads','directory','about','terms','justmarkets','justmarkets-guide','justmarkets-verification','justmarkets-deposit']);
const customerPages = new Set(['ad-new','my-ads','register','buy','sell','orders','kyc','reviews','notifications']);
const adPath = /^(ad|ad-edit)\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function knownPage(page){return publicPages.has(page)||customerPages.has(page)||adPath.test(page)}
function currentPage() {
  const name=window.location.hash.slice(1);
  return knownPage(name) ? name : 'market';
}
function navigate(name) {
  const page = name==='home' || name==='menu' ? 'market' : name;
  window.location.hash = knownPage(page)?page:'market';
}
const menu=[['orders','سفارش‌های من',ClipboardText],['reviews','نظر مشتریان',ChatCircleDots],
  ['notifications','تنظیم پیام‌ها',Bell],['justmarkets','JustMarkets',Wallet]];
function Website() {
  const [page,setPage]=useState(currentPage),[data,setData]=useState(null),[busy,setBusy]=useState(false),[marketError,setMarketError]=useState('');
  const [refresh,setRefresh]=useState(0),[account,setAccount]=useState(restoreWebsiteAccount),[loginError,setLoginError]=useState('');
  const [asset,setAsset]=useState('USDT'),[resume,setResume]=useState(null);
  const atMarket=tabs.some(t=>t[0]===page);
  useEffect(()=>{const change=()=>{setPage(currentPage());setLoginError('');window.scrollTo({top:0,behavior:'instant'})};
    window.addEventListener('hashchange',change);return ()=>window.removeEventListener('hashchange',change);},[]);
  useEffect(()=>{const controller=new AbortController();setBusy(true);setMarketError('');
    readMarket(null,controller.signal).then(r=>{if(!controller.signal.aborted)setData(r)}).catch(()=>{
      if(!controller.signal.aborted)setMarketError('دریافت نرخ‌های تازه ممکن نشد.');
    }).finally(()=>{if(!controller.signal.aborted)setBusy(false)});return ()=>controller.abort();
  },[refresh]);
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setRefresh(v=>v+1)},300000);return ()=>clearInterval(timer)},[]);
  useEffect(()=>{if(!account)return;
    const retry=()=>{if(!document.hidden)void resumeOriginalOrderCards(row=>api.deliverOriginalOrderCard(row))};
    retry();window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry);
    const timer=setTimeout(()=>{setWebsiteLogin(null);setAccount(null);setResume(null);setLoginError('مدت ورود پایان یافت. دوباره وارد شوید.')},Math.max(0,account.expires*1000-Date.now()));
    return ()=>{clearTimeout(timer);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)};
  },[account]);
  function startTransaction(side,token='USDT'){setResume(null);setAsset(token);navigate(side)}
  useEffect(()=>{if(page==='register'&&account)navigate('orders')},[page,account]);
  const gate=(customerPages.has(page)||page.startsWith('ad-edit/'))&&!account;
  const classifieds=['ads','ad-new','my-ads'].includes(page)||adPath.test(page);
  return <div className="sw">
    <header className="sw-header"><div className="sw-wrap sw-header-row">
      <a className="sw-wordmark" href="#market" aria-label="کارایکس، صفحهٔ نخست" dir="ltr">karaex</a>
      <nav aria-label="منوی اصلی"><a href="#market">بازار ارز</a><a href="#ads">بازار آگهی</a><a href="#metals">طلا و نقره</a><a href="#directory">فهرست خدمات</a><a href="#about">دربارهٔ کارایکس</a></nav>
      <a className="sw-mobile-ads" href="#ads">بازار آگهی</a><div className="sw-header-account">{account?<><a href="#orders"><UserCircle/>{account.user.first_name || 'حساب من'}</a>
        <button aria-label="خروج از حساب" onClick={()=>{setWebsiteLogin(null);setAccount(null);setResume(null);navigate('market')}}><SignOut/></button></>:
        <><a href="#orders"><UserCircle/> ورود</a><a href="#register">ساخت حساب</a></>}</div>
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
    </main> : page==='directory' ? <Directory startTransaction={startTransaction}/> : page==='notifications' && account?.user.websiteOnly ? <main className="sw-wrap sw-gate"><p>وضعیت سفارش‌ها در حساب شما قابل پیگیری است.</p><a href="#orders">سفارش‌های من</a></main> : gate ? <AccountGate key={page} page={page} onLogin={setAccount} notice={loginError}/> :
      <Suspense fallback={<p className="sw-wrap">در حال بارگذاری…</p>}>{classifieds?<Classifieds key={page} page={page}/>:<Customer {...{page,navigate,asset,setAsset,resume,setResume,startTransaction}}/>}</Suspense>}
    <footer className="sw-wrap sw-footer"><section><h3>خدمات کارایکس</h3><nav aria-label="خدمات کارایکس">
      <a href="#ads">بازار آگهی</a><a href="#ad-new">ثبت آگهی</a><a href="#directory">فهرست و جست‌وجوی خدمات</a><a href="#buy" onClick={()=>startTransaction('buy')}>خرید تتر</a><a href="#sell" onClick={()=>startTransaction('sell')}>فروش تتر</a>
      {menu.filter(([id])=>id!=='notifications'||!account?.user.websiteOnly).map(([id,name,Icon])=><a key={id} href={'#'+id}><Icon/>{name}</a>)}
    </nav></section><div className="sw-footer-meta"><bdi>karaex · SJDplus</bdi><a href="#terms">شرایط استفاده</a><a href="#about">دربارهٔ کارایکس</a><a href="https://t.me/SJDPLUS">پشتیبانی</a></div></footer>
  </div>;
}
createRoot(document.getElementById('root')).render(<Website/>);
