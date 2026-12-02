
import {UserCircle,SignOut,Storefront,ChartLine,SquaresFour} from './icons';
import BrandMark from './BrandMark';
import HeaderSearch from './HeaderSearch';
import {listingScope} from './listingSearch.mjs';
import {isFinanceSection,marketSection} from './marketsNav';
export default function Header({page,account,onLogout,search=''}){
 const ads=page==='ads'||page.startsWith('category/')||page.startsWith('ad/')||page.startsWith('ad-edit/')||['ad-new','my-ads','my-shop'].includes(page)||page.startsWith('shops/');
 const link=(href,label,Icon,active)=><a href={href} aria-current={active?'page':undefined}><Icon size={19}/>{label}</a>;
 return <header className="sw-header"><div className="sw-wrap sw-header-row">
 <a className="sw-wordmark" href="/ads" aria-label="پاکت، صفحهٔ نخست"><BrandMark/><span>پاکت</span></a>
 <nav aria-label="منوی اصلی">{link('/ads','بازار اعلانات',Storefront,ads)}{link('/market',marketSection,ChartLine,isFinanceSection(page))}{link('/directory','خدمات',SquaresFour,page==='directory')}</nav>
 {listingScope(page)&&<HeaderSearch page={page} search={search}/>}
 <div className="sw-header-account">{account?<><a href="/my-ads" aria-label="حساب من و اعلانات من"><UserCircle/>{account.user.first_name||'حساب من'}</a><button aria-label="خروج از حساب" onClick={onLogout}><SignOut/></button></>:<><a href="/login"><UserCircle/> ورود</a><a href="/register">ساخت حساب</a></>}</div>
 </div></header>;
}
