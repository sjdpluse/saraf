import {descendants} from './categoryTree.mjs';
import {roots,conditions,supportsCondition,rentalPeriod} from './categoryRoots.mjs';
export function listingAttributes(body,current){
 const category=body.category;
 if(!Object.hasOwn(roots,category))return null;
 function field(k){
   if(body[k]!==undefined)return body[k]??'';
   if(k!=='district'&&current?.category!==category)return '';
   return current?.[k]??'';
 }
 const sub=field('subcategory'),area=field('district'),quality=field('item_condition');
 if(typeof sub!=='string'||sub&&!descendants(category,sub).length||typeof area!=='string'||area.trim().length>60||
   quality&&(!supportsCondition(category)||!Object.hasOwn(conditions,quality)))return null;
 const period=rentalPeriod(category,sub),deposit=body.rental_deposit===undefined?(period?current?.rental_deposit??null:null):body.rental_deposit;
 if(deposit!=null&&(!period||!Number.isSafeInteger(deposit)||deposit<0||deposit>999999999999))return null;
 return {subcategory:sub||null,district:area.trim()||null,item_condition:quality||null,rental_deposit:deposit};
}
export function browseAttributes(params,category){
 const sub=params.get('sub')||'',area=(params.get('area')||'').trim(),photos=params.get('photos')||'',age=params.get('age')||'',quality=params.get('condition')||'';
 const subs=sub?descendants(category,sub):null;
 if(sub&&!subs.length||area.length>60||!['','1'].includes(photos)||!['','1','7','30'].includes(age)||quality&&!Object.hasOwn(conditions,quality))return null;
 return {subs,area:area||null,has_image:photos==='1',since_at:age?new Date(Date.now()-Number(age)*86400000).toISOString():null,quality:quality||null};
}
