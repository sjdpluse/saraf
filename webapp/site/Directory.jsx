import './directory.css';
import {useState} from 'react';
import {ArrowsLeftRight,CurrencyCircleDollar,MagnifyingGlass,Scales,ChatCircleDots} from './icons';
import {services,searchServices} from './serviceDirectory.mjs';

const icons={messages:ChatCircleDots,saved:MagnifyingGlass,help:ChatCircleDots,ads:MagnifyingGlass,market:CurrencyCircleDollar,metals:Scales,convert:ArrowsLeftRight,reviews:ChatCircleDots};
const categories=['',...new Set(services.map(service=>service.category))];
export default function Directory(){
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
        return <a href={'/'+page} key={page}>
          <Icon aria-hidden="true" size={24}/><span><small>{group}</small><strong>{title}</strong></span>
        </a>;
      })}{!results.length&&<p role="status">خدمتی با این عبارت پیدا نشد. <button className="sw-text-button" onClick={()=>{setCategory('');setQuery('')}}>نمایش همهٔ خدمات</button></p>}</div>
    </div>
  </main>;
}
