import {Armchair,Buildings,Car,Briefcase,Wrench,Tag} from './icons';
import {listingsUrl,customerCredential} from '../src/lib/customerTransport';
const categories={goods:['لوازم و وسایل',Armchair],vehicles:['وسایط نقلیه',Car],property:['ملک و خانه',Buildings],
  jobs:['کار و استخدام',Briefcase],services:['خدمات',Wrench],other:['سایر',Tag]};
const afn=new Intl.NumberFormat('en-US');
export function priceLabel(value,currency='AFN',negotiable=false){
  if(value==null)return 'توافقی';
  return afn.format(value)+(currency==='USD'?' دالر':' افغانی')+(negotiable?' · قابل جورآمد':'');
}
const photoUrl=(id,view='photo')=>listingsUrl({id,view});

const messages={
  PRICE_CHANGED:'تعرفه تغییر کرده است. قیمت تازه را ببینید و دوباره انتخاب کنید.',
  DISABLED:'فروش این خدمت فعلاً بسته است.', MISSING:'این درخواست یا اعلان در دسترس شما نیست.',
  REASON:'دلیل تصمیم را بنویسید.', MISMATCH:'مبلغ یا شمارهٔ تراکنش با صورتحساب برابر نیست.',
  UNAVAILABLE_AD:'اعلان برداشته شده است. پیش از تصمیم، پرداخت را با فروشنده پیگیری کنید.',
  LOCKED:'برای این درخواست قبلاً یک رسید انتخاب شده است. همان تصویر و شمارهٔ تراکنش را دوباره بفرستید.',
  DUPLICATE:'این رسید یا شمارهٔ تراکنش در درخواست دیگری استفاده شده است.',
  STALE:'وضعیت این مورد تغییر کرده است. صفحه را تازه کنید.',
  IMAGE_FORMAT:'یک عکس واضح از رسید انتخاب کنید.',REFERENCE:'شمارهٔ تراکنش حساب‌پی را با حروف یا ارقام انگلیسی وارد کنید.',
  SIZE:'حجم عکس رسید زیاد است.',STORAGE:'رسید در دسترس نشد. دوباره تلاش کنید.',
  FORBIDDEN:'اجازهٔ انجام این کار را ندارید.',AUTH:'برای ادامه وارد حساب شوید.'
};
export async function apiError(response){
  const body=await response.json().catch(()=>({}));
  return messages[body.error];
}
async function request(params,body,signal){
  const options={signal,credentials:'omit',cache:'no-store'};
  if(body){
    options.method='POST';options.body=JSON.stringify(body);
    options.headers={'Content-Type':'application/json',Authorization:'Bearer '+customerCredential()};
  }
  const response=await fetch(listingsUrl(params),options).catch(e=>{
    if(e.name==='AbortError')throw e;
    throw Error('اتصال با بازار برقرار نشد. دوباره تلاش کنید.');
  });
  if(!response.ok){
    const message=await apiError(response);if(message)throw Error(message);
    if(response.status===403)throw Error('اجازهٔ انجام این کار را ندارید.');
    if(response.status===409)throw Error('این درخواست قبلاً ثبت شده یا شناسه قبلاً استفاده شده است.');
    if(response.status===404)throw Error('اعلان پیدا نشد یا برداشته شده است.');
    if(response.status===401)throw Error('مدت ورود پایان یافت. دوباره وارد حساب شوید.');
    if(response.status===400)throw Error('معلومات اعلان را بررسی کنید.');
    throw Error('درخواست تکمیل نشد. دوباره تلاش کنید.');
  }
  return response.json();
}

export {categories,photoUrl,request};
