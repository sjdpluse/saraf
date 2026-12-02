import test from 'node:test';
import assert from 'node:assert/strict';
import {pageHref,pageFromPath,legacyPage,migrateLegacy,navigate,publicTitles,privatePages,retiredPages,retiredRedirects,knownPage} from '../site/routes.mjs';
import {staticHtml,pageMeta,sitemapXml} from '../site/seo.mjs';
const id='d89eaa64-1234-4b12-8abc-123456789abc';
test('all public and private routes round-trip',()=>{for(const page of [...Object.keys(publicTitles),...privatePages,'ad/'+id,'ad-edit/'+id])assert.equal(pageFromPath(pageHref(page)),page);assert.equal(pageFromPath('/'),'ads');assert.equal(pageFromPath('/unknown'),'not-found');assert.equal(pageFromPath('/ads/bad'),'not-found');assert.equal(pageFromPath('/vehicles/'),'category/vehicles')});
test('legacy links and Telegram approval remain distinct',()=>{assert.equal(legacyPage({pathname:'/',hash:'#ad/'+id}),'ad/'+id);assert.equal(legacyPage({pathname:'/',hash:'#telegram-approval'}),null);assert.equal(legacyPage({pathname:'/ads',hash:'#market'}),null);let replaced; migrateLegacy({location:{pathname:'/',hash:'#ad/'+id,search:'?x=1'},history:{state:null,replaceState:(a,b,c)=>replaced=c}});assert.equal(replaced,'/ads/'+id+'?x=1')});
test('history navigation and canonical SEO',()=>{let pushed,events=[];const win={location:{pathname:'/ads',search:'',hash:''},history:{pushState:(a,b,c)=>pushed=c},dispatchEvent:e=>events.push(e.type)};navigate('category/vehicles','?city=Kabul',win);assert.equal(pushed,'/vehicles?city=Kabul');assert.deepEqual(events,['pakat:navigate']);assert.equal(pageMeta('ad/'+id,{id,title:'Example',description:'Text'}).url,'https://pakataf.pages.dev/ads/'+id);assert.match(staticHtml('<title>Old</title><meta property="og:title" content="Old"></head>','my-ads'),/noindex,follow/);assert.match(sitemapXml(),/\/vehicles<\/loc>/);assert.doesNotMatch(sitemapXml(),/\/orders<\/loc>/)});

test('retired website routes cannot be rendered or indexed; old links redirect',()=>{
 const expected=['history','crypto','buy','sell','orders','kyc','justmarkets','justmarkets-guide','justmarkets-verification','justmarkets-deposit'];
 assert.deepEqual(Object.keys(retiredPages),expected);
 for(const page of expected){
  assert.equal(knownPage(page),false);
  assert.equal(pageFromPath('/'+page),'not-found');
  assert.equal(legacyPage({pathname:'/',hash:'#'+page}),null);
  assert.ok(!sitemapXml().includes('/'+page+'</loc>'));
  assert.ok(retiredRedirects().includes('/'+page+' /'+retiredPages[page]+' 301'));
  assert.ok(knownPage(retiredPages[page]));
  let replaced;
  migrateLegacy({location:{pathname:'/',hash:'#'+page,search:'?old=1'},history:{state:null,replaceState:(a,b,c)=>replaced=c}});
  assert.equal(replaced,'/'+retiredPages[page]);
 }
});
