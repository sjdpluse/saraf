import {customerCredential} from '../../src/lib/customerTransport';

export async function saveListing(meta,items,challenge){
  const form=new FormData();
  meta.order=items.map((item,i)=>{
    if(!item.display)return item.key;
    const key='new-'+i;
    form.append(key+'-display',item.display,'display.webp');
    form.append(key+'-thumb',item.thumb,'thumb.webp');
    return key;
  });
  form.append('listing',JSON.stringify(meta));form.append('challenge',challenge);
  const response=await fetch('/api/gallery-save',{method:'POST',credentials:'omit',
    headers:{Authorization:'Bearer '+customerCredential()},body:form});
  if(!response.ok){
    const {error}=await response.json().catch(()=>({}));
    if(error==='CHALLENGE')throw Error('تأیید امنیتی پایان یافت. دوباره تلاش کنید.');
    if(error==='STORAGE')throw Error('اتصال به ذخیره‌گاه عکس برقرار نشد. عکس‌ها برای تلاش دوباره در فرم باقی مانده‌اند.');
    if(response.status===409)throw Error('این اعلان تغییر کرده است. آن را دوباره باز کنید.');
    if(response.status===401)throw Error('مدت ورود پایان یافت. دوباره وارد حساب شوید.');
    if(response.status===400)throw Error('مشخصات اعلان و اندازهٔ عکس‌ها را بررسی کنید.');
    throw Error('ثبت تغییرات تکمیل نشد. دوباره تلاش کنید.');
  }
  return response.json();
}
