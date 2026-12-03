
import {useEffect,useState} from 'react';
import {request} from './listings';
import {UserCircle,SignOut,Storefront,ChartLine,SquaresFour} from './icons';
import BrandMark from './BrandMark';
import HeaderSearch from './HeaderSearch';
import {listingScope} from './listingSearch.mjs';
import {isFinanceSection,marketSection} from './marketsNav';
export default function Header({page,account,onLogout,search=''}){
 const [unread,setUnread]=useState(null);
 useEffect(()=>{
  if(!account){setUnread(null);return}
  const c=new AbortController();let timer,busy=false;
  async function load(){
    clearTimeout(timer);if(c.signal.aborted||busy||document.hidden)return;busy=true;
    try{const count=await request({},{action:'chat-unread'},c.signal);if(!c.signal.aborted)setUnread({user:account.user.id,count})}catch{}
    finally{busy=false;if(!c.signal.aborted&&!document.hidden)timer=setTimeout(load,60000)}
  }
  void load();document.addEventListener('visibilitychange',load);window.addEventListener('pakat:chat-read',load);
  return()=>{c.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',load);window.removeEventListener('pakat:chat-read',load)};
 },[account?.user.id]);
 const count=account&&unread?.user===account.user.id?unread.count:0;
 const ads=page==='ads'||page.startsWith('category/')||page.startsWith('ad/')||page.startsWith('ad-edit/')||['ad-new','my-ads','my-shop'].includes(page)||page.startsWith('store/')||page.startsWith('shops/');
 const link=(href,label,Icon,active)=><a href={href} aria-current={active?'page':undefined}><Icon size={19}/>{label}</a>;
 return <header className="sw-header">{listingScope(page)&&<a className="pk-skip" href="#market-results">رفتن به فهرست اعلانات</a>}<div className="sw-wrap sw-header-row">
 <a className="sw-wordmark" href="/ads" aria-label="پاکت، صفحهٔ نخست"><BrandMark/><span>پاکت</span></a>
 <nav aria-label="منوی اصلی">{link('/ads','بازار اعلانات',Storefront,ads)}{link('/market',marketSection,ChartLine,isFinanceSection(page))}{link('/directory','خدمات',SquaresFour,page==='directory')}</nav>
 {listingScope(page)&&<HeaderSearch page={page} search={search}/>}
 <div className="sw-header-account"><a className="pk-chat-nav" href="/messages" aria-label={count?'پیام‌های من، '+count+' گفت‌وگوی خوانده‌نشده':'پیام‌های من'} aria-current={page==='messages'?'page':undefined}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.4 0-2.7-.3-3.8-.9L3 21l1.5-4.6a8.5 8.5 0 1 1 16-4.9Z"/><path d="M8 11h8"/></svg><span>پیام‌ها</span>{count>0&&<b className="pk-unread">{count>99?'99+':count}</b>}</a>{account?<><a href="/my-shop" aria-label="حساب من و مدیریت فروشگاه"><UserCircle/>{account.user.first_name||'حساب من'}</a><button aria-label="خروج از حساب" onClick={onLogout}><SignOut/></button></>:<><a href="/login"><UserCircle/> ورود</a><a href="/register">ساخت حساب</a></>}</div>
 </div></header>;
}
