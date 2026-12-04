import {useState} from 'react';
import {ArrowsLeftRight,CurrencyCircleDollar,MagnifyingGlass,Scales,ChatCircleDots,ClipboardText,Tag,Storefront,Plus,TrendUp,Briefcase,UserCircle} from './icons';
import {services,searchServices} from './serviceDirectory.mjs';

const icons={messages:ChatCircleDots,saved:Tag,help:ClipboardText,ads:MagnifyingGlass,market:CurrencyCircleDollar,metals:Scales,convert:ArrowsLeftRight,reviews:UserCircle,'ad-new':Plus,plans:Storefront,'my-shop':TrendUp,purchases:Briefcase};
const categories=['',...new Set(services.map(service=>service.category))];
export default function Directory(){
  const [query,setQuery]=useState(''),[category,setCategory]=useState('');
  const results=searchServices(query,category);
  return <main className="sw-wrap pk-editorial sw-directory">
    <header className="pk-dir-hero"><div><p className="pk-kicker">راهنمای بازار افغانستان</p><h1>فهرست خدمات پاکت</h1>
      <p>می‌خواهید جنسی بفروشید، نرخ امروز را ببینید یا برای دکان‌تان ویترین بسازید؟ خدمت مورد نیازتان را پیدا کنید و از همین‌جا آغاز کنید.</p></div>
      <a className="pk-dir-feature" href="/plans"><Storefront size={26}/><span>ویترین برای دکان‌تان</span><strong>یک لینک برای همهٔ اعلان‌ها</strong><span>پلن فروشنده · ماهانه ۲۵۰ افغانی</span></a>
    </header>
    <section className="pk-service-finder" aria-label="یافتن خدمت"><label className="sw-directory-search"><MagnifyingGlass size={22}/>
      <input type="search" aria-label="جست‌وجوی خدمات" placeholder="نام خدمت را بنویسید، مثلاً بوست یا نرخ ارز" value={query} onChange={e=>setQuery(e.target.value)}/>
    </label><nav aria-label="دسته‌بندی خدمات">{categories.map(value=><button key={value} type="button"
      aria-pressed={category===value} onClick={()=>setCategory(value)}>{value||'همهٔ خدمات'}</button>)}</nav></section>
    <div aria-live="polite" className="pk-service-count">{results.length?Number(results.length).toLocaleString('fa-AF')+' خدمت':''}</div>
    <div className="sw-directory-results">{results.map(item=>{const Icon=icons[item.page];
      return <article key={item.page}><div className="pk-service-meta"><Icon size={26}/><span>{item.access}</span></div>
        <h2>{item.title}</h2><p>{item.description}</p><a className="pk-editorial-link" href={item.href||'/'+item.page}>{item.action}</a></article>;
    })}</div>
    {!results.length&&<p role="status">خدمتی با این عبارت پیدا نشد. <button className="sw-text-button" onClick={()=>{setCategory('');setQuery('')}}>نمایش همهٔ خدمات</button></p>}
  </main>;
}
