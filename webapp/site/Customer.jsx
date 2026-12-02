import {lazy,useState} from 'react';
const Reviews=lazy(()=>import('../src/pages/Reviews'));
const Notifications=lazy(()=>import('../src/pages/OriginalNotifications'));
import Toast from '../src/components/Toast';
import '../src/index.css';
import '../src/ui.css';
import '../src/flow-refinements.css';

const pages={reviews:Reviews,notifications:Notifications};
export default function Customer({page,navigate}){
 const [error,showError]=useState(null);
 let view;
 if(page==='about'){
  view=<article className="sw-about"><h1>دربارهٔ پاکت</h1><p>پاکت بازار دیجیتال افغانستان است. کالا، موتر، ملک، فرصت کاری یا خدمات خود را معرفی کنید و بر اساس ولایت و دسته‌بندی اعلان‌ها را بیابید.</p><p>در بخش بازارهای مالی، نرخ ارز، طلا و نقره و مبدل ارز برای اطلاع و محاسبه در دسترس‌اند.</p><a href="/ads">بازار اعلانات</a></article>;
 }else if(page==='terms'){
  view=<article className="sw-about"><h1>شرایط استفاده از پاکت</h1><h3>بازار اعلانات</h3><p>معلومات اعلان را به‌درستی درج کنید و از نشر محتوای غیرمجاز یا گمراه‌کننده خودداری کنید. پیش از توافق، کالا، خدمات و معلومات طرف معامله را بررسی کنید.</p><h3>اطلاعات نرخ‌ها</h3><p>نرخ‌ها و محاسبات بازارهای مالی جنبهٔ اطلاع‌رسانی دارند. خرید و فروش دارایی مالی از طریق وب‌سایت پاکت ارائه نمی‌شود.</p><h3>پشتیبانی</h3><p>برای گزارش مشکل و پیگیری خدمات قبلی با <a href="https://t.me/SJDPLUS" dir="ltr">@SJDPLUS</a> تماس بگیرید.</p></article>;
 }else{
  const Page=pages[page];
  view=Page?<Page website {...{navigate,showError}}/>:null;
 }
 return <div className="sw-customer">{view}<Toast message={error} onClose={()=>showError(null)}/></div>;
}
