import test from 'node:test';
import assert from 'node:assert/strict';
import {readListingFilters,listingDestination,emptyFilters,filterError,activeFilterCount} from '../site/listingSearch.mjs';
test('listing URL retains search, province, prices and category across navigation',()=>{
 const f={...emptyFilters,q:'موتر ۱۲',city:'کابل',category:'vehicles',currency:'AFN',min:'100',max:'500',priceType:'fixed',sort:'price-low'};
 const n=listingDestination('ads',f);assert.equal(n.page,'category/vehicles');assert.deepEqual(readListingFilters(n.query,n.page),{...f,q:'موتر 12'});assert.equal(activeFilterCount(f),6);
 for(const page of ['my-ads','shops/example']){const local=listingDestination(page,f);assert.equal(local.page,page);assert.deepEqual(readListingFilters(local.query,page),{...f,q:'موتر 12'})}
});
test('invalid pricing never reaches listing API; filters retain search and category',()=>{
 const f=readListingFilters('?q=phone&city=Kabul&min=500&max=100&currency=AFN','category/goods');
 assert.deepEqual(f,{...emptyFilters,q:'phone',city:'کابل',category:'goods'});
 assert.ok(filterError({...emptyFilters,min:'10'}));assert.ok(filterError({...emptyFilters,currency:'USD',min:'20',max:'10'}));
 assert.ok(filterError({...emptyFilters,sort:'wrong'}));assert.equal(filterError({...emptyFilters,currency:'USD',min:'10',max:'20'}),'');
 assert.equal(listingDestination('category/goods',{...emptyFilters}).query,'');
});
