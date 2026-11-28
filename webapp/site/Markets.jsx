import {useEffect,useState} from 'react';
import {ArrowsLeftRight, Coins, CurrencyCircleDollar, Scales, ChartLine, MagnifyingGlass} from '@phosphor-icons/react';
import {CURRENCIES,VALID_CODES} from '../../serverless-poc/tgcloud/lib/currencies';
import {currencyUnit} from '../../serverless-poc/tgcloud/lib/legacy_display';
import {originalMetalCalculation,originalCurrencyCalculation} from '../../serverless-poc/tgcloud/lib/legacy_calculators';
import {format,readMarket} from './market';

export const tabs = [
  ['market','نرخ ارزها',CurrencyCircleDollar],['metals','طلا و نقره',Scales],
  ['crypto','رمزارزها',Coins],['convert','مبدل ارز',ArrowsLeftRight],['history','مقایسه با گذشته',ChartLine],
];
const inputNumber = text => Number(String(text).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/٬/g,''));
const amountValid = n => n > 0 && Number.isFinite(n) && n <= 1e9;
function Amount({value,onChange,label}) {
  return <label className="sw-field">{label}<input inputMode="decimal" dir="ltr" value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
function Currency({value,onChange,label,afn=false,gold=false}) {
  return <label className="sw-field">{label}<select value={value} onChange={e=>onChange(e.target.value)}>
    {afn && <option value="afn">افغانی</option>}
    {VALID_CODES.map(c=><option key={c} value={c}>{CURRENCIES[c][1]}</option>)}
    {gold && <option value="gold">طلای ۲۴ عیار</option>}
  </select></label>;
}
const sources = [['saraf_quote','صرافی‌های محلی'],['local','سرای شهزاده'],['reference_rate','بازار جهانی']];
function Rates({data}) {
  const [source,select]=useState('saraf_quote'),[search,setSearch]=useState(''),[detail,setDetail]=useState('');
  const [amount,setAmount]=useState('1');
  const rows=VALID_CODES.filter(c=>(c+' '+CURRENCIES[c][1]).includes(search.trim().toLowerCase()));
  const reference=source==='reference_rate';
  const selected=data?.quotes?.[detail];
  const calc=selected && amountValid(inputNumber(amount)) ? originalCurrencyCalculation(inputNumber(amount),selected,detail) : null;
  return <>
    <div className="sw-toolbar"><div className="sw-segments" aria-label="منبع نرخ">{sources.map(([key,title])=>
      <button key={key} aria-pressed={source===key} onClick={()=>select(key)}>{title}</button>)}</div>
      <label className="sw-search"><MagnifyingGlass/><input aria-label="جستجوی ارز" placeholder="جستجوی ارز" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
    <table className="sw-table"><thead><tr><th>ارز</th><th>واحد</th>{reference?<th>نرخ مرجع</th>:<><th>خرید</th><th>فروش</th></>}</tr></thead>
    <tbody>{rows.map(c=>{
      const q=data?.quotes?.[c],unit=currencyUnit(c),item=q?.[source];
      const scaled=v=>Number.isFinite(v)?format(v*unit):'—';
      return <tr key={c}><th><button className="sw-currency" aria-expanded={detail===c} onClick={()=>{setDetail(detail===c?'':c);setAmount(String(unit))}}>
        <span className="sw-flag">{CURRENCIES[c][0]}</span><span>{CURRENCIES[c][1]}<small>{c==='irr'?'تومان':c.toUpperCase()}</small></span></button></th>
        <td>{format(unit)}</td>{reference?<td>{scaled(item)}</td>:<><td>{scaled(item?.buy)}</td><td>{scaled(item?.sell)}</td></>}</tr>;
    })}</tbody></table>{!rows.length && <p>ارزی با این نام پیدا نشد.</p>}
    {detail && <div className="sw-calculation"><button className="sw-close" onClick={()=>setDetail('')}>بستن</button>
      <h3>محاسبهٔ خرید و فروش {CURRENCIES[detail][1]}</h3><Amount label="مقدار ارز" value={amount} onChange={setAmount}/>
      <p>مبلغ خرید شما <b>{format(calc?.saraf?.buy_afn)} افغانی</b></p><p>مبلغ فروش شما <b>{format(calc?.saraf?.sell_afn)} افغانی</b></p></div>}
    <p className="sw-note">نرخ‌ها به افغانی‌اند. خرید و فروش از دید صراف درج شده است. خط تیره یعنی منبع برای آن ارز نرخ نداده است.</p>
  </>;
}
function Metals({data}) {
  const [symbol,setSymbol]=useState('XAU'),[karat,setKarat]=useState(24),[side,setSide]=useState('buy'),[amount,setAmount]=useState('1');
  const metal=data?.metals?.[symbol],rows=metal?.rows||[],grams=inputNumber(amount);
  const result=rows.some(r=>r.karat===karat && r.afnGram>0 && r.usdGram>0) && amountValid(grams)?
    originalMetalCalculation(symbol,rows,karat,grams,side):null;
  return <><div className="sw-segments">{[['XAU','طلا'],['XAG','نقره']].map(([id,name])=>
    <button key={id} aria-pressed={symbol===id} onClick={()=>{setSymbol(id);setKarat(24)}}>{name}</button>)}</div>
    <p>هر اونس جهانی <b>{format(metal?.price)} دالر</b></p>
    <table className="sw-table"><thead><tr><th>نوع</th><th>هر گرم (افغانی)</th><th>هر مثقال (افغانی)</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.karat}><th>{symbol==='XAU'?format(r.karat)+' عیار':'نقرهٔ خالص'}</th><td>{format(r.afnGram)}</td><td>{format(r.afnMethqal)}</td></tr>)}</tbody></table>
    {!rows.length && <p className="sw-note">نرخ این فلز به افغانی فعلاً در دسترس نیست.</p>}
    <div className="sw-calculation"><h3>ماشین‌حساب {symbol==='XAU'?'طلا':'نقره'}</h3><div className="sw-grid-fields">
      <Amount label="وزن به گرم" value={amount} onChange={setAmount}/>
      {symbol==='XAU'&&<label className="sw-field">عیار<select value={karat} onChange={e=>setKarat(Number(e.target.value))}>{[24,22,21,18].map(k=><option value={k} key={k}>{format(k)}</option>)}</select></label>}
      <label className="sw-field">معاملهٔ شما<select value={side} onChange={e=>setSide(e.target.value)}><option value="buy">خرید</option><option value="sell">فروش</option></select></label></div>
      <p>مجموع تخمینی <b>{format(result?.final_afn)} افغانی</b></p>{result && <small>{result.adjustment_label} {format(result.adjustment_pct)}٪</small>}</div>
  </>;
}
function Convert({data}) {
  const [from,a]=useState('usd'),[to,b]=useState('afn'),[amount,set]=useState('100');
  const rates={...data?.reference,afn:1},n=inputNumber(amount);
  const value=amountValid(n)&&rates[from]>0&&rates[to]>0 ? n*rates[from]/rates[to]:null;
  return <div className="sw-calculation"><div className="sw-grid-fields"><Amount label="مقدار" value={amount} onChange={set}/>
    <Currency label="از ارز" value={from} onChange={a} afn/><Currency label="به ارز" value={to} onChange={b} afn/></div>
    <button className="sw-text-button" onClick={()=>{a(to);b(from)}}><ArrowsLeftRight/> جابه‌جایی ارزها</button>
    <div className="sw-result">{format(value,4)} <small>{to==='afn'?'افغانی':CURRENCIES[to][1]}</small></div>
    <small>بر اساس نرخ مرجع جهانی</small></div>;
}
function History({data}) {
  const [target,setTarget]=useState('usd'),[days,setDays]=useState(7),[result,setResult]=useState(null),[error,setError]=useState('');
  useEffect(()=>{const c=new AbortController();setResult(null);setError('');
    readMarket({target,days},c.signal).then(r=>{if(!c.signal.aborted)setResult(r)}).catch(()=>{if(!c.signal.aborted)setError('دریافت مقایسه ممکن نشد.')});
    return ()=>c.abort();
  },[target,days,data?.fetchedAt]);
  const basis=b=>b==='local'?'سرای شهزاده':'نرخ جهانی';
  return <><div className="sw-grid-fields"><Currency label="دارایی" value={target} onChange={setTarget} gold/>
    <label className="sw-field">بازهٔ زمانی<select value={days} onChange={e=>setDays(Number(e.target.value))}>{[1,7,30,90].map(d=><option key={d} value={d}>{format(d)} روز</option>)}</select></label></div>
    <div aria-live="polite" className="sw-calculation">{error || (!result?'در حال دریافت سابقه…':<>
      <p>نرخ فعلی <b>{format(result.current)} افغانی</b></p><p>{format(days)} روز پیش <b>{format(result.previous)} افغانی</b></p>
      {result.percent==null?'سابقهٔ قابل مقایسه برای این بازه موجود نیست.':<><div className="sw-result"><bdi>{format(result.percent)}٪</bdi></div>
      {result.oldBasis!==result.currentBasis && <small>منبع قبلی {basis(result.oldBasis)} و منبع فعلی {basis(result.currentBasis)} است.</small>}</>}
    </>)}</div></>;
}
const coins={btc:'بیت‌کوین',eth:'اتریوم',sol:'سولانا',bnb:'بایننس کوین',xrp:'ریپل',shib:'شیبا اینو'};
export default function Markets({page,data}) {
  if(page==='market')return <Rates data={data}/>;
  if(page==='metals')return <Metals data={data}/>;
  if(page==='convert')return <Convert data={data}/>;
  if(page==='history')return <History data={data}/>;
  return <><table className="sw-table"><thead><tr><th>رمزارز</th><th>دالر امریکا</th><th>افغانی</th></tr></thead><tbody>
    {Object.entries(coins).map(([k,v])=>{const n=data?.crypto?.prices?.[k];return <tr key={k}><th>{v} <small>{k.toUpperCase()}</small></th><td>{format(n,8)}</td><td>{format(n*data?.reference?.usd,6)}</td></tr>})}
  </tbody></table><p className="sw-note">{data?.crypto?.source?'منبع نرخ‌ها '+data.crypto.source:'نرخ رمزارزها فعلاً در دسترس نیست.'}</p></>;
}
