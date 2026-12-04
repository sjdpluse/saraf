import {lazy,Suspense,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {MagnifyingGlass} from './icons';
import {latinDigits} from '../src/lib/digits.mjs';
import ProvinceSelect from './ProvinceSelect';
import {activeFilterCount,emptyFilters,filterError,listingDestination,readListingFilters} from './listingSearch.mjs';
import {navigate} from './routes.mjs';
import './header-search.css';

import {conditions} from '../../supabase/functions/saraf-website/categoryRoots.mjs';
const BranchSelect=lazy(()=>import('./BranchSelect'));
function CloseIcon(){return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" strokeLinecap="round"/></svg>}
function FilterIcon(){return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="var(--pk-surface)"/><circle cx="16" cy="12" r="2" fill="var(--pk-surface)"/><circle cx="10" cy="18" r="2" fill="var(--pk-surface)"/></svg>}
function Filters({initial,anchor,onClose,onApply}){
 const [draft,setDraft]=useState(initial),[error,setError]=useState('');
 const ref=useRef(null);
 const field=(key,value)=>{setDraft(old=>({...old,[key]:value}));setError('')};
 useLayoutEffect(()=>{
  const dialog=ref.current,trigger=anchor.current,overflow=document.body.style.overflow;
  const position=()=>{
   if(!trigger)return;
   const r=trigger.getBoundingClientRect(),w=Math.min(380,window.innerWidth-24);
   dialog.style.setProperty('--pk-filter-left',Math.max(12,Math.min(r.right-w,window.innerWidth-w-12))+'px');
   dialog.style.setProperty('--pk-filter-top',Math.max(12,r.bottom+8)+'px');
  };
  position();dialog.showModal();document.body.style.overflow='hidden';
  window.addEventListener('resize',position);window.addEventListener('scroll',position,true);
  return()=>{window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);if(dialog.open)dialog.close();document.body.style.overflow=overflow;if(trigger?.isConnected)trigger.focus({preventScroll:true})};
 },[]);
 function submit(e){e.preventDefault();const message=filterError(draft);if(message){setError(message);return}onApply(draft)}
 return <dialog ref={ref} className="pk-filter-dialog" dir="rtl" aria-labelledby="pk-filter-title" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target!==e.currentTarget)return;const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}}>
  <form className="pk-filter-form" onSubmit={submit} noValidate>
   <div className="pk-filter-head"><h2 id="pk-filter-title">فیلتر اعلانات</h2><button type="button" className="pk-head-icon" aria-label="بستن فیلترها" onClick={onClose} autoFocus><CloseIcon/></button></div>
   <label className="sw-field">ولایت<ProvinceSelect all name="city" value={draft.city} onChange={e=>field('city',e.target.value)}/></label>
   <label className="sw-field">محله یا ناحیه<input name="area" maxLength={60} placeholder="نام محله را بنویسید" value={draft.area} onChange={e=>field('area',e.target.value)}/></label>
   {draft.category&&<Suspense fallback={null}><BranchSelect all root={draft.category} value={draft.sub} onChange={v=>field('sub',v)}/></Suspense>}
   <label className="sw-field">زمان نشر<select name="age" value={draft.age} onChange={e=>field('age',e.target.value)}><option value="">همهٔ زمان‌ها</option><option value="1">24 ساعت گذشته</option><option value="7">7 روز گذشته</option><option value="30">30 روز گذشته</option></select></label>
   <label className="sw-field">وضعیت کالا<select value={draft.condition} onChange={e=>field('condition',e.target.value)}><option value="">همه</option>{Object.entries(conditions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label><input type="checkbox" checked={draft.photos==='1'} onChange={e=>field('photos',e.target.checked?'1':'')}/> فقط اعلان‌های عکس‌دار</label>
   <label className="sw-field">واحد پول<select name="currency" value={draft.currency} onChange={e=>field('currency',e.target.value)}><option value="">همه</option><option value="AFN">افغانی</option><option value="USD">دالر</option></select></label>
   <div className="pk-filter-price"><label className="sw-field">کمترین قیمت<input name="min" inputMode="numeric" maxLength={12} value={draft.min} onChange={e=>field('min',latinDigits(e.target.value))}/></label><label className="sw-field">بیشترین قیمت<input name="max" inputMode="numeric" maxLength={12} value={draft.max} onChange={e=>field('max',latinDigits(e.target.value))}/></label></div>
   <label className="sw-field">نوع قیمت<select name="priceType" value={draft.priceType} onChange={e=>field('priceType',e.target.value)}><option value="">همه</option><option value="fixed">ثابت</option><option value="negotiable">جورآمد</option></select></label>
   <label className="sw-field">ترتیب<select name="sort" value={draft.sort} onChange={e=>field('sort',e.target.value)}><option value="latest">تازه‌ترین</option><option value="price-low">ارزان‌ترین</option><option value="price-high">گران‌ترین</option></select></label>
   {error&&<p role="alert" className="pk-filter-error">{error}</p>}
   <div className="pk-filter-footer"><button type="button" className="sw-text-button" onClick={()=>onApply({...emptyFilters,q:initial.q,category:initial.category})}>پاک کردن فیلترها</button><button className="sw-primary">نمایش نتایج</button></div>
  </form>
 </dialog>;
}
export default function HeaderSearch({page,search=''}){
 const applied=readListingFilters(search,page);
 const [query,setQuery]=useState(applied.q),[filterOpen,setFilterOpen]=useState(false);
 const input=useRef(null),trigger=useRef(null);
 const count=activeFilterCount(applied);
 useEffect(()=>{setQuery(applied.q);setFilterOpen(false)},[page,search]);
 useEffect(()=>{
   const shortcut=e=>{
     if(e.key!=='/'||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]')||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
     e.preventDefault();input.current?.focus();
   };
   window.addEventListener('keydown',shortcut);return ()=>window.removeEventListener('keydown',shortcut);
 },[]);
 function apply(values){const next=listingDestination(page,values);setFilterOpen(false);navigate(next.page,next.query)}
 const placeholder=page==='my-ads'?'جست‌وجو در اعلانات من':/^(store|shops|seller)\//.test(page)?'جست‌وجو در اعلانات فروشنده':'جست‌وجو در بازار پاکت';
 return <div className="pk-header-tools">
   <form role="search" className="pk-header-search" onSubmit={e=>{e.preventDefault();apply({...applied,q:query})}}>
     <button type="submit" className="pk-head-icon pk-search-trigger" aria-label="جست‌وجوی اعلانات"><MagnifyingGlass size={21}/></button>
     <input ref={input} type="search" aria-label={placeholder} placeholder={placeholder} maxLength={100} value={query} onChange={e=>setQuery(latinDigits(e.target.value))}/>
     {query&&<button type="button" className="pk-head-icon" aria-label="پاک کردن جست‌وجو" onClick={()=>{setQuery('');apply({...applied,q:''});input.current?.focus()}}><CloseIcon/></button>}
   </form>
   <button ref={trigger} type="button" className="pk-head-icon pk-filter-trigger" aria-label="فیلتر اعلانات" aria-haspopup="dialog" aria-expanded={filterOpen} onClick={()=>setFilterOpen(true)}><FilterIcon/>{count>0&&<span className="pk-filter-count" aria-label={count+' فیلتر فعال'}>{count}</span>}</button>
   {filterOpen&&<Filters initial={{...applied,q:query}} anchor={trigger} onClose={()=>setFilterOpen(false)} onApply={apply}/>}
 </div>;
}
