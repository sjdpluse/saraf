import React,{lazy,Suspense,startTransition,useEffect,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Header from './Header';
import {marketNames} from './marketsNav';
import BrandMark from './BrandMark';
import Skeleton from './Skeleton';
import RouteBoundary from './RouteBoundary';
import AdMarket from './AdMarket';
import {readMarket} from './market';
import {approvalOrigin,approvalHash} from './telegramApproval.mjs';
import {restoreWebsiteAccount,endWebsiteSession} from '../src/lib/customerTransport';
import {readWebsiteSession,maintainWebsiteSession,sessionKey} from '../src/lib/websiteSession.mjs';
import './site.css';
import './workspace.css';
import './directory.css';
import {privatePages as customerPages,adPath,currentPage as readPage,navigate,installNavigation,migrateLegacy,publicTitles,shopPath,sellerPath,contactReturn} from './routes.mjs';
import {pageMeta,syncMarketingHead} from './seo.mjs';
import {marketingMeta} from './commerceContent.mjs';

const MarketBoard = lazy(()=>import('./MarketBoard'));
const Directory = lazy(()=>import('./Directory'));
const About=lazy(()=>import('./CommercePages').then(m=>({default:m.About})));
const Plans=lazy(()=>import('./CommercePages').then(m=>({default:m.Plans})));
const AccountGate = lazy(()=>import('./AccountGate'));
const TelegramApproval = lazy(()=>import('./TelegramApproval'));
const Customer = lazy(()=>import('./Customer'));
const Purchases=lazy(()=>import('./StoreRequests'));
const ShopPages=lazy(()=>import('./MarketExtras').then(m=>({default:m.ShopPages})));
const Messages=lazy(()=>import('./Messages'));
const Help=lazy(()=>import('./Help'));
const Saved=lazy(()=>import('./Saved'));
const Classifieds = lazy(()=>import('./Classifieds'));
function Website() {
  const [page,setPage]=useState(()=>readPage(window.location)),[search,setSearch]=useState(()=>window.location.search),[data,setData]=useState(null),[busy,setBusy]=useState(false),[marketError,setMarketError]=useState('');
  const [refresh,setRefresh]=useState(0),[account,setAccount]=useState(restoreWebsiteAccount),[loginError,setLoginError]=useState('');
  const atMarket=Object.hasOwn(marketNames,page);
  useEffect(()=>{const change=()=>{migrateLegacy(window);startTransition(()=>{setPage(readPage(window.location));setSearch(window.location.search)});setLoginError('')};
    return installNavigation(window,change);},[]);
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[page,search]);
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
  useEffect(()=>{if((page==='register'||page==='login')&&account){const target=contactReturn(window.location.search);navigate(target,target==='ads'?'':'?contact=1')}},[page,account]);
  useEffect(()=>{
    const titles={purchases:'درخواست‌های خرید من',messages:'پیام‌های من',saved:'ذخیره‌های من','market-admin':'مدیریت بازار','my-shop':'مدیریت فروشنده',ads:'بازار اعلانات افغانستان','my-ads':'اعلانات من','ad-new':'ثبت اعلان',login:'ورود',register:'ساخت حساب',directory:'فهرست خدمات',about:'دربارهٔ پاکت',terms:'شرایط استفاده',reviews:'نظر مشتریان',notifications:'تنظیم پیام‌ها'};
    const name=titles[page]||marketNames[page]||(sellerPath.test(page)||shopPath.test(page)?'اعلانات فروشنده':page.startsWith('ad-edit/')?'ویرایش اعلان':'جزئیات اعلان');
    document.title=marketingMeta[page]?.title||(publicTitles[page]||name)+' | پاکت';
    syncMarketingHead(document,page);
    const meta=pageMeta(page);for(const [selector,value,attribute] of [['link[rel=canonical]',meta.url,'href'],['meta[property="og:url"]',meta.url,'content'],['meta[property="og:title"]',document.title,'content'],['meta[name=description]',meta.description,'content'],['meta[property="og:description"]',meta.description,'content'],['meta[property="og:image"]',meta.image,'content']])document.querySelector(selector)?.setAttribute(attribute,value);
  },[page]);
  const gate=(customerPages.has(page)||page.startsWith('ad-edit/'))&&!account;
  const classifieds=['ads','ad-new','my-ads'].includes(page)||adPath.test(page);
  return <div className="sw">
    <Header page={page} search={search} account={account} onLogout={()=>{void endWebsiteSession();setAccount(null);navigate('ads')}}/>
    <div className="pk-route"><RouteBoundary page={page}><Suspense fallback={<Skeleton/>}>
    {page==='not-found'?<main className="sw-wrap ad-page"><h1>صفحه پیدا نشد</h1><a href="/ads">بازگشت به بازار اعلانات</a></main>:atMarket ? <MarketBoard {...{page,data,busy,marketError,setRefresh}}/> : page==='directory' ? <Directory/> : page==='about'?<About/>:page==='plans'?<Plans/> : page==='notifications' && account?.user.websiteOnly ? <main className="sw-wrap sw-gate"><p>تنظیم پیام‌های ربات برای حساب‌های تلگرام در دسترس است.</p><a href="/my-ads">اعلانات من</a></main> : gate && checking ? <Skeleton label="در حال بازیابی حساب…"/> : gate ? <AccountGate key={page} page={page} onLogin={value=>{setAccount(value);if(page==='login'||page==='register'){const target=contactReturn(window.location.search);navigate(target,target==='ads'?'':'?contact=1')}}} notice={loginError}/> :
      page==='purchases'?<Purchases key={account.user.id+search} search={search}/>:page==='help'?<Help/>:page==='messages'?<Messages key={account.user.id} search={search}/>:page==='saved'?<Saved key={account.user.id}/>: (page==='my-shop'||page==='market-admin'||shopPath.test(page)||sellerPath.test(page))?<ShopPages key={page+'-'+(account?.user.id||'guest')} search={search} page={page} viewer={account?.user.id}/>:(page==='ads'||page==='my-ads'||page.startsWith('category/'))?<AdMarket key={page+'-'+search+'-'+(account?.user.id||'guest')} search={search} viewer={account?.user.id} mine={page==='my-ads'} category={page.startsWith('category/')?page.slice(9):''}/>:classifieds?<Classifieds key={page} page={page} viewer={account?.user.id}/>:<Customer {...{page,navigate}}/>}
    </Suspense></RouteBoundary></div>
    <footer className="pk-footer"><div className="sw-wrap sw-footer"><div className="pk-footer-brand"><a href="/ads" lang="en" dir="ltr"><BrandMark/> Pakat</a><span lang="en" dir="ltr">Your Digital Showcase</span></div><div className="sw-footer-meta"><bdi>Pakat · SJDplus</bdi><a href="https://www.instagram.com/pakat.af/" aria-label="اینستاگرام پاکت" dir="ltr">@pakat.af</a><a href="/directory">فهرست خدمات</a><a href="/plans">پلن فروشنده</a><a href="/terms">شرایط استفاده</a><a href="/about">دربارهٔ پاکت</a><a href="/help">راهنما و پشتیبانی</a></div></div></footer>
  </div>;
}
const approval=window.location.origin===approvalOrigin && window.location.pathname==='/' && window.location.hash===approvalHash;
if(!approval)migrateLegacy(window);
createRoot(document.getElementById('root')).render(approval?<Suspense fallback={<Skeleton/>}><TelegramApproval/></Suspense>:<Website/>);
