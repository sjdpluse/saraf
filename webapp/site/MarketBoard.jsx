import {ArrowsClockwise,ArrowsLeftRight,Clock,CurrencyCircleDollar,Scales,Coins,ChartLine} from './icons';
import {plainClick} from './routes.mjs';
import Markets from './Markets';
import Skeleton from './Skeleton';
import {marketNames,marketSection} from './marketsNav';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import './market.css';

const icons={market:CurrencyCircleDollar,metals:Scales,crypto:Coins,convert:ArrowsLeftRight,history:ChartLine};
const intro={market:'نرخ ارزها از سه منبع',metals:'نرخ طلا و نقره به افغانی و دالر',crypto:'نرخ رمزارزها به دالر و افغانی',convert:'محاسبه با نرخ مرجع جهانی',history:'مقایسه نرخ‌ها در بازه‌های زمانی'};
export default function MarketBoard({page,data,busy,marketError,setRefresh,startTransaction}){
 const title=page==='market'?'بازار ارز':marketNames[page];
 const Icon=icons[page];
 const transaction=(e,side)=>{if(plainClick(e)){e.preventDefault();startTransaction(side)}};
 return <main className="sw-wrap pk-finance-market" dir="rtl">
   <header className="pk-finance-header"><div><div className="pk-finance-kicker">{marketSection}</div><h1>{title}</h1><p className="pk-market-intro">{intro[page]}</p>
     <div className="pk-market-status" role="status">{busy?'در حال تازه‌سازی…':marketError?'اتصال به منبع نرخ برقرار نشد':data?.fetchedAt?<><Clock size={16}/><span>آخرین دریافت</span><bdi>{formatAfghanDate(data.fetchedAt)}</bdi><span>کابل</span></>:'نرخ‌ها در دسترس نیستند'}</div></div>
     <div className="pk-market-header-action"><span className="pk-market-emblem" aria-hidden="true"><Icon size={40}/></span><button className="pk-market-refresh" type="button" disabled={busy} onClick={()=>setRefresh(v=>v+1)}><ArrowsClockwise size={19}/> تازه‌سازی</button></div>
   </header>
   <nav className="pk-market-nav" aria-label="بازارها و ابزارها">{Object.entries(marketNames).map(([id,name])=>{const NavIcon=icons[id];return <a key={id} href={'/'+id} data-market={id} aria-current={page===id?'page':undefined}><span className="pk-market-nav-icon"><NavIcon size={22}/></span><span>{name}</span></a>})}</nav>
   <div className="pk-exchange-shortcuts"><span><span className="pk-exchange-icon"><ArrowsLeftRight size={24}/></span><span>معاملهٔ تتر و USDC</span></span><div><a className="pk-finance-button" href="/buy" onClick={e=>transaction(e,'buy')}>خرید</a><a className="pk-finance-outline" href="/sell" onClick={e=>transaction(e,'sell')}>فروش</a></div></div>
   <section className="pk-market-content" aria-busy={busy}>
     {marketError&&data&&<p className="sw-alert" role="status">آخرین نرخ دریافت‌شده نمایش داده می‌شود.</p>}
     {!data&&busy?<Skeleton label="در حال دریافت نرخ‌ها…"/>:!data&&marketError&&page!=='history'?<div className="pk-finance-empty"><p>دریافت نرخ‌ها ممکن نشد.</p><button className="pk-finance-outline" onClick={()=>setRefresh(v=>v+1)}>تلاش دوباره</button></div>:<Markets key={page} page={page} data={data}/>}
   </section>
 </main>;
}
