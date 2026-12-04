
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {request} from './listings';
import {UserCircle,SignOut,Storefront,ChartLine,SquaresFour,ClipboardText,ChatCircleDots,Plus,Tag} from './icons';
import BrandMark from './BrandMark';
import HeaderSearch from './HeaderSearch';
import CategoryNav from './CategoryNav';
import {listingScope,readListingFilters} from './listingSearch.mjs';
import {isFinanceSection,marketSection} from './marketsNav';
function PanelIcon(){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/></svg>}
function CloseIcon(){return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>}

function MenuDrawer({children,onClose}){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const dialog=ref.current,previous=document.body.style.overflow;
    dialog.showModal();document.body.style.overflow='hidden';
    return ()=>{dialog.close();document.body.style.overflow=previous};
  },[]);
  return <dialog ref={ref} id="pk-menu-drawer" className="pk-menu-drawer" aria-label="منوی پاکت" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{
    if(e.target!==e.currentTarget)return;
    const bounds=e.currentTarget.getBoundingClientRect();
    if(e.clientX<bounds.left||e.clientX>bounds.right)onClose();
  }}>
    <div className="pk-panel-head"><b>پاکت</b><button type="button" className="pk-head-icon" aria-label="بستن منو" onClick={onClose} autoFocus><CloseIcon/></button></div>
    {children}
  </dialog>;
}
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
 const scoped=listingScope(page),scope=scoped?page:'ads';
 const filters=readListingFilters(scoped?search:'',scope);
 const [wide,setWide]=useState(()=>matchMedia('(min-width:1000px)').matches);
 const [docked,setDocked]=useState(()=>{try{return localStorage.getItem('pakat.categories')!=='closed'}catch{return true}});
 const [drawer,setDrawer]=useState(false);
 const dockable=wide&&scoped,showPanel=dockable&&docked;
 useEffect(()=>{
   const mq=matchMedia('(min-width:1000px)');
   const change=()=>{setWide(mq.matches);setDrawer(false)};
   mq.addEventListener('change',change);return ()=>mq.removeEventListener('change',change);
 },[]);
 useEffect(()=>{setDrawer(false)},[page,search]);
 function togglePanel(){
   if(!dockable){setDrawer(v=>!v);return}
   setDocked(!docked);
   try{localStorage.setItem('pakat.categories',docked?'closed':'open')}catch{}
 }
 const ads=page==='ads'||page.startsWith('category/')||page.startsWith('ad/')||/^(store|shops|seller)\//.test(page);
 const links=[
   ['/ads','بازار اعلانات',Storefront,ads],['/messages','پیام‌ها',ChatCircleDots,page==='messages'],
   ['/saved','ذخیره‌های من',Tag,page==='saved'],['/my-ads','اعلانات من',ClipboardText,page==='my-ads'||page.startsWith('ad-edit/')],
   ['/market',marketSection,ChartLine,isFinanceSection(page)],['/directory','خدمات',SquaresFour,page==='directory']
 ];
 const accountLink=[account?'/my-shop':'/login',account?'پروفایل و فروشگاه من':'ورود به حساب',UserCircle,['login','my-shop'].includes(page)];
 function navLink([href,label,Icon,active]){
   const chat=href==='/messages'&&count>0;
   return <a key={href} href={href} title={label} aria-label={chat?label+'، '+count+' گفت‌وگوی خوانده‌نشده':label} aria-current={active?'page':undefined} onClick={()=>setDrawer(false)}>
     <Icon size={23}/><span>{label}</span>{chat&&<b className="pk-rail-unread">{count>99?'99+':count}</b>}
   </a>;
 }
 const toggleProps={'aria-expanded':showPanel||drawer,'aria-controls':showPanel?'pk-side-panel':drawer?'pk-menu-drawer':undefined,onClick:togglePanel};
 return <>
   {scoped&&<a className="pk-skip" href="#market-results">رفتن به فهرست اعلانات</a>}
   <aside className="pk-rail" aria-label="دسترسی‌های پاکت">
     <a className="pk-rail-brand" href="/ads" aria-label="پاکت، صفحهٔ نخست"><BrandMark/></a>
     <button className="pk-panel-toggle" type="button" aria-label="دسته‌بندی‌ها" title="دسته‌بندی‌ها" {...toggleProps}><PanelIcon/></button>
     <nav aria-label="منوی اصلی">{links.map(navLink)}</nav>
     <div className="pk-rail-account">{navLink(accountLink)}{account&&<button type="button" title="خروج از حساب" aria-label="خروج از حساب" onClick={onLogout}><SignOut size={21}/></button>}</div>
   </aside>
   {showPanel&&<aside id="pk-side-panel" className="pk-side-panel" aria-label="دسته‌بندی‌های بازار">
     <div className="pk-panel-head"><a href="/ads">پاکت</a><button type="button" className="pk-head-icon" title="بستن دسته‌بندی‌ها" aria-label="بستن دسته‌بندی‌ها" {...toggleProps}><PanelIcon/></button></div>
     <CategoryNav page={scope} filters={filters}/>
   </aside>}
   <header className="pk-topbar">
     <button className="pk-mobile-menu pk-head-icon" type="button" aria-label="منو و دسته‌بندی‌ها" {...toggleProps}><BrandMark/><PanelIcon/></button>
     <HeaderSearch page={scope} search={scoped?search:''} key={scope}/>
     <a className="pk-post-link" href="/ad-new" aria-current={page==='ad-new'?'page':undefined}><Plus size={18}/><span>ثبت اعلان</span></a>
   </header>
   {drawer&&<MenuDrawer onClose={()=>setDrawer(false)}>
     <nav className="pk-drawer-links" aria-label="دسترسی سریع">{[...links,accountLink].map(navLink)}</nav>
     <CategoryNav page={scope} filters={filters} onSelect={()=>setDrawer(false)}/>
     {account?<button className="pk-drawer-exit" onClick={()=>{setDrawer(false);onLogout()}}><SignOut size={18}/>خروج از حساب</button>:
       <a className="pk-drawer-exit" href="/register" onClick={()=>setDrawer(false)}>ساخت حساب</a>}
   </MenuDrawer>}
 </>;
}
