import {useEffect,useRef} from 'react';
import {format} from './market';
import MarketNav from './MarketNav';
import {ArrowsLeftRight,ClipboardText} from './icons';
import {assetLogo} from '../src/lib/brand';
import './trade.css';
const labels={amount:'مقدار معامله',quote:'نرخ و کارمزد',exchange:'صرافی یا کیف پول',network:'شبکه انتقال',wallet:'آدرس دریافت',payment:'روش پرداخت',receipt:'رسید پرداخت',deposit:'آدرس واریز',txproof:'اثبات تراکنش',receive:'روش دریافت',bank:'حساب دریافت',review:'بررسی نهایی',done:'درخواست ثبت شد'};
const groups={amount:0,quote:0,exchange:1,network:1,wallet:1,payment:2,receipt:2,deposit:2,txproof:2,receive:2,bank:2,review:3,done:4};
export default function TradeLayout({action,asset,amount,quote,step,busy,onBack,exchange,network,method,children}){
 const buy=action==='buy',title=buy?'خرید':'فروش',group=groups[step]??0,done=step==='done',heading=useRef(null);
 const q=step==='amount'?null:quote;
 useEffect(()=>{heading.current?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})},[step]);
 return <main className="sw-wrap pk-trade" dir="rtl">
  <MarketNav page={action}/>
  <header className="pk-trade-header"><div><a className="pk-trade-crumb" href="/market">بازارهای مالی ‹</a><h1>{title} {asset}</h1></div>
   {step==='amount'&&<a className="pk-trade-switch" href={buy?'/sell':'/buy'}><ArrowsLeftRight size={18}/>{buy?'فروش':'خرید'} {asset}</a>}
   {step!=='amount'&&!done&&<button className="pk-trade-switch" type="button" onClick={onBack} disabled={busy}>مرحلهٔ قبل</button>}</header>
  {!done&&<ol className="pk-trade-progress" aria-label="مراحل معامله">{['مقدار و نرخ','کیف پول','تسویه','تأیید'].map((label,i)=><li key={label} aria-current={group===i?'step':undefined} data-complete={i<group}><span>{i<group?'✓':i+1}</span><b>{label}</b></li>)}</ol>}
  <div className="pk-trade-grid">
   <section className="pk-trade-main" aria-labelledby="pk-trade-step"><h2 ref={heading} tabIndex={-1} id="pk-trade-step">{labels[step]}</h2>
    <fieldset className="pk-trade-fields" disabled={!done&&busy} aria-busy={!done&&busy}>{children}</fieldset>
   </section>
   <aside className="pk-trade-summary"><div className="pk-trade-summary-head"><h2>خلاصهٔ معامله</h2><img src={assetLogo(asset)} alt="" width="32" height="32"/></div>
    <dl><div><dt>دارایی</dt><dd dir="ltr">{asset}</dd></div><div><dt>مقدار</dt><dd dir="ltr">{amount&&Number.isFinite(Number(amount))&&Number(amount)>0?format(Number(amount),8):'—'}</dd></div>
     {q&&<><div><dt>نرخ دالر</dt><dd><bdi>{format(q.usd_rate)}</bdi> AFN</dd></div><div><dt>مبلغ پایه</dt><dd><bdi>{format(q.base_afn)}</bdi> AFN</dd></div><div><dt>کارمزد</dt><dd><bdi>{format(buy?Math.max(0,Number(q.total_afn)-Number(q.base_afn)):Number(q.fee_afn??0))}</bdi> AFN</dd></div></>}
     {group>0&&exchange&&<div><dt>کیف پول</dt><dd>{exchange}</dd></div>}
     {group>0&&network&&network!=='—'&&<div><dt>شبکه</dt><dd>{network}</dd></div>}
     {group>=2&&method&&method!=='—'&&<div><dt>روش تسویه</dt><dd>{method}</dd></div>}
    </dl><div className="pk-trade-total"><small>{buy?'قابل پرداخت':'قابل دریافت'}</small><strong><bdi>{format(q?.total_afn)}</bdi> <small>AFN</small></strong>{!q&&<small>پس از محاسبه نرخ</small>}</div>
    <a className="pk-trade-orders" href="/orders"><ClipboardText size={18}/> سفارش‌های من</a>
   </aside>
  </div>
 </main>
}
