import React,{lazy,Suspense,startTransition,useEffect,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {UserCircle,SignOut} from './icons';
import {marketNames} from './marketsNav';
import BrandMark from './BrandMark';
import Skeleton from './Skeleton';
import RouteBoundary from './RouteBoundary';
import AdMarket from './AdMarket';
import {readMarket} from './market';
import {approvalOrigin,approvalHash} from './telegramApproval.mjs';
import {restoreWebsiteAccount,endWebsiteSession} from '../src/lib/customerTransport';
import {readWebsiteSession,maintainWebsiteSession,sessionKey} from '../src/lib/websiteSession.mjs';
import {resumeOriginalOrderCards} from '../src/lib/originalAutoOrderCard';
import './site.css';
import {privatePages as customerPages,adPath,currentPage as readPage,navigate,installNavigation,migrateLegacy,publicTitles,shopPath,contactReturn} from './routes.mjs';
import {pageMeta} from './seo.mjs';

const MarketBoard = lazy(()=>import('./MarketBoard'));
const Directory = lazy(()=>import('./Directory'));
const AccountGate = lazy(()=>import('./AccountGate'));
const TelegramApproval = lazy(()=>import('./TelegramApproval'));
const Customer = lazy(()=>import('./Customer'));
const ShopPages=lazy(()=>import('./MarketExtras').then(m=>({default:m.ShopPages})));
const Classifieds = lazy(()=>import('./Classifieds'));
function Website() {
  const [page,setPage]=useState(()=>readPage(window.location)),[data,setData]=useState(null),[busy,setBusy]=useState(false),[marketError,setMarketError]=useState('');
  const [refresh,setRefresh]=useState(0),[account,setAccount]=useState(restoreWebsiteAccount),[loginError,setLoginError]=useState('');
  const [asset,setAsset]=useState('USDT'),[resume,setResume]=useState(null);
  const atMarket=Object.hasOwn(marketNames,page);
  useEffect(()=>{const change=()=>{migrateLegacy(window);startTransition(()=>setPage(readPage(window.location)));setLoginError('')};
    return installNavigation(window,change);},[]);
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[page]);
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
    const retry=()=>{if(!document.hidden)void resumeOriginalOrderCards(async row=>(await import('../src/lib/api')).api.deliverOriginalOrderCard(row))};
    retry();window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry);
    return ()=>{window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)};
  },[account?.user.id]);
  function startTransaction(side,token='USDT'){setResume(null);setAsset(token);navigate(side)}
  useEffect(()=>{if((page==='register'||page==='login')&&account){const target=contactReturn(window.location.search);navigate(target,target==='ads'?'':'?contact=1')}},[page,account]);
  useEffect(()=>{
    const titles={ads:'بازار اعلانات افغانستان','my-ads':'اعلانات من','ad-new':'ثبت اعلان',login:'ورود',register:'ساخت حساب',directory:'فهرست خدمات',orders:'سفارش‌های من',about:'دربارهٔ پاکت',terms:'شرایط استفاده',buy:'خرید تتر',sell:'فروش تتر',kyc:'تأیید هویت',reviews:'نظر مشتریان',notifications:'تنظیم پیام‌ها',justmarkets:'JustMarkets','justmarkets-guide':'راهنمای JustMarkets','justmarkets-verification':'تأیید حساب JustMarkets','justmarkets-deposit':'واریز به JustMarkets'};
    const name=titles[page]||marketNames[page]||(page.startsWith('ad-edit/')?'ویرایش اعلان':'جزئیات اعلان');
    document.title=(publicTitles[page]||name)+' | پاکت';
    const meta=pageMeta(page);for(const [selector,value,attribute] of [['link[rel=canonical]',meta.url,'href'],['meta[property="og:url"]',meta.url,'content'],['meta[property="og:title"]',document.title,'content'],['meta[name=description]',meta.description,'content'],['meta[property="og:description"]',meta.description,'content'],['meta[property="og:image"]',meta.image,'content']])document.querySelector(selector)?.setAttribute(attribute,value);
  },[page]);
  const gate=(customerPages.has(page)||page.startsWith('ad-edit/'))&&!account;
  const classifieds=['ads','ad-new','my-ads'].includes(page)||adPath.test(page);
  return <div className="sw">
    <header className="sw-header"><div className="sw-wrap sw-header-row">
      <a className="sw-wordmark" href="/ads" aria-label="پاکت، صفحهٔ نخست"><BrandMark/><span>پاکت</span></a>
      <nav aria-label="منوی اصلی"><a href="/ads" aria-current={(page==='ads'||page.startsWith('category/'))?'page':undefined}>بازار اعلانات</a><a href="/market" aria-current={page==='market'?'page':undefined}>بازار ارز</a><a href="/metals" aria-current={page==='metals'?'page':undefined}>طلا و نقره</a><a href="/directory" aria-current={page==='directory'?'page':undefined}>فهرست خدمات</a><a href="/about" aria-current={page==='about'?'page':undefined}>دربارهٔ پاکت</a></nav>
      <div className="sw-header-account">{account?<><a href="/orders"><UserCircle/>{account.user.first_name || 'حساب من'}</a>
        <button aria-label="خروج از حساب" onClick={()=>{void endWebsiteSession();setAccount(null);setResume(null);navigate('ads')}}><SignOut/></button></>:
        <><a href="/login"><UserCircle/> ورود</a><a href="/register">ساخت حساب</a></>}</div>
    </div></header>
    <div className="pk-route"><RouteBoundary page={page}><Suspense fallback={<Skeleton/>}>
    {page==='not-found'?<main className="sw-wrap ad-page"><h1>صفحه پیدا نشد</h1><a href="/ads">بازگشت به بازار اعلانات</a></main>:atMarket ? <MarketBoard {...{page,data,busy,marketError,setRefresh,startTransaction}}/> : page==='directory' ? <Directory startTransaction={startTransaction}/> : page==='notifications' && account?.user.websiteOnly ? <main className="sw-wrap sw-gate"><p>وضعیت سفارش‌ها در حساب شما قابل پیگیری است.</p><a href="/orders">سفارش‌های من</a></main> : gate && checking ? <Skeleton label="در حال بازیابی حساب…"/> : gate ? <AccountGate key={page} page={page} onLogin={value=>{setAccount(value);if(page==='login'||page==='register'){const target=contactReturn(window.location.search);navigate(target,target==='ads'?'':'?contact=1')}}} notice={loginError}/> :
      (page==='my-shop'||page==='market-admin'||shopPath.test(page))?<ShopPages key={page} page={page} viewer={account?.user.id}/>:(page==='ads'||page==='my-ads'||page.startsWith('category/'))?<AdMarket key={page+'-'+(account?.user.id||'guest')} viewer={account?.user.id} mine={page==='my-ads'} category={page.startsWith('category/')?page.slice(9):''}/>:classifieds?<Classifieds key={page} page={page} viewer={account?.user.id}/>:<Customer {...{page,navigate,asset,setAsset,resume,setResume,startTransaction}}/>}
    </Suspense></RouteBoundary></div>
    <footer className="pk-footer"><div className="sw-wrap sw-footer"><div className="pk-footer-brand"><a href="/ads" lang="en" dir="ltr"><BrandMark/> Pakat</a><span lang="en" dir="ltr">Your Digital Showcase</span></div><div className="sw-footer-meta"><bdi>Pakat · SJDplus</bdi><a href="https://www.instagram.com/pakat.af/" aria-label="اینستاگرام پاکت" dir="ltr">@pakat.af</a><a href="/terms">شرایط استفاده</a><a href="/about">دربارهٔ پاکت</a><a href="https://t.me/SJDPLUS">پشتیبانی</a></div></div></footer>
  </div>;
}
const approval=window.location.origin===approvalOrigin && window.location.pathname==='/' && window.location.hash===approvalHash;
if(!approval)migrateLegacy(window);
createRoot(document.getElementById('root')).render(approval?<Suspense fallback={<Skeleton/>}><TelegramApproval/></Suspense>:<Website/>);
