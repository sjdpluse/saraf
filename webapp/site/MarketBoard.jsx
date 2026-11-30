import {ArrowsClockwise,ArrowsLeftRight,Clock} from './icons';
import {plainClick} from './routes.mjs';
import MarketMotion from './MarketMotion';
import Markets from './Markets';
import Skeleton from './Skeleton';
import {marketNames} from './marketsNav';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
import smallMap from './assets/afghanistan-240.webp';
import mediumMap from './assets/afghanistan-480.webp';
import largeMap from './assets/afghanistan-800.webp';
import './market.css';

export default function MarketBoard({page,data,busy,marketError,setRefresh,startTransaction}) {
  return <main className="sw-wrap"><MarketMotion key={page}/>
      {page==='market'&&<section className="sw-hero"><div>
        <h1>بازار ارز <span>افغانستان</span></h1>
        <p>نرخ سرای شهزاده، صرافی‌های محلی و بازار جهانی را در یک‌جا ببینید.</p>
        <div className="sw-hero-actions"><ArrowsLeftRight aria-hidden="true"/><a className="sw-hero-link" href="/buy" onClick={e=>{if(plainClick(e)){e.preventDefault();startTransaction('buy')}}}>خرید تتر</a><a className="sw-hero-link" href="/sell" onClick={e=>{if(plainClick(e)){e.preventDefault();startTransaction('sell')}}}>فروش تتر</a></div>
      </div><img src={mediumMap} srcSet={smallMap+' 240w, '+mediumMap+' 480w, '+largeMap+' 800w'} sizes="(max-width:700px) 26vw, 340px" width="480" height="379" decoding="async" alt="نقشهٔ افغانستان"/></section>}
      <section className="sw-board">
        <div className="sw-board-title"><div><div className="sw-kicker">بازار کابل</div><h2>{marketNames[page]}</h2></div>
        <button className="sw-refresh" disabled={busy} onClick={()=>setRefresh(v=>v+1)}><ArrowsClockwise size={18}/> تازه‌سازی</button></div>
        <nav className="sw-tabs" aria-label="بازارها و ابزارها">{Object.entries(marketNames).map(([id,name])=><a key={id} href={'/'+id} aria-current={page===id?'page':undefined}>{name}</a>)}</nav>
        <div key={page} className="sw-market-content" aria-busy={busy}>
          {marketError&&<p role="status" className="sw-alert">{marketError}{data?' آخرین نرخ دریافت‌شده نمایش داده می‌شود.':''}</p>}
          {!data&&!marketError&&page==='metals'?<Skeleton label="در حال دریافت نرخ‌ها…"/>:<Markets page={page} data={data}/>}
        </div>
        {data?.fetchedAt&&<div className="sw-time"><Clock/>آخرین دریافت به وقت کابل <bdi>{formatAfghanDate(data.fetchedAt)}</bdi></div>}
      </section>
    </main>;
}
