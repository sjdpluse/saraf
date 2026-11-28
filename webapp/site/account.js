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
  const result = await response.json();
  if (!response.ok) {
    if(response.status === 429) throw Error('درخواست‌ها زیاد است. چند دقیقه بعد دوباره تلاش کنید.');
    if(register) throw Error('ساخت حساب ممکن نشد. ایمیل و رمز را بررسی کنید یا وارد حساب قبلی شوید.');
    throw Error('ورود انجام نشد. ایمیل و رمز عبور را بررسی کنید.');
  }
  if (!result.access_token) throw Error('ایمیل تأیید را باز کنید و سپس از همین صفحه وارد شوید.');
  return authenticateWebsite('web.' + result.access_token);
}
