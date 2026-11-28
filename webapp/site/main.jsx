import React,{lazy,Suspense,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowsClockwise,ArrowsLeftRight,Clock,Headset,UserCircle,Wallet,ClipboardText,ChatCircleDots,SignOut,Bell} from '@phosphor-icons/react';
import Markets,{tabs} from './Markets';
import {readMarket} from './market';
import {signIn} from './login';
import {setWebsiteLogin,websiteClientId} from '../src/lib/customerTransport';
import {resumeOriginalOrderCards} from '../src/lib/originalAutoOrderCard';
import {api} from '../src/lib/api';
import brand from '../../logosaraf.png';
import banner from '../src/assets/cards/04.webp';
import './site.css';

const Customer = lazy(()=>import('./Customer'));
const publicPages = new Set([...tabs.map(t=>t[0]),'about','terms','justmarkets','justmarkets-guide','justmarkets-verification','justmarkets-deposit']);
const customerPages = new Set(['buy','sell','orders','kyc','reviews','notifications']);
function currentPage() {
  const name=window.location.hash.slice(1);
  return publicPages.has(name) || customerPages.has(name) ? name : 'market';
}
function navigate(name) {
  const page = name==='home' || name==='menu' ? 'market' : name;
  window.location.hash = publicPages.has(page)||customerPages.has(page)?page:'market';
}
const menu=[['orders','سفارش‌های من',ClipboardText],['reviews','نظر مشتریان',ChatCircleDots],
  ['notifications','تنظیم پیام‌ها',Bell],['justmarkets','JustMarkets',Wallet]];
