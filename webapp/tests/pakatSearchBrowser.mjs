import {createServer} from 'vite';
import {writeFile,unlink} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=new URL('../site/',import.meta.url);
const html=new URL('__qa_search.html',root),entry=new URL('__qa_search.jsx',root);
await writeFile(html,'<!doctype html><html lang="fa" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/__qa_search.jsx"></script></body></html>');
await writeFile(entry,`
import './site.css';
const original=window.fetch.bind(window);
let calls=[];
const listings=Array.from({length:9},(_,i)=>({
  id:'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),
  title:'اعلان '+(i+1),description:'اعلان آزمایشی',category:'vehicles',city:'کابل',
  price:100+i,currency:'AFN',created_at:'2026-01-01T00:00:00Z',
  gallery:[],item_condition:i%2?'used':null
}));
window.fetch=async(input,opts)=>{
 const url=new URL(String(input),location.href);
 if(url.pathname.endsWith('/listings')){
  calls.push(Object.fromEntries(url.searchParams));
  const eligible=!url.searchParams.get('q')&&!url.searchParams.get('category');
  if(url.searchParams.get('placement')){
    return Response.json({items:eligible?[{...listings[4],featured_until:new Date(Date.now()+3600000).toISOString()}]:[],next:null});
  }
  return Response.json({items:eligible?listings:[],next:null});
 }
 return original(input,opts)
};
const wait=async(fn,label)=>{for(let i=0;i<250;i++){if(fn())return;await new Promise(r=>setTimeout(r,25))}throw Error('timeout '+label)};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
function fill(selector,value){const node=document.querySelector(selector);const proto=node.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(node,value);node.dispatchEvent(new Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}))}
function click(selector){document.querySelector(selector).click()}
const last=()=>calls.at(-1)||{};
try{
 history.replaceState(null,'','/ads');
 await import('./main.jsx');
 await wait(()=>document.querySelector('.pk-pin-grid[data-packed=true] .pk-featured')&&document.querySelectorAll('.pk-pin-grid .ad-card').length===9,'initial listings');
 function checkGrid(){
   const cards=[...document.querySelectorAll('.pk-pin-grid .ad-card')];
   const rects=cards.map(el=>el.getBoundingClientRect());
   const ranked=[listings[4],...listings.filter((_,index)=>index!==4)];
   check(cards.length===9&&cards.every((el,i)=>el.querySelector('h3').textContent===ranked[i].title),'promoted and ordinary listing order');
   check(rects.every((r,i)=>i===0||r.top>=rects[i-1].top-1),'visual listing order');
   check(rects.every((a,i)=>rects.slice(i+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1)),'cards overlap');
   check(document.documentElement.scrollWidth<=innerWidth+1,'feed overflows');
 }
 checkGrid();
 check(!document.querySelector('.ad-filters'),'old filter card rendered');
 const form=document.querySelector('.pk-header-search');
 check(form.querySelector('input').getBoundingClientRect().width>70,'search not visible');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'/',bubbles:true}));
 check(document.activeElement===form.querySelector('input'),'search shortcut focus');
 async function openCategories(){
   if(document.querySelector('#pk-side-panel')||document.querySelector('.pk-menu-drawer[open]'))return;
   click(innerWidth<=660?'.pk-mobile-menu':'.pk-panel-toggle');
   await wait(()=>document.querySelector('.pk-category-list'),'open category navigation');
 }
 if(innerWidth>=1000){
   const rail=document.querySelector('.pk-rail').getBoundingClientRect();
   check(rail.left>=document.querySelector('.pk-feed').getBoundingClientRect().right,'rail not on the right');
   click('.pk-panel-toggle');await wait(()=>!document.querySelector('#pk-side-panel'),'collapse sidebar');
   await openCategories();
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   checkGrid();
 }else{
   await openCategories();check(document.querySelector('.pk-menu-drawer').open,'mobile drawer');
   document.querySelector('.pk-menu-drawer').dispatchEvent(new Event('cancel',{cancelable:true}));
   await wait(()=>!document.querySelector('.pk-menu-drawer'),'close menu');
 }
 fill('.pk-header-search input','موتر ۱۲');
 form.requestSubmit();await wait(()=>last().q==='موتر 12','search API');
 check(new URLSearchParams(location.search).get('q')==='موتر 12','query missing from URL');
 click('.pk-filter-trigger');await wait(()=>document.querySelector('.pk-filter-dialog[open]'),'filter open');
 const dialog=document.querySelector('.pk-filter-dialog');
 check(dialog.querySelector('select[name=city]').options.length===35,'province options');
 fill('select[name=city]','کابل');fill('input[name=min]','۵۰۰');
 dialog.querySelector('form').requestSubmit();await wait(()=>dialog.querySelector('[role=alert]'),'missing currency validation');
 check(dialog.open,'invalid filter closed');
 fill('select[name=currency]','AFN');fill('input[name=max]','1000');fill('select[name=sort]','price-low');fill('select[name=priceType]','fixed');
 dialog.querySelector('form').requestSubmit();
 await wait(()=>last().city==='کابل'&&last().min==='500'&&last().max==='1000'&&last().sort==='price-low'&&last().priceType==='fixed','filter API');
 check(!document.querySelector('.pk-filter-dialog'),'dialog not dismissed');
 check(last().q==='موتر 12'&&last().currency==='AFN','search or currency lost');
 check(document.querySelectorAll('.pk-applied-filters button').length>=7,'active filters missing');
 await openCategories();click('.pk-category-list a[href^="/vehicles"]');
 await wait(()=>location.pathname==='/vehicles'&&last().category==='vehicles','category route');
 check(last().min==='500'&&last().q==='موتر 12','category navigation lost filters');
 await openCategories();
 await wait(()=>document.querySelector('.pk-category-branches a'),'subcategory links');
 const cars=document.querySelector('.pk-category-branches a');
 check(new URL(cars.href).searchParams.get('q')==='موتر 12','subcategory lost search');
 cars.click();await wait(()=>last().sub==='cars','subcategory filter');
 await openCategories();
 await wait(()=>document.querySelector('.pk-category-branches ul a'),'nested vehicle categories');
 if(document.querySelector('.pk-menu-drawer'))click('.pk-menu-drawer .pk-panel-head button');
 history.back();await wait(()=>location.pathname==='/vehicles'&&!last().sub,'back to root category');
 history.back();await wait(()=>location.pathname==='/ads'&&last().category==='','back route');
 check(last().min==='500','back lost filters');
 click('.pk-filter-trigger');await wait(()=>document.querySelector('.pk-filter-dialog[open]'),'reopen');
 check(document.querySelector('input[name=min]').value==='500','filter draft lost');
 document.querySelector('.pk-filter-dialog').dispatchEvent(new Event('cancel',{cancelable:true}));
 await wait(()=>!document.querySelector('.pk-filter-dialog'),'escape close');
 check(document.body.style.overflow!=='hidden','scroll locked');
 click('.pk-filter-trigger');await wait(()=>document.querySelector('.pk-filter-dialog[open]'),'reset open');
 click('.pk-filter-footer .sw-text-button');await wait(()=>last().min===''&&last().currency===''&&last().q==='موتر 12','reset API');
 check(document.documentElement.scrollWidth<=innerWidth+1,'header overflow');
 await original('/__qa_result',{method:'POST',body:'PASS header search, filter popup, validation and URL navigation viewport '+innerWidth});
}catch(e){await original('/__qa_result',{method:'POST',body:'FAIL '+e.stack})}
`);
let server;
try{
 let resolveResult;const queue=[];
 server=await createServer({configFile:fileURLToPath(new URL('../vite.website.config.js',import.meta.url)),server:{host:'127.0.0.1',port:0},plugins:[{name:'pakat-header-search-test',configureServer(s){s.middlewares.use('/__qa_result',async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;res.end('ok');if(resolveResult)resolveResult(body);else queue.push(body)})}}]});
 await server.listen();
 const port=server.httpServer.address().port;
 for(const size of ['1200,1000','390,844']){
  const child=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--window-size='+size,'--remote-debugging-port=0','http://127.0.0.1:'+port+'/__qa_search.html'],{stdio:['ignore','ignore','pipe']});
  let err='',timer;child.stderr.on('data',v=>err+=v);
  try{
   const value=await Promise.race([new Promise(r=>{resolveResult=r;if(queue.length)r(queue.shift())}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('browser timeout '+err)),60000);child.once('error',reject);child.once('exit',c=>reject(Error('browser exit '+c)))})]);
   assert.match(value,/^PASS /);console.log(value);
  }finally{resolveResult=null;clearTimeout(timer);child.kill()}
 }
}finally{await server?.close();await unlink(html).catch(()=>{});await unlink(entry).catch(()=>{})}
