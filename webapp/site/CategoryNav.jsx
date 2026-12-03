import {lazy,Suspense} from 'react';
import {categories} from './listings';
import {SquaresFour} from './icons';
import {listingDestination} from './listingSearch.mjs';
import {pageHref} from './routes.mjs';

const CategoryBranches=lazy(()=>import('./CategoryBranches'));
const roots=[['','همهٔ اعلانات',SquaresFour],...Object.entries(categories).map(([id,[label,Icon]])=>[id,label,Icon])];

export default function CategoryNav({page,filters,embedded=false,onSelect}){
  function destination(changes){
    const next=listingDestination(page,{...filters,...changes});
    if(!embedded)return next;
    const params=new URLSearchParams(next.query);
    params.set('tab','ads');
    return {page:'my-shop',query:'?'+params};
  }
  function href(changes){
    const target=destination(changes);
    return pageHref(target.page)+target.query;
  }
  function subLink(id,label){
    return <a href={href({sub:id})} aria-current={filters.sub===id?'page':undefined} onClick={onSelect}>{label}</a>;
  }
  return <div className="pk-category-list">
    <h2>دسته‌بندی‌ها</h2>
    <nav aria-label="دسته‌بندی اعلانات">{roots.map(([id,label,Icon])=>
      <div key={id}>
        <a href={href({category:id,sub:''})} aria-current={filters.category===id?'true':undefined} onClick={onSelect}>
          <Icon size={19}/><span>{label}</span>
        </a>
        {id&&filters.category===id&&<Suspense fallback={null}><CategoryBranches root={id} selected={filters.sub} link={subLink}/></Suspense>}
      </div>
    )}</nav>
  </div>;
}
