import './directory.css';
import {plainClick} from './routes.mjs';
import {useState} from 'react';
import {ArrowsLeftRight,ChartLine,ClipboardText,Coins,CurrencyCircleDollar,MagnifyingGlass,Scales,TrendUp,TrendDown,ChatCircleDots,Wallet} from './icons';
import {services,searchServices} from './serviceDirectory.mjs';

const icons={ads:MagnifyingGlass,market:CurrencyCircleDollar,metals:Scales,crypto:Coins,buy:TrendUp,sell:TrendDown,
  convert:ArrowsLeftRight,history:ChartLine,orders:ClipboardText,reviews:ChatCircleDots,justmarkets:Wallet};
const categories=['',...new Set(services.map(service=>service.category))];
export default function Directory({startTransaction}){
  const [query,setQuery]=useState(''),[category,setCategory]=useState('');
  const results=searchServices(query,category);
  return <main className="sw-wrap sw-directory">
    <h1>فهرست خدمات پاکت</h1>
    <label className="sw-directory-search"><MagnifyingGlass aria-hidden="true"/>
      <input type="search" aria-label="جست‌وجوی خدمات" placeholder="جست‌وجوی خدمت، ارز یا بازار" value={query} onChange={e=>setQuery(e.target.value)}/>
    </label>
    <div className="sw-directory-layout">
      <nav aria-label="دسته‌بندی خدمات">{categories.map(value=><button key={value} type="button"
        aria-pressed={category===value} onClick={()=>setCategory(value)}>{value||'همهٔ خدمات'}</button>)}</nav>
      <div className="sw-directory-results">{results.map(({page,title,category:group})=>{
        const Icon=icons[page];
        return <a href={'/'+page} key={page} onClick={e=>{if(plainClick(e)&&(page==='buy'||page==='sell')){e.preventDefault();startTransaction(page)}}}>
          <Icon aria-hidden="true" size={24}/><span><small>{group}</small><strong>{title}</strong></span>
        </a>;
      })}{!results.length&&<p role="status">خدمتی با این عبارت پیدا نشد. <button className="sw-text-button" onClick={()=>{setCategory('');setQuery('')}}>نمایش همهٔ خدمات</button></p>}</div>
    </div>
  </main>;
}
