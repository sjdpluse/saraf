import {useState} from 'react';
import {Feedback,Invoice,marketCall,useQuery} from './Promotions';
import {formatAfghanDate} from '../src/lib/afghanDate.mjs';

export default function Membership({membership,refresh,revision}){
  const [opening,setOpening]=useState(false);
  const [error,setError]=useState('');
  const invoice=useQuery(membership.invoice_id?'promo-detail':null,{id:membership.invoice_id},revision);
  async function open(){
    setOpening(true);setError('');
    try{await marketCall('membership-open',{amount:250});await refresh()}
    catch(e){setError(e.message)}finally{setOpening(false)}
  }
  return <section className="pm-section"><div className="st-panel">
    <h2>پلن فروشنده · ماهانه ۲۵۰ افغانی</h2>
    {membership.active?<p>ویترین شما تا <strong>{formatAfghanDate(membership.expires_at)}</strong> فعال است. با تمدید، یک ماه به پایان دورهٔ فعلی اضافه می‌شود.</p>:<p>اعلان‌هایتان را زیر نام دکان خود در یک ویترین جمع کنید و لینک آن را برای مشتری بفرستید. ساخت و میزبانی ویترین در هزینهٔ عضویت شامل است.</p>}
    {!membership.active&&membership.expires_at&&<p>دورهٔ قبلی در {formatAfghanDate(membership.expires_at)} پایان یافت. با تمدید، همان آدرس و مشخصات ویترین دوباره در دسترس می‌شود.</p>}
    <p>برای فعال‌سازی، ۲۵۰ افغانی از طریق حساب‌پی پرداخت کنید و رسید را بفرستید. عضویت پس از تأیید پرداخت آغاز می‌شود. تمدید دستی است.</p>
    <div className="st-actions">{!membership.invoice_id&&<button className="sw-primary" disabled={opening} onClick={open}>{opening?'در حال دریافت…':membership.active?'دریافت صورتحساب تمدید':'دریافت صورتحساب عضویت'}</button>}
      {membership.active&&<a href="/my-shop?tab=profile">مدیریت ویترین</a>}<a href="/plans">جزئیات پلن و تعرفه‌ها</a><button type="button" onClick={refresh}>بررسی وضعیت پرداخت</button></div>
    {error&&<p role="alert">{error}</p>}</div>
    {membership.invoice_id&&<><Feedback result={invoice}/>{invoice.data&&<Invoice key={invoice.data.id} item={invoice.data} refresh={refresh}/>}</>}
  </section>;
}