function Website() {
  const [page,setPage]=useState(currentPage),[data,setData]=useState(null),[busy,setBusy]=useState(false),[marketError,setMarketError]=useState('');
  const [refresh,setRefresh]=useState(0),[account,setAccount]=useState(null),[signing,setSigning]=useState(false),[loginError,setLoginError]=useState('');
  const [clientId,setClientId]=useState(null),[configAttempt,setConfigAttempt]=useState(0);
  const [asset,setAsset]=useState('USDT'),[resume,setResume]=useState(null);
  const atMarket=tabs.some(t=>t[0]===page);
  useEffect(()=>{const change=()=>{setPage(currentPage());setLoginError('');window.scrollTo(0,0)};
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
  useEffect(()=>{let active=true;
    websiteClientId().then(id=>{if(active)setClientId(id)}).catch(()=>{if(active)setClientId(0)});
    return ()=>{active=false};
  },[configAttempt]);
  async function login() {if(signing)return;setSigning(true);setLoginError('');
    try {setAccount(await signIn(clientId))}catch(e){setLoginError(e.message)}finally{setSigning(false)}}
  function startTransaction(side,token='USDT'){setResume(null);setAsset(token);navigate(side)}
  const gate=customerPages.has(page)&&!account;
  return <div className="sw">
    <header className="sw-header"><div className="sw-wrap sw-header-row">
      <a href="#market" aria-label="صراف، صفحهٔ نخست"><img src={brand} alt="صراف" className="sw-logo"/></a>
      <nav aria-label="منوی اصلی"><a href="#market">بازار ارز</a><a href="#metals">طلا و نقره</a><a href="#convert">ابزارهای مالی</a><a href="#about">دربارهٔ صراف</a></nav>
      <div className="sw-header-account">{account?<><a href="#orders"><UserCircle/>{account.user.first_name || 'حساب من'}</a>
        <button aria-label="خروج از حساب" onClick={()=>{setWebsiteLogin(null);setAccount(null);setResume(null);navigate('market')}}><SignOut/></button></>:
        <a href="#orders"><UserCircle/> حساب من</a>}</div>
    </div></header>
    {atMarket ? <main className="sw-wrap">
      <section className="sw-hero"><div><div className="sw-kicker">صراف افغانستان</div>
        <h1>بازار ارز <span>افغانستان</span></h1>
        <p>نرخ سرای شهزاده، صرافی‌های محلی و بازار جهانی را در یک‌جا ببینید.</p>
        <a className="sw-hero-link" href="#buy"><ArrowsLeftRight/> خرید و فروش تتر</a>
      </div><img src={banner} alt="اسکناس‌های افغانی و دالر با نشان صراف"/></section>
      <div className="sw-layout"><section className="sw-board">
        <div className="sw-board-title"><div><div className="sw-kicker">بازار کابل</div><h2>{tabs.find(t=>t[0]===page)[1]}</h2></div>
        <button className="sw-refresh" disabled={busy} onClick={()=>setRefresh(v=>v+1)}><ArrowsClockwise size={18}/> تازه‌سازی</button></div>
        <nav className="sw-tabs" aria-label="بازارها و ابزارها">{tabs.map(([id,name,Icon])=><a key={id} href={'#'+id} aria-current={page===id?'page':undefined}><Icon/>{name}</a>)}</nav>
        <div className="sw-market-content">
          {busy&&!data&&<p role="status">در حال دریافت نرخ‌ها…</p>}
          {marketError&&<p role="status" className="sw-alert">{marketError}{data?' آخرین نرخ دریافت‌شده نمایش داده می‌شود.':''}</p>}
          <Markets page={page} data={data}/>
        </div>
        {data?.fetchedAt&&<div className="sw-time"><Clock/>آخرین دریافت به وقت کابل <bdi>{new Intl.DateTimeFormat('fa-AF',{timeZone:'Asia/Kabul',dateStyle:'medium',timeStyle:'short'}).format(new Date(data.fetchedAt))}</bdi></div>}
      </section>
      <aside className="sw-sidebar"><div className="sw-trade"><span className="sw-coin" aria-hidden="true">₮</span>
        <h2>معاملهٔ تتر</h2><p>پرداخت و دریافت به افغانی</p>
        <button onClick={()=>startTransaction('buy')}>خرید تتر</button><button onClick={()=>startTransaction('sell')}>فروش تتر</button>
        <small>نرخ نهایی و کارمزد را پیش از ثبت سفارش می‌بینید.</small></div>
        <div className="sw-services"><h3>خدمات صراف</h3>{menu.map(([id,name,Icon])=><a key={id} href={'#'+id}><Icon/>{name}</a>)}
          <a href="https://t.me/SJDPLUS"><Headset/>پشتیبانی</a></div>
      </aside></div>
    </main> : gate ? <main className="sw-wrap sw-gate"><div className="sw-services"><UserCircle size={40}/><h1>{page==='buy'?'خرید تتر و USDC':page==='sell'?'فروش تتر و USDC':'حساب صراف'}</h1>
      <p>با همان حساب تلگرام خود وارد شوید تا سفارش‌ها، سوابق و تأیید هویت شما در سایت و ربات یکسان باشند.</p>
      <button className="sw-primary" onClick={clientId===0?()=>setConfigAttempt(v=>v+1):login} disabled={signing || clientId===null}>{clientId===0?'تلاش دوباره برای اتصال':signing?'در انتظار تأیید تلگرام…':'ورود با تلگرام'}</button>
      {loginError&&<p role="alert">{loginError}</p>}<a href="https://t.me/sarafiaf_bot">باز کردن ربات صراف</a></div></main> :
      <Suspense fallback={<p className="sw-wrap">در حال بارگذاری…</p>}><Customer {...{page,navigate,asset,setAsset,resume,setResume,startTransaction}}/></Suspense>}
    <footer className="sw-wrap sw-footer"><span>صراف افغانستان · SJDVerse</span><div><a href="#terms">شرایط استفاده</a><a href="#about">دربارهٔ صراف</a><a href="https://t.me/SJDPLUS">پشتیبانی</a></div></footer>
  </div>;
}
createRoot(document.getElementById('root')).render(<Website/>);
