import {authenticateWebsite} from '../src/lib/customerTransport';

const authUrl = 'https://cvernmhpnsgdtegvblyc.supabase.co/auth/v1';
const publicKey = 'sb_publishable_0EYTiPLlfUk84VyE7D0JqA_5XpgHYCq';
export async function emailLogin(email, password, register) {
  const path = register ? '/signup' : '/token?grant_type=password';
  const response = await fetch(authUrl + path, {
    method:'POST', credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(20000),
    headers:{apikey:publicKey,'Content-Type':'application/json'},
    body:JSON.stringify({email:email.trim(),password}),
  });
  const result = await response.json().catch(()=>({}));
  if (!response.ok) {
    if(response.status === 429) throw Error('درخواست‌ها زیاد است. چند دقیقه بعد دوباره تلاش کنید.');
    const code=result.error_code || result.code;
    if(code==='user_already_exists' || code==='email_exists')
      throw Error('این ایمیل قبلاً ثبت شده است. «ورود» را انتخاب کنید و رمز همان حساب را بنویسید.');
    if(code==='weak_password') throw Error('رمز عبور ضعیف است. رمز طولانی‌تری با حروف و اعداد انتخاب کنید.');
    if(code==='email_address_invalid' || code==='validation_failed') throw Error('ایمیل یا معلومات واردشده معتبر نیست.');
    if(code==='email_not_confirmed') throw Error('پیش از ورود، لینک تأیید ایمیل خود را باز کنید.');
    if(code==='signup_disabled' || code==='email_provider_disabled') throw Error('ثبت‌نام با ایمیل فعلاً در سرور غیرفعال است.');
    if(response.status>=500) throw Error('سرور حساب‌ها فعلاً در دسترس نیست. کمی بعد دوباره تلاش کنید.');
    if(register) throw Error('ساخت حساب ممکن نشد. ایمیل و رمز را بررسی کنید یا وارد حساب قبلی شوید.');
    throw Error('ورود انجام نشد. ایمیل و رمز عبور را بررسی کنید.');
  }
  if (!result.access_token) throw Error('ایمیل تأیید را باز کنید و سپس از همین صفحه وارد شوید.');
  try {return await authenticateWebsite('web.' + result.access_token)}
  catch(error){
    if(register) throw Error('حساب ساخته شد، اما اتصال به خدمات کارایکس تکمیل نشد. «ورود» را انتخاب کنید و با همین ایمیل و رمز وارد شوید.');
    throw error;
  }
}
