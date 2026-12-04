// Shared input validation and deterministic price cursor; AFN and USD never mixed.
export function parseMarketFilters(params){
 const currency=params.get('currency')||'',sort=params.get('sort')||'latest',min=params.get('min')||'',max=params.get('max')||'',type=params.get('priceType')||'';
 const number=v=>/^[0-9]{1,12}$/.test(v);
 if(!['','AFN','USD'].includes(currency)||!['latest','price-low','price-high'].includes(sort)||!['','fixed','negotiable'].includes(type))return null;
 if((min&&!number(min))||(max&&!number(max))||(min&&max&&Number(min)>Number(max)))return null;
 if((min||max||sort!=='latest')&&!currency)return null;
 const cursor=params.get('before')||'';
 if(sort==='latest'){
   if(cursor&&!/^[1-9][0-9]{0,15}$/.test(cursor))return null;
 }else if(cursor&&!/^[0-9]{1,12}:[1-9][0-9]{0,15}$/.test(cursor))return null;
 return {currency,sort,min,max,type,cursor};
}
export function priceCursor(row){return row.price+':'+row.seq}
