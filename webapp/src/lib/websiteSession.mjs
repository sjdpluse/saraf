// Keep the existing key so open tabs can migrate from tab-scoped storage.
export const sessionKey='karaex.website.session';
export const authUrl='https://cvernmhpnsgdtegvblyc.supabase.co/auth/v1';
export const publishableKey='sb_publishable_0EYTiPLlfUk84VyE7D0JqA_5XpgHYCq';
let memory=null;
let renewal=null;

export function storeWebsiteSession(value){
  memory=value;
  const encoded=JSON.stringify(value);
  try{
    localStorage.setItem(sessionKey,encoded);
    sessionStorage.removeItem(sessionKey);
  }catch{
    try{sessionStorage.setItem(sessionKey,encoded)}catch{ /* Memory remains usable. */ }
  }
}

export function readWebsiteSession(){
  try{
    const stored=localStorage.getItem(sessionKey);
    if(stored!==null){memory=JSON.parse(stored);return memory}
  }catch{ /* Try the original tab-scoped storage. */ }
  try{
    const legacy=sessionStorage.getItem(sessionKey);
    if(legacy!==null)storeWebsiteSession(JSON.parse(legacy));
  }catch{ /* Private browsing can disable both stores. */ }
  return memory;
}
export function visibleWebsiteAccount(session){
  return session?.user?.websiteOnly && session.token && session.expires*1000>Date.now()
    ? {user:session.user,expires:session.expires}:null;
}

async function renew(){
  const saved=readWebsiteSession();
  if(!saved?.refreshToken || saved.expires*1000>Date.now()+60000)return visibleWebsiteAccount(saved);
  const response=await fetch(authUrl+'/token?grant_type=refresh_token',{
    method:'POST',headers:{apikey:publishableKey,'Content-Type':'application/json'},credentials:'omit',
    body:JSON.stringify({refresh_token:saved.refreshToken}),signal:AbortSignal.timeout(15000),
  });
  const data=await response.json();
  // Another tab may have logged out, signed in, or rotated the refresh token.
  const current=readWebsiteSession();
  if(current?.refreshToken!==saved.refreshToken)return visibleWebsiteAccount(current);
  if(!response.ok){
    if(['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','user_banned','user_not_found'].includes(data.error_code)){
      storeWebsiteSession(null);return null;
    }
    throw Error('تمدید نشست انجام نشد. اتصال را بررسی کنید.');
  }
  if(!data.access_token || !data.refresh_token || !(data.expires_in>0))throw Error('پاسخ تمدید نشست معتبر نیست.');
  const updated={...saved,token:'web.'+data.access_token,refreshToken:data.refresh_token,expires:Date.now()/1000+Number(data.expires_in)};
  storeWebsiteSession(updated);
  return visibleWebsiteAccount(updated);
}
export function maintainWebsiteSession(){
  if(!renewal){
    const work=globalThis.navigator?.locks
      ? navigator.locks.request(sessionKey+'.renew',renew):renew();
    renewal=work.finally(()=>{renewal=null});
  }
  return renewal;
}
