import {getInitData} from './telegram';

const website = typeof __SARAF_WEBSITE__ !== 'undefined' && __SARAF_WEBSITE__;
const gateway = 'https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/';
let login = null;
export async function websiteClientId() {
  const response = await fetch(gateway + 'config',{credentials:'omit',signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw Error('اتصال ورود به حساب برقرار نشد.');
  const {clientId} = await response.json();
  if (!/^[1-9][0-9]{4,15}$/.test(clientId)) throw Error('شناسهٔ ورود معتبر نیست.');
  return Number(clientId);
}
const sessionKey = 'karaex.website.session';
export function setWebsiteLogin(value) {
  login = value;
  if(!website)return;
  try {
    if(value) sessionStorage.setItem(sessionKey,JSON.stringify(value));
    else sessionStorage.removeItem(sessionKey);
  } catch { /* Memory-only in private browsing. */ }
}
export function restoreWebsiteAccount() {
  try {
    const session=JSON.parse(sessionStorage.getItem(sessionKey));
    if(session?.user?.websiteOnly && session.token && session.expires*1000>Date.now()) {
      login=session;
      return {user:session.user,expires:session.expires};
    }
  } catch { /* An unavailable or expired session requires sign-in. */ }
  setWebsiteLogin(null);
  return null;
}
export function customerCredential() {
  if (!website) return getInitData();
  return login && Date.now() < login.expires * 1000 ? login.token : '';
}
export async function authenticateWebsite(token, nonce, verifier) {
  const response = await fetch(gateway + 'session', {
    method:'POST',headers:{Authorization:'Bearer ' + token, 'Content-Type':'application/json'},
    body:JSON.stringify({nonce,verifier}),credentials:'omit',cache:'no-store',
  });
  if (!response.ok) throw Error('ورود به حساب پاکت تأیید نشد. دوباره تلاش کنید.');
  const result=await response.json();
  if(verifier && !result.sessionToken)throw Error('نشست پاکت ایجاد نشد. دوباره وارد شوید.');
  const user=result.user;
  // Local clocks can differ from the server enforcing the actual deadline.
  const expires=Number.isFinite(result.expiresIn)?Date.now()/1000+result.expiresIn:result.expires;
  if(!user || !Number.isFinite(expires) || expires*1000<=Date.now())throw Error('نشست ورود معتبر نیست.');
  setWebsiteLogin({token:result.sessionToken||token,expires,user});
  return {user,expires};
}
export function customerFetch(service, url, options) {
  if (!website) return fetch(url,options);
  const headers = new Headers(options.headers);
  headers.delete('X-Telegram-Init-Data');
  headers.set('Authorization','Bearer ' + customerCredential());
  return fetch(gateway + service,{...options,headers});
}

export function listingsUrl(params={}) {
  return gateway + 'listings?' + new URLSearchParams(params);
}

export function endWebsiteSession() {
  const token=login?.token;
  setWebsiteLogin(null);
  if(token?.startsWith('kt.'))return fetch(gateway+'logout',{method:'POST',headers:{Authorization:'Bearer '+token},
    credentials:'omit',cache:'no-store',keepalive:true}).catch(()=>{});
}
