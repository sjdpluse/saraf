import {canonicalProvince} from '../../supabase/functions/saraf-website/provinces.mjs';
import {latinDigits} from '../src/lib/digits.mjs';
import {parseMarketFilters} from '../../supabase/functions/saraf-website/marketFilters.mjs';
import {roots,conditions} from '../../supabase/functions/saraf-website/categoryRoots.mjs';
export const emptyFilters=Object.freeze({q:'',city:'',category:'',currency:'',min:'',max:'',priceType:'',sub:'',area:'',photos:'',age:'',condition:'',sort:'latest'});
const categories=Object.keys(roots);
export function listingScope(page){return page==='ads'||page==='my-ads'||page.startsWith('category/')||(page.startsWith('store/')||page.startsWith('shops/')||page.startsWith('seller/'))}
export function readListingFilters(search,page='ads'){
 const p=new URLSearchParams(search);
 const category=page.startsWith('category/')?page.slice(9):page==='ads'?'':p.get('category')||'';
 const f={...emptyFilters,q:latinDigits(p.get('q')||'').trim().slice(0,100),city:canonicalProvince(p.get('city')),category:categories.includes(category)?category:''};
 for(const key of ['currency','min','max','priceType','sort'])f[key]=p.get(key)||emptyFilters[key];
 f.sub=f.category&&/^[a-z0-9-]{1,90}$/.test(p.get('sub')||'')?p.get('sub'):'';
 f.area=(p.get('area')||'').trim().slice(0,60);f.photos=p.get('photos')==='1'?'1':'';
 f.age=['1','7','30'].includes(p.get('age'))?p.get('age'):'';
 f.condition=Object.hasOwn(conditions,p.get('condition')||'')?p.get('condition'):'';
 // Invalid externally supplied URLs must not make an invalid API request.
 if(!parseMarketFilters(new URLSearchParams(f))){
  for(const key of ['currency','min','max','priceType','sort'])f[key]=emptyFilters[key];
 }
 return f;
}
export function filterError(f){
 if([f.min,f.max].some(v=>v&&!/^[0-9]{1,12}$/.test(v)))return 'قیمت را به عدد صحیح وارد کنید.';
 if((f.min||f.max||f.sort!=='latest')&&!f.currency)return 'برای مقایسه قیمت، واحد پول را انتخاب کنید.';
 if(f.min&&f.max&&Number(f.min)>Number(f.max))return 'کمترین قیمت نباید از بیشترین قیمت بزرگ‌تر باشد.';
 if(!parseMarketFilters(new URLSearchParams(f)))return 'معلومات فیلتر را بررسی کنید.';
 return '';
}
export function listingDestination(page,filters){
 const local=page==='my-ads'||(page.startsWith('store/')||page.startsWith('shops/')||page.startsWith('seller/'));
 const target=local?page:filters.category?'category/'+filters.category:'ads';
 const p=new URLSearchParams();
 for(const key of Object.keys(emptyFilters)){
  if(key==='category'&&!local)continue;
  const value=key==='q'?latinDigits(filters.q||'').trim().slice(0,100):filters[key];
  if(value&&value!==emptyFilters[key])p.set(key,value);
 }
 return {page:target,query:p.size?'?'+p.toString():''};
}
export const filterKeys=['sub','area','photos','age','condition','city','currency','min','max','priceType','sort'];
export const activeFilterCount=f=>filterKeys.filter(k=>f[k]!==emptyFilters[k]).length;
