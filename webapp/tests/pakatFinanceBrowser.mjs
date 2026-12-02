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
import TradeLayout from './TradeLayout.jsx';
import Buy from '../src/pages/Buy.jsx';
import Sell from '../src/pages/Sell.jsx';
import {api} from '../src/lib/api.js';
import './site.css';
import '../src/index.css';
import '../src/ui.css';
import '../src/flow-refinements.css';
const root=createRoot(document.getElementById('root'));
const original=window.fetch.bind(window),wait=async(fn)=>{for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,35))}throw Error('timeout')};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const render=el=>root.render(<div className="sw"><Header page={el.props.page||"buy"}/>{el}</div>);
function fill(selector,value){const el=document.querySelector(selector);const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}))}
function clickText(selector,text){const el=[...document.querySelectorAll(selector)].find(e=>e.textContent.includes(text));check(el,'button missing '+text);el.click()}
const data={fetchedAt:'2026-12-01T12:00:00Z',quotes:{usd:{saraf_quote:{buy:65,sell:66},local:{buy:64,sell:67},reference_rate:64.5},eur:{local:{buy:70,sell:72},reference_rate:71}},metals:{XAU:{price:2000,rows:[{karat:24,afnGram:4200,usdGram:65,afnMethqal:19353.6}]},XAG:{price:30,rows:[{karat:24,afnGram:65,usdGram:1,afnMethqal:299.52}]}},reference:{usd:65}};
let orders=[],quotes=[],profileCalls=0;
api.getStablecoinConfig=async()=>({USDT:{buy_networks:[{code:'TRC20',label:'Tron'}],sell_networks:[{code:'TRC20',label:'Tron',deposit_address:'QA_DEPOSIT'}]}});
api.getQuote=async(action,amount,asset)=>{quotes.push({action,amount,asset});return {quote_id:1,amount,usd_rate:65,base_afn:6500,total_afn:action==='buy'?6565:6435,payable_usd:101,receivable_usd:99,fee_usd:1,fee_afn:65}};
api.getProfile=async()=>{profileCalls++;return {has_basic_profile:true,has_identity_verification:true}};
api.uploadReceipt=async()=>({url:'qa-receipt'});
api.getCardPreview=async()=>new Blob(['fixture'],{type:'image/png'});
api.createBuyOrder=async payload=>{orders.push(['buy',payload]);return {order_id:123,order_code:'USDT-00123'}};
api.createSellOrder=async payload=>{orders.push(['sell',payload]);return {order_id:124,order_code:'USDT-00124'}};
api.deliverOriginalOrderCard=async()=>({customer:'stored',admins:[{state:'sent'}]});
try{
 const board=page=><MarketBoard page={page} data={data} busy={false} setRefresh={()=>{}} startTransaction={()=>{}}/>;
 render(board('market'));await wait(()=>document.querySelector('.pk-rates-table'));
 check(document.querySelectorAll('.pk-rates-table tbody tr').length===14,'currency count');
 const primary=[...document.querySelectorAll('.sw-header nav a')];
 check(primary.length===3&&primary.filter(a=>a.getAttribute('href')==='/market').length===1,'primary finance navigation duplicated');
 check(!primary.some(a=>a.getAttribute('href')==='/metals'),'duplicate metals tab');
 check(marketPages.every(p=>isFinanceSection(p)),'finance route membership');
 check(document.querySelectorAll('.pk-market-nav a').length===6,'sub navigation routes missing');
 check(document.querySelector('.pk-market-nav a[aria-current=page]').getAttribute('href')==='/market','market tab');
 check(getComputedStyle(document.querySelector('.pk-finance-header')).backgroundColor==='rgba(0, 0, 0, 0)','colored header');
 check(!document.querySelector('.pk-market-refresh,.pk-exchange-shortcuts'),'redundant controls');
 check(document.querySelector('.pk-market-status').compareDocumentPosition(document.querySelector('.pk-market-content'))&Node.DOCUMENT_POSITION_PRECEDING,'timestamp not at bottom');
 check(document.querySelector('.pk-market-nav a[href="/buy"]').textContent.includes('خرید و فروش تتر'),'trade nav missing');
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
 check(document.querySelector('.sw-header nav a[aria-current=page]').getAttribute('href')==='/market','metals primary state');
 check(document.querySelector('.pk-market-nav a[aria-current=page]').getAttribute('href')==='/metals','metals secondary state');
 clickText('.pk-rate-sources button','نقره');await wait(()=>document.querySelector('.pk-metal-hero').textContent.includes('XAG'));
 check(document.documentElement.scrollWidth<=innerWidth+1,'metals overflow');
 render(board('convert'));await wait(()=>document.querySelector('.pk-tool-result'));
 check(document.querySelector('.pk-tool-result').textContent.includes('6,500'),'converter');
 document.querySelector('.pk-swap').click();await wait(()=>document.querySelector('.pk-tool-result').textContent.includes('1.5385'));
 check(document.documentElement.scrollWidth<=innerWidth+1,'converter overflow');
 render(board('crypto'));await wait(()=>document.querySelector('.pk-crypto-panel'));
 check(document.querySelectorAll('.pk-coin-badge').length===6,'crypto assets missing');
 check(document.documentElement.scrollWidth<=innerWidth+1,'crypto overflow');
 const props={website:true,Layout:TradeLayout,asset:'USDT',navigate:()=>{},onSelectAsset:()=>{},showError:e=>{throw Error(e)}};
 for(const [side,Component] of [['buy',Buy],['sell',Sell]]){
  render(<Component key={side} {...props}/>);await wait(()=>document.querySelector('.pk-trade .amount-field input'));
  check(!document.querySelector('.pk-trade .stepper'),'old stepper rendered');
  check(document.querySelector('.pk-trade .pk-market-nav a[aria-current=page]').getAttribute('href')==='/'+side,'trade tab state');
  fill('.pk-trade .amount-field input','۱۰۰');clickText('.pk-trade .btn','محاسبه');
  await wait(()=>document.querySelector('.pk-trade-total strong').textContent.includes(side==='buy'?'6,565':'6,435'));
  clickText('.pk-trade .btn','ادامهٔ درخواست');await wait(()=>document.querySelector('.pk-trade .choice-btn'));
  clickText('.pk-trade .choice-btn','Binance');await wait(()=>document.querySelector('.pk-trade .network-option'));
  document.querySelector('.pk-trade .network-option').click();
  if(side==='buy'){
   await wait(()=>document.querySelector('.pk-trade textarea'));fill('.pk-trade textarea','QA_WALLET');clickText('.pk-trade .btn','ادامه');
   await wait(()=>[...document.querySelectorAll('.pk-trade .choice-btn')].some(e=>e.textContent.includes('آنلاین')));
   clickText('.pk-trade .choice-btn','آنلاین');await wait(()=>[...document.querySelectorAll('.pk-trade .choice-btn')].some(e=>e.textContent.includes('حساب‌پی')));clickText('.pk-trade .choice-btn','حساب‌پی');
   await wait(()=>document.querySelector('.pk-trade input[type=file]'));
   const file=document.querySelector('.pk-trade input[type=file]'),dt=new DataTransfer();dt.items.add(new File(['fixture'],'receipt.png',{type:'image/png'}));file.files=dt.files;file.dispatchEvent(new Event('change',{bubbles:true}));
   await wait(()=>[...document.querySelectorAll('.pk-trade .btn')].some(e=>!e.disabled&&e.textContent.includes('بررسی درخواست')));
   clickText('.pk-trade .btn','بررسی درخواست');
  }else{
   await wait(()=>document.querySelector('.pk-trade .info-box'));check(document.querySelector('.pk-trade .info-box').textContent.includes('QA_DEPOSIT'),'deposit missing');
   clickText('.pk-trade .btn','ارسال کردم');await wait(()=>document.querySelector('.pk-trade input[placeholder*="TxID"]'));
   fill('.pk-trade input[placeholder*="TxID"]','QA_TXID');clickText('.pk-trade .btn','ادامه');
   await wait(()=>[...document.querySelectorAll('.pk-trade .choice-btn')].some(e=>e.textContent.includes('آنلاین')));
   clickText('.pk-trade .choice-btn','آنلاین');await wait(()=>[...document.querySelectorAll('.pk-trade .choice-btn')].some(e=>e.textContent.includes('حساب‌پی')));clickText('.pk-trade .choice-btn','حساب‌پی');
   await wait(()=>document.querySelector('.pk-trade input[placeholder*="0775"]'));fill('.pk-trade input[placeholder*="0775"]','0775000123');clickText('.pk-trade .btn','بررسی درخواست');
  }
  await wait(()=>document.querySelector('.pk-trade .review-confirm-btn'));
  check(document.documentElement.scrollWidth<=innerWidth+1,'trade review overflow '+side);
  check(document.querySelector('.pk-trade-progress li[aria-current=step]').textContent.includes('تأیید'),'review step');
  document.querySelector('.pk-trade .review-confirm-btn').click();await wait(()=>document.querySelector('.pk-trade .success-screen'));
 }
 check(orders.length===2&&profileCalls===2&&quotes.length===2,'unexpected calls');
 check(orders[0][1].wallet_address==='QA_WALLET'&&orders[0][1].receipt_url==='qa-receipt','buy payload');
 check(orders[1][1].tx_proof==='QA_TXID'&&orders[1][1].bank_info==='0775000123','sell payload');
 await original('/__qa_result',{method:'POST',body:'PASS market and both mocked checkout flows viewport '+innerWidth});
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
