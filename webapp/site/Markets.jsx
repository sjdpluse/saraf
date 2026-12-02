import {latinDigits} from '../src/lib/digits.mjs';
import {useEffect,useState} from 'react';
import MobileCalculator from './MobileCalculator';
import {ArrowsLeftRight, MagnifyingGlass} from './icons';
import {CURRENCIES,VALID_CODES} from '../../serverless-poc/tgcloud/lib/currencies';
import {currencyUnit} from '../../serverless-poc/tgcloud/lib/legacy_display';
import {originalMetalCalculation,originalCurrencyCalculation} from '../../serverless-poc/tgcloud/lib/legacy_calculators';
import {format,readMarket} from './market';

const inputNumber = text => Number(latinDigits(text).replace(/٫/g,'.').replace(/[,٬]/g,''));
const amountValid = n => n > 0 && Number.isFinite(n) && n <= 1e9;
function Amount({value,onChange,label}) {
  return <label className="sw-field">{label}<input inputMode="decimal" dir="ltr" value={value} onChange={e=>onChange(latinDigits(e.target.value))}/></label>;
}
function Currency({value,onChange,label,afn=false,gold=false}) {
  return <label className="sw-field">{label}<select value={value} onChange={e=>onChange(e.target.value)}>
    {afn && <option value="afn">افغانی</option>}
    {VALID_CODES.map(c=><option key={c} value={c}>{CURRENCIES[c][1]}</option>)}
    {gold && <option value="gold">طلای 24 عیار</option>}
  </select></label>;
}
const sources = [['saraf_quote','صرافی‌های محلی'],['local','سرای شهزاده'],['reference_rate','بازار جهانی']];
function Rates({data}) {
 const [source,select]=useState('saraf_quote'),[search,setSearch]=useState(''),[detail,setDetail]=useState('usd'),[amount,setAmount]=useState('1');
 const [mobile,setMobile]=useState(()=>window.matchMedia('(max-width:760px)').matches),[open,setOpen]=useState(false);
 useEffect(()=>{const query=window.matchMedia('(max-width:760px)');const change=()=>{setMobile(query.matches);if(!query.matches)setOpen(false)};query.addEventListener('change',change);return()=>query.removeEventListener('change',change)},[]);
 function choose(c){setDetail(c);setAmount(String(currencyUnit(c)));if(mobile)setOpen(true)}
 const rows=VALID_CODES.filter(c=>(c+' '+CURRENCIES[c][1]).includes(search.trim().toLowerCase()));
 const reference=source==='reference_rate',selected=data?.quotes?.[detail],n=inputNumber(amount);
 let calc=null;
 if(selected&&amountValid(n)){try{calc=originalCurrencyCalculation(n,selected,detail)}catch{}}
 // The reference price and each buy/sell pair are distinct sources.
 const pair=source==='local'?selected?.local:selected?.saraf_quote;
 const positive=v=>Number.isFinite(v)&&v>0;
 const decimals=detail==='irr'?2:1;
 const result=source==='local'?calc?.local:calc?.saraf;
 const buy=amountValid(n)&&positive(pair?.sell)?result?.buy_afn??Number((n*pair.sell).toFixed(decimals)):null;
 const sell=amountValid(n)&&positive(pair?.buy)?result?.sell_afn??Number((n*pair.buy).toFixed(decimals)):null;
 const referenceTotal=amountValid(n)&&positive(selected?.reference_rate)?n*selected.reference_rate:null;
 const scaled=(v,unit)=>positive(v)?format(v*unit):'—';
 const calculator=<><div className="pk-panel-heading"><h2 id="pk-currency-calculator-title">محاسبهٔ ارز</h2>{mobile?<button type="button" className="pk-sheet-close" aria-label="بستن محاسبه" autoFocus onClick={()=>setOpen(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" strokeLinecap="round"/></svg></button>:<ArrowsLeftRight size={20}/>}</div>
    <small>{sources.find(s=>s[0]===source)?.[1]}</small>
    <Currency label="ارز" value={detail} onChange={c=>{setDetail(c);setAmount(String(currencyUnit(c)))}}/>
    <Amount label="مقدار ارز" value={amount} onChange={setAmount}/>
    <div className="pk-calc-results" aria-live="polite">{reference?<div><small>معادل افغانی</small><strong><bdi>{format(referenceTotal)}</bdi> <small>AFN</small></strong></div>:<><div><small>پرداخت برای خرید</small><strong><bdi>{format(buy)}</bdi> <small>AFN</small></strong></div><div><small>دریافت از فروش</small><strong><bdi>{format(sell)}</bdi> <small>AFN</small></strong></div></>}</div>
    {(!amountValid(n)||(reference?referenceTotal==null:buy==null&&sell==null))&&<small>مقدار یا نرخ معتبر در دسترس نیست.</small>}</>;
 return <div className="pk-market-grid pk-currency-grid">
  <section className="pk-finance-panel"><div className="pk-panel-heading"><h2>نرخ ارزها</h2><small>AFN</small></div>
    <div className="pk-rate-toolbar"><div className="pk-rate-sources" role="group" aria-label="منبع نرخ">{sources.map(([key,title])=><button key={key} aria-pressed={source===key} onClick={()=>select(key)}>{title}</button>)}</div>
    <label className="pk-rate-search"><MagnifyingGlass size={20}/><input type="search" aria-label="جست‌وجوی ارز" placeholder="جست‌وجوی ارز" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
    <table className="pk-rates-table"><thead><tr><th>ارز / واحد</th>{reference?<th>نرخ مرجع</th>:<><th>خرید</th><th>فروش</th></>}</tr></thead>
    <tbody>{rows.map(c=>{const unit=currencyUnit(c),item=data?.quotes?.[c]?.[source];return <tr key={c} data-selected={detail===c} onClick={()=>choose(c)}>
      <th><button className="pk-currency-choice" aria-pressed={mobile?undefined:detail===c} aria-haspopup={mobile?"dialog":undefined} onClick={e=>{e.stopPropagation();choose(c)}}><span className="sw-flag">{CURRENCIES[c][0]}</span><span>{CURRENCIES[c][1]}<small><bdi>{c==='irr'?'تومان':c.toUpperCase()}</bdi> · {format(unit)} واحد</small></span></button></th>
      {reference?<td><bdi>{scaled(item,unit)}</bdi></td>:<><td className="pk-rate-buy"><bdi>{scaled(item?.buy,unit)}</bdi></td><td className="pk-rate-sell"><bdi>{scaled(item?.sell,unit)}</bdi></td></>}</tr>})}</tbody></table>
    {!rows.length&&<p className="pk-finance-empty">ارزی پیدا نشد.</p>}
    <p className="pk-rate-note">خرید و فروش از دید صراف، به افغانی.</p>
  </section>
  {mobile?(open&&<MobileCalculator onClose={()=>setOpen(false)}><div className="pk-calculator pk-sheet-content">{calculator}</div></MobileCalculator>):<aside className="pk-finance-panel pk-calculator">{calculator}</aside>}
 </div>;
}
function Metals({data}){
 const [symbol,setSymbol]=useState('XAU'),[karat,setKarat]=useState(24),[side,setSide]=useState('buy'),[amount,setAmount]=useState('1');
 const metal=data?.metals?.[symbol],rows=metal?.rows||[],grams=inputNumber(amount);
 const result=rows.some(r=>r.karat===karat&&r.afnGram>0&&r.usdGram>0)&&amountValid(grams)?originalMetalCalculation(symbol,rows,karat,grams,side):null;
 const name=symbol==='XAU'?'طلا':'نقره';
 return <div className="pk-market-grid">
  <section className="pk-finance-panel"><div className="pk-panel-heading"><h2>نرخ فلزات</h2><div className="pk-rate-sources" role="group" aria-label="فلز">{[['XAU','طلا'],['XAG','نقره']].map(([id,label])=><button key={id} aria-pressed={symbol===id} onClick={()=>{setSymbol(id);setKarat(24)}}>{label}</button>)}</div></div>
   <div className={'pk-metal-hero '+(symbol==='XAU'?'is-gold':'is-silver')}><div className="pk-metal-emblem" aria-hidden="true">{symbol==='XAU'?'Au':'Ag'}</div><div><small>هر اونس جهانی · {symbol}</small><strong><bdi>{format(metal?.price)}</bdi> <small>USD</small></strong></div></div>
   <table className="pk-rates-table pk-metal-table"><thead><tr><th>عیار / نوع</th><th>هر گرم</th><th>هر مثقال</th></tr></thead><tbody>{rows.map(r=><tr key={r.karat} data-selected={karat===r.karat}><th><button className="pk-metal-choice" aria-pressed={karat===r.karat} onClick={()=>setKarat(r.karat)}>{symbol==='XAU'?format(r.karat)+' عیار':'نقرهٔ خالص'}</button></th><td><bdi>{format(r.afnGram)}</bdi></td><td><bdi>{format(r.afnMethqal)}</bdi></td></tr>)}</tbody></table>
   {!rows.length&&<p className="pk-finance-empty">نرخ {name} به افغانی در دسترس نیست.</p>}<p className="pk-rate-note">نرخ‌ها به افغانی، بدون اجرت یا کسر معامله.</p>
  </section>
  <aside className="pk-finance-panel pk-calculator"><div className="pk-panel-heading"><h2>محاسبهٔ {name}</h2></div>
   <div className="pk-rate-sources" role="group" aria-label="نوع معامله">{[['buy','خرید'],['sell','فروش']].map(([id,label])=><button key={id} aria-pressed={side===id} onClick={()=>setSide(id)}>{label}</button>)}</div>
   <Amount label="وزن به گرم" value={amount} onChange={setAmount}/>
   {symbol==='XAU'&&<label className="sw-field">عیار<select value={karat} onChange={e=>setKarat(Number(e.target.value))}>{[24,22,21,18].map(k=><option value={k} key={k}>{format(k)}</option>)}</select></label>}
   <div className="pk-calc-results" aria-live="polite"><div><small>مجموع تخمینی</small><strong><bdi>{format(result?.final_afn)}</bdi> <small>AFN</small></strong></div>{result&&<div className="pk-calc-adjust"><small>{result.adjustment_label}</small><bdi>{format(result.adjustment_pct)}٪</bdi></div>}</div>
   <small>محاسبه تخمینی است، نه پیشنهاد قطعی معامله.</small>
  </aside>
 </div>;
}
function Convert({data}){
 const [from,a]=useState('usd'),[to,b]=useState('afn'),[amount,set]=useState('100');
 const rates={...data?.reference,afn:1},n=inputNumber(amount);
 const value=amountValid(n)&&rates[from]>0&&rates[to]>0?n*rates[from]/rates[to]:null;
 const name=c=>c==='afn'?'افغانی':CURRENCIES[c][1];
 return <div className="pk-market-grid pk-tools-grid"><section className="pk-finance-panel pk-tool-form"><div className="pk-panel-heading"><h2>تبدیل ارز</h2><ArrowsLeftRight size={22}/></div>
 <Amount label="مقدار" value={amount} onChange={set}/><div className="pk-convert-pair"><Currency label="از ارز" value={from} onChange={a} afn/><button type="button" className="pk-swap" aria-label="جابه‌جایی ارزها" onClick={()=>{a(to);b(from)}}><ArrowsLeftRight size={22}/></button><Currency label="به ارز" value={to} onChange={b} afn/></div></section>
 <aside className="pk-finance-panel pk-tool-result" aria-live="polite"><small>معادل {name(to)}</small><strong><bdi>{format(value,4)}</bdi> <small>{to.toUpperCase()}</small></strong><p>بر اساس نرخ مرجع جهانی</p>{value==null&&<small>مقدار یا نرخ معتبر در دسترس نیست.</small>}</aside></div>;
}
function History({data}){
 const [target,setTarget]=useState('usd'),[days,setDays]=useState(7),[result,setResult]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{const c=new AbortController();setResult(null);setError('');
 readMarket({target,days},c.signal).then(r=>{if(!c.signal.aborted)setResult(r)}).catch(()=>{if(!c.signal.aborted)setError('دریافت مقایسه ممکن نشد.')});
 return()=>c.abort()},[target,days,data?.fetchedAt,retry]);
 const basis=b=>b==='local'?'سرای شهزاده':'نرخ جهانی';
 return <div className="pk-market-grid pk-tools-grid"><section className="pk-finance-panel pk-tool-form"><div className="pk-panel-heading"><h2>مقایسه نرخ‌ها</h2></div><Currency label="دارایی" value={target} onChange={setTarget} gold/><div className="pk-rate-sources pk-history-period" role="group" aria-label="بازه زمانی">{[1,7,30,90].map(d=><button key={d} aria-pressed={days===d} onClick={()=>setDays(d)}>{format(d)} روز</button>)}</div></section>
 <aside className="pk-finance-panel pk-history-result" aria-live="polite">{error?<><p>{error}</p><button className="pk-finance-outline" onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button></>:!result?<p>در حال دریافت سابقه…</p>:<><div className="pk-calc-results"><div><small>نرخ فعلی</small><strong><bdi>{format(result.current)}</bdi> <small>AFN</small></strong></div><div><small>{format(days)} روز پیش</small><strong><bdi>{format(result.previous)}</bdi> <small>AFN</small></strong></div></div>{result.percent==null?<p>سابقهٔ قابل مقایسه موجود نیست.</p>:<div className="pk-history-change" data-direction={result.percent>0?'up':result.percent<0?'down':'flat'}><small>تغییر نرخ</small><strong><bdi>{result.percent>0?'+':''}{format(result.percent)}%</bdi></strong></div>}{result.oldBasis!==result.currentBasis&&<small>منبع قبلی {basis(result.oldBasis)} و منبع فعلی {basis(result.currentBasis)} است.</small>}</>}</aside></div>;
}
const coins={btc:'بیت‌کوین',eth:'اتریوم',sol:'سولانا',bnb:'بایننس کوین',xrp:'ریپل',shib:'شیبا اینو'};
export default function Markets({page,data}) {
  if(page==='market')return <Rates data={data}/>;
  if(page==='metals')return <Metals data={data}/>;
  if(page==='convert')return <Convert data={data}/>;
  if(page==='history')return <History data={data}/>;
  return <section className="pk-finance-panel pk-crypto-panel"><div className="pk-panel-heading"><h2>نرخ رمزارزها</h2><small>USD / AFN</small></div><table className="pk-rates-table"><thead><tr><th>رمزارز</th><th>دالر امریکا</th><th>افغانی</th></tr></thead><tbody>
    {Object.entries(coins).map(([k,v])=>{const n=data?.crypto?.prices?.[k],valid=Number.isFinite(n)&&n>0;return <tr key={k}><th><span className="pk-coin-row"><span className="pk-coin-badge" data-coin={k} aria-hidden="true">{k==='btc'?'₿':k==='eth'?'Ξ':k.toUpperCase()}</span><span>{v}<small>{k.toUpperCase()}</small></span></span></th><td><bdi>{format(valid?n:null,8)}</bdi></td><td><bdi>{format(valid&&data?.reference?.usd>0?n*data.reference.usd:null,6)}</bdi></td></tr>})}
  </tbody></table><p className="pk-rate-note">{data?.crypto?.source?'منبع نرخ‌ها '+data.crypto.source:'نرخ رمزارزها فعلاً در دسترس نیست.'}</p></section>;
}
