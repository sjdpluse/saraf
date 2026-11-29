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
export async function authenticateWebsite(token, nonce) {
  const response = await fetch(gateway + 'session', {
    method:'POST',headers:{Authorization:'Bearer ' + token, 'Content-Type':'application/json'},
    body:JSON.stringify({nonce}),credentials:'omit',cache:'no-store',
  });
  if (!response.ok) throw Error('ورود به حساب صراف تأیید نشد. دوباره تلاش کنید.');
  const {user,expires} = await response.json();
  setWebsiteLogin({token,expires,user});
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
