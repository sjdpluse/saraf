import {customerCredential} from '../../src/lib/customerTransport';

export async function saveListing(meta,items){
  const form=new FormData();
  meta.order=items.map((item,i)=>{
    if(!item.display)return item.key;
    const key='new-'+i;
    form.append(key+'-display',item.display,'display.webp');
    form.append(key+'-thumb',item.thumb,'thumb.webp');
    return key;
  });
  form.append('listing',JSON.stringify(meta));
  const response=await fetch('/api/gallery-save',{method:'POST',credentials:'omit',
    headers:{Authorization:'Bearer '+customerCredential()},body:form});
  if(!response.ok){
    const {error}=await response.json().catch(()=>({}));
    if(response.status===429)throw Error('تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.');
    if(error==='CHALLENGE')throw Error('تأیید امنیتی پایان یافت. دوباره تلاش کنید.');
    if(error==='VERIFY_SERVICE')throw Error('سرویس تأیید امنیتی پاسخ نداد. فرم را باز نگه دارید و دوباره تلاش کنید.');
    if(error==='STORAGE')throw Error('اتصال به ذخیره‌گاه عکس برقرار نشد. عکس‌ها برای تلاش دوباره در فرم باقی مانده‌اند.');
    if(error==='ORIGIN')throw Error('نشانی ارسال فرم پذیرفته نشد. اعلان را از صفحهٔ ثبت اعلان پاکت ارسال کنید.');
    if(error==='SIZE'||response.status===413)throw Error('حجم عکس‌های ارسالی بیش از حد مجاز است. شمار عکس‌ها را کم کنید.');
    if(response.status===409)throw Error('این اعلان تغییر کرده است. آن را دوباره باز کنید.');
    if(response.status===401)throw Error('مدت ورود پایان یافت. دوباره وارد حساب شوید.');
    if(response.status===400)throw Error('مشخصات اعلان و اندازهٔ عکس‌ها را بررسی کنید.');
    if(error==='LISTING_SERVICE'||response.status>=500)throw Error('سرویس ثبت اعلان پاسخ معتبر نداد. فرم را باز نگه دارید و دوباره دکمهٔ ثبت را بزنید.');
    throw Error('ثبت تغییرات تکمیل نشد. دوباره تلاش کنید.');
  }
  return response.json();
}
