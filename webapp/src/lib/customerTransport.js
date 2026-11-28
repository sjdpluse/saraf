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
export function setWebsiteLogin(value) { login = value; }
export function customerCredential() {
  if (!website) return getInitData();
  return login && Date.now() < login.expires * 1000 ? login.token : '';
}
export async function authenticateWebsite(token, nonce) {
  const response = await fetch(gateway + 'session', {
    method:'POST',headers:{Authorization:'Bearer ' + token, 'Content-Type':'application/json'},
    body:JSON.stringify({nonce}),credentials:'omit',cache:'no-store',
  });
  if (!response.ok) throw Error('ورود تأیید نشد. دوباره با تلگرام وارد شوید.');
  const {user,expires} = await response.json();
  setWebsiteLogin({token,expires});
  return {user,expires};
}
export function customerFetch(service, url, options) {
  if (!website) return fetch(url,options);
  const headers = new Headers(options.headers);
  headers.delete('X-Telegram-Init-Data');
  headers.set('Authorization','Bearer ' + customerCredential());
  return fetch(gateway + service,{...options,headers});
}
