import {useState} from 'react';
import {Feedback,Pager,Payments,amountText,kindNames,marketCall,useQuery} from './Promotions';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';
const tabs={payments:'پرداخت‌ها',ads:'اعلانات',reports:'گزارش‌های کاربران',shops:'فروشگاه‌ها',plans:'تعرفه‌ها',audit:'تاریخچهٔ مدیریت'};
const metrics={pending:'رسید منتظر بررسی',revenue:'درآمد تأییدشده',ads:'اعلان عمومی',hidden:'اعلان برداشته‌شده',featured:'اعلان ویژهٔ فعال',reports:'گزارش باز',shops:'فروشگاه'};
const events={'invoice.submit':'ارسال رسید','invoice.approve':'تأیید پرداخت','invoice.reject':'رد پرداخت','invoice.cancel':'لغو صورتحساب','shop.hide':'توقف نمایش فروشگاه','shop.restore':'بازگرداندن فروشگاه','plan.update':'تغییر تعرفه','listing.hide':'برداشتن اعلان','listing.restore':'بازگرداندن اعلان','report.hide':'تأیید گزارش و برداشتن اعلان','report.dismiss':'رد گزارش'};
const reasons={fraud:'تقلب یا فریب',prohibited:'کالای ممنوع',misleading:'معلومات نادرست',duplicate:'اعلان تکراری',other:'سایر'};
function Plan({item,refresh}){
  const [amount,setAmount]=useState(String(item.amount_afn)),[days,setDays]=useState(String(item.days)),[enabled,setEnabled]=useState(item.enabled),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [discount,setDiscount]=useState(String(item.member_discount_afn||0));
  async function save(e){e.preventDefault();setBusy(true);setError('');try{await marketCall('promo-plan',{kind:item.kind,amount:Number(amount),days:Number(days),enabled,member_discount:Number(discount)});refresh()}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <form className="pm-invoice" onSubmit={save}><h3>{kindNames[item.kind]}</h3><label className="sw-field">قیمت به افغانی<input required type="number" min="1" max="1000000" value={amount} onChange={e=>setAmount(e.target.value)}/></label>{item.kind==='featured'&&<label className="sw-field">مدت به روز<input required type="number" min="1" max="90" value={days} onChange={e=>setDays(e.target.value)}/></label>}
    {item.kind==='boost'&&<><label className="sw-field">مبلغ تخفیف بوست برای اعضای پلن فروشنده (افغانی)<input type="number" required min="0" max={Math.max(0,Number(amount)-1)} step="1" value={discount} onChange={e=>setDiscount(e.target.value)}/></label><p>قیمت هر بوست برای عضو با این تعرفه {amountText(Math.max(0,Number(amount)-Number(discount)))} است.</p></>}
    <label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> فروش فعال است</label><div><button className="sw-primary" disabled={busy}>ذخیرهٔ تعرفه</button></div>{error&&<p role="alert">{error}</p>}</form>;
}
function Plans({revision,refresh}){
  const plans=useQuery('promo-plans',{},revision);return <section className="pm-section"><h2>تعرفه‌های فروش</h2><p>تغییر قیمت و مدت فقط برای صورتحساب‌های تازه اعمال می‌شود.</p><Feedback result={plans}/><div className="pm-plans">{plans.data?.map(p=><Plan key={p.kind} item={p} refresh={refresh}/>)}</div></section>;
}
function Audit({row}){
  const d=row.detail||{},before=d.before,after=d.after;
  return <article className="pm-invoice"><h3>{events[row.event]||row.event}</h3><p>{formatAfghanDate(row.created_at)} · شناسهٔ اقدام‌کننده <bdi>{row.actor}</bdi></p>
    <p>مورد <bdi>{kindNames[row.item]||row.item}</bdi>{d.kind&&' · '+kindNames[d.kind]}{d.amount&&' · '+amountText(d.amount)}</p>
    {before&&after&&<p>از {amountText(before.amount_afn)} / {before.days} روز / {before.enabled?'فعال':'بسته'} به {amountText(after.amount)} / {after.days} روز / {after.enabled?'فعال':'بسته'}</p>}{d.note&&<p>{d.note}</p>}</article>;
}
function ManageRow({group,row,refresh}){
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState('');
  async function act(decision){setBusy(true);setError('');try{
    if(group==='shops')await marketCall('admin-shop',{slug:row.slug,hide:!row.hidden_at,note});
    else await marketCall('market-review',{id:row.id,queue:group==='reports'?'report':'listing',decision});refresh()
  }catch(e){setError(e.message)}finally{setBusy(false)}}
  if(group==='audit')return <Audit row={row}/>;
  const shop=group==='shops',report=group==='reports';
  const title=shop?row.name:report?row.listing?.title:row.title;
  const href=shop?'/shops/'+row.slug:'/ads/'+(report?row.listing_id:row.id);
  return <article className="pm-invoice"><header><h3>{row.hidden_at||(shop&&!row.membership_active)?title:<a href={href}>{title||'اعلان'}</a>}</h3>
    <span>{report?({pending:'منتظر بررسی',hidden:'برداشته شد',dismissed:'رد شد'})[row.status]:row.hidden_at?'پنهان':shop&&!row.membership_active?'عضویت غیرفعال':'عمومی'}</span></header>
    <p>{report?reasons[row.reason]:row.city} · {formatAfghanDate(row.updated_at||row.created_at)}</p>{row.note&&<p>{row.note}</p>}
    {shop&&<label className="sw-field">دلیل تغییر نمایش فروشگاه<input maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>}
    <div className="pm-actions">{report?row.status==='pending'&&<><button disabled={busy} onClick={()=>act('hide')}>تأیید گزارش و برداشتن اعلان</button><button disabled={busy} onClick={()=>act('dismiss')}>رد گزارش</button></>:<button disabled={busy||(shop&&note.trim().length<3)} onClick={()=>act(row.hidden_at?'restore':'hide')}>{row.hidden_at?'بازگرداندن به بازار':shop?'پنهان کردن صفحهٔ فروشگاه':'برداشتن از بازار'}</button>}</div>{error&&<p role="alert">{error}</p>}</article>;
}
function Items({group,revision,refresh}){
  const [page,setPage]=useState(0),[q,setQ]=useState(''),[search,setSearch]=useState(''),[status,setStatus]=useState(group==='reports'?'pending':'');
  const r=useQuery('admin-items',{group,page,status,q:search},revision);
  return <section className="pm-section"><div className="pm-section-head"><h2>{tabs[group]}</h2>{['ads','reports'].includes(group)&&<label>نمایش <select value={status} onChange={e=>{setPage(0);setStatus(e.target.value)}}><option value="">همه</option>{group==='ads'?<option value="hidden">برداشته‌شده‌ها</option>:<option value="pending">منتظر بررسی</option>}</select></label>}</div>
    {group==='ads'&&<form className="pm-actions" onSubmit={e=>{e.preventDefault();setSearch(q);setPage(0)}}><input aria-label="عنوان اعلان" maxLength={80} placeholder="جست‌وجوی عنوان اعلان" value={q} onChange={e=>setQ(e.target.value)}/><button>جست‌وجو</button></form>}
    <Feedback result={r}/>{r.data?.items.map(row=><ManageRow key={row.id||row.slug} group={group} row={row} refresh={refresh}/>)}{r.data?.items.length===0&&<p>موردی برای نمایش وجود ندارد.</p>}<Pager page={page} more={r.data?.more} setPage={setPage}/></section>;
}
export default function MarketAdmin(){
  const [tab,setTab]=useState('payments'),[rev,setRev]=useState(0);
  const refresh=()=>setRev(n=>n+1),overview=useQuery('admin-overview',{},rev);
  return <main className="sw-wrap ad-page pm-console"><div className="pm-section-head"><h1>مدیریت بازار پاکت</h1><button onClick={refresh}>تازه‌سازی</button></div><Feedback result={overview}/>{overview.data&&<><section className="pm-metrics" aria-label="خلاصهٔ بازار">{Object.entries(metrics).map(([k,v])=><div key={k}><span>{v}</span><strong>{k==='revenue'?amountText(overview.data[k]):overview.data[k]}</strong></div>)}</section>
    <nav className="pm-tabs" aria-label="بخش‌های مدیریت">{Object.entries(tabs).map(([k,v])=><button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{v}</button>)}</nav>
    {tab==='payments'?<Payments admin revision={rev} refresh={refresh}/>:tab==='plans'?<Plans revision={rev} refresh={refresh}/>:<Items key={tab} group={tab} revision={rev} refresh={refresh}/>}</>}</main>;
}
