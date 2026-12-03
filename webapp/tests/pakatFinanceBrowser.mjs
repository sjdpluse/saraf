import {createServer} from 'vite';
import {writeFile,unlink} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=new URL('../site/',import.meta.url);
const html=new URL('__qa_finance.html',root),entry=new URL('__qa_finance.jsx',root);
await writeFile(html,'<!doctype html><html lang="fa" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/__qa_finance.jsx"></script></body></html>');
await writeFile(entry,`
import React from 'react';
import {createRoot} from 'react-dom/client';
import MarketBoard from './MarketBoard.jsx';
import Header from './Header.jsx';
import {marketPages,isFinanceSection} from './marketsNav.js';
import Directory from './Directory.jsx';
import './site.css';
import './workspace.css';
import '../src/index.css';
import '../src/ui.css';
import '../src/flow-refinements.css';
const root=createRoot(document.getElementById('root'));
const original=window.fetch.bind(window),wait=async(fn)=>{for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,35))}throw Error('timeout')};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const render=el=>root.render(<div className="sw"><Header page={el.props.page||"directory"} account={{user:{id:1,first_name:"QA"}}}/>{el}</div>);
function fill(selector,value){const el=document.querySelector(selector);const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}))}
function clickText(selector,text){const el=[...document.querySelectorAll(selector)].find(e=>e.textContent.includes(text));check(el,'button missing '+text);el.click()}
const data={fetchedAt:'2026-12-01T12:00:00Z',quotes:{usd:{saraf_quote:{buy:65,sell:66},local:{buy:64,sell:67},reference_rate:64.5},eur:{local:{buy:70,sell:72},reference_rate:71}},metals:{XAU:{price:2000,rows:[{karat:24,afnGram:4200,usdGram:65,afnMethqal:19353.6}]},XAG:{price:30,rows:[{karat:24,afnGram:65,usdGram:1,afnMethqal:299.52}]}},reference:{usd:65}};
try{
 const board=page=><MarketBoard page={page} data={data} busy={false} setRefresh={()=>{}}/>;
 render(board('market'));await wait(()=>document.querySelector('.pk-rates-table'));
 check(document.querySelectorAll('.pk-rates-table tbody tr').length===14,'currency count');
 const primary=[...document.querySelectorAll('.pk-rail nav a')];
 check(primary.filter(a=>a.getAttribute('href')==='/market').length===1,'primary finance navigation duplicated');
 check(!primary.some(a=>a.getAttribute('href')==='/metals'),'duplicate metals tab');
 check(marketPages.every(p=>isFinanceSection(p)),'finance route membership');
 check(document.querySelectorAll('.pk-market-nav a').length===3,'sub navigation routes missing');
 check(document.querySelector('.pk-market-nav a[aria-current=page]').getAttribute('href')==='/market','market tab');
 check(getComputedStyle(document.querySelector('.pk-finance-header')).backgroundColor==='rgba(0, 0, 0, 0)','colored header');
 check(!document.querySelector('.pk-market-refresh,.pk-exchange-shortcuts'),'redundant controls');
 check(document.querySelector('.pk-market-status').compareDocumentPosition(document.querySelector('.pk-market-content'))&Node.DOCUMENT_POSITION_PRECEDING,'timestamp not at bottom');
 check([...document.querySelectorAll('.pk-market-nav a')].map(n=>n.getAttribute('href')).join(',')==='/market,/metals,/convert','removed finance tab survived');
 check(document.querySelector('.pk-rail-account a').getAttribute('href')==='/my-shop','account link broken');
 check([...document.querySelectorAll('.pk-market-nav a,.pk-market-nav svg')].every(n=>getComputedStyle(n).backgroundColor==='rgba(0, 0, 0, 0)'),'colored navigation background');
 const mobile=innerWidth<=760;
 if(mobile)check(!document.querySelector('.pk-calculator'),'calculator in page flow on mobile');
 clickText('.pk-currency-choice','دالر امریکایی');
 await wait(()=>document.querySelector('.pk-calc-results'));
 if(mobile){check(document.querySelector('dialog.pk-calc-sheet').open,'sheet not open');check(document.body.style.overflow==='hidden','background scroll unlocked');document.querySelector('.pk-sheet-close').click();await wait(()=>!document.querySelector('.pk-calc-sheet'));check(document.body.style.overflow!=='hidden','scroll not restored')}
 clickText('.pk-rate-sources button','سرای شهزاده');if(mobile)clickText('.pk-currency-choice','دالر امریکایی');await wait(()=>document.querySelector('.pk-calc-results')?.textContent.includes('67'));if(mobile){document.querySelector('dialog').dispatchEvent(new Event('cancel',{cancelable:true}));await wait(()=>!document.querySelector('dialog'))}
 clickText('.pk-currency-choice','یورو');await wait(()=>document.querySelector('.pk-calc-results')?.textContent.includes('72'));if(mobile){fill('.pk-calc-sheet input','2');await wait(()=>document.querySelector('.pk-calc-results')?.textContent.includes('144'));document.querySelector('.pk-sheet-close').click();await wait(()=>!document.querySelector('dialog'))}
 clickText('.pk-rate-sources button','صرافی‌های محلی');if(mobile)clickText('.pk-currency-choice','یورو');await wait(()=>document.querySelector('.pk-calc-results')?.textContent.includes('—'));if(mobile){document.querySelector('.pk-sheet-close').click();await wait(()=>!document.querySelector('dialog'))}
 check(document.documentElement.scrollWidth<=innerWidth+1,'currency overflow');
 render(board('metals'));await wait(()=>document.querySelector('.pk-metal-hero'));
 check(document.querySelector('.pk-calc-results').textContent.includes('4,410'),'gold calculation');
 check(document.querySelector('.pk-rail nav a[aria-current=page]').getAttribute('href')==='/market','metals primary state');
 check(document.querySelector('.pk-market-nav a[aria-current=page]').getAttribute('href')==='/metals','metals secondary state');
 clickText('.pk-rate-sources button','نقره');await wait(()=>document.querySelector('.pk-metal-hero').textContent.includes('XAG'));
 check(document.documentElement.scrollWidth<=innerWidth+1,'metals overflow');
 render(board('convert'));await wait(()=>document.querySelector('.pk-tool-result'));
 check(document.querySelector('.pk-tool-result').textContent.includes('6,500'),'converter');
 document.querySelector('.pk-swap').click();await wait(()=>document.querySelector('.pk-tool-result').textContent.includes('1.5385'));
 check(document.documentElement.scrollWidth<=innerWidth+1,'converter overflow');
 render(<Directory/>);await wait(()=>document.querySelector('.sw-directory-results a'));
 check([...document.querySelectorAll('.sw-directory-results a')].map(n=>n.getAttribute('href')).join(',')==='/ads,/market,/metals,/convert,/messages,/saved,/help,/reviews','removed service link survived');
 check(document.documentElement.scrollWidth<=innerWidth+1,'directory overflow');
 await original('/__qa_result',{method:'POST',body:'PASS retained markets, mobile calculator and service navigation viewport '+innerWidth});
}catch(e){await original('/__qa_result',{method:'POST',body:'FAIL '+e.stack})}
`);
let server;
try{
 let resolveResult;const queue=[];
 server=await createServer({configFile:fileURLToPath(new URL('../vite.website.config.js',import.meta.url)),server:{host:'127.0.0.1',port:0},plugins:[{name:'pakat-finance-test',configureServer(s){s.middlewares.use('/__qa_result',async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;res.end('ok');if(resolveResult)resolveResult(body);else queue.push(body)})}}]});
 await server.listen();
 const port=server.httpServer.address().port;
 for(const size of ['1200,1000','390,844']){
  const child=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--window-size='+size,'--remote-debugging-port=0','http://127.0.0.1:'+port+'/__qa_finance.html'],{stdio:['ignore','ignore','pipe']});
  let err='',timer;child.stderr.on('data',v=>err+=v);
  try{
   const value=await Promise.race([new Promise(r=>{resolveResult=r;if(queue.length)r(queue.shift())}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('browser timeout '+err)),60000);child.once('error',reject);child.once('exit',c=>reject(Error('browser exit '+c)))})]);
   assert.match(value,/^PASS /);console.log(value);
  }finally{resolveResult=null;clearTimeout(timer);child.kill()}
 }
}finally{await server?.close();await unlink(html).catch(()=>{});await unlink(entry).catch(()=>{})}
