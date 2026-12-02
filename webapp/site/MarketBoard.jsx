import MarketNav from './MarketNav';
import Markets from './Markets';
import Skeleton from './Skeleton';
import {marketNames} from './marketsNav';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import './market.css';
export default function MarketBoard({page,data,busy,marketError,setRefresh,startTransaction}){
 return <main className="sw-wrap pk-finance-market" dir="rtl">
   <header className="pk-finance-header"><h1>{page==='market'?'بازار ارز':marketNames[page]}</h1></header>
   <MarketNav page={page} startTransaction={startTransaction}/>
   <section className="pk-market-content" aria-busy={busy}>
     {marketError&&data&&<p className="sw-alert" role="status">آخرین نرخ دریافت‌شده نمایش داده می‌شود.</p>}
     {!data&&busy?<Skeleton label="در حال دریافت نرخ‌ها…"/>:!data&&marketError&&page!=='history'?<div className="pk-finance-empty"><p>دریافت نرخ‌ها ممکن نشد.</p><button className="pk-finance-outline" onClick={()=>setRefresh(v=>v+1)}>تلاش دوباره</button></div>:<Markets key={page} page={page} data={data}/>}
   </section>
   <div className="pk-market-status" role="status">{busy?'در حال دریافت نرخ‌ها…':data?.fetchedAt?<><span>آخرین دریافت:</span><bdi>{formatAfghanDate(data.fetchedAt)}</bdi><span>· کابل</span></>:marketError?'دریافت نرخ‌ها ممکن نشد.':'نرخ‌ها در دسترس نیستند.'}</div>
 </main>;
}
