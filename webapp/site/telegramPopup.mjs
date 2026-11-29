const telegramOrigin = 'https://oauth.telegram.org';

export function telegramLoginUrl(clientId, origin, nonce) {
  const url = new URL('/auth', telegramOrigin);
  url.search = new URLSearchParams({
    response_type:'post_message', client_id:String(clientId), origin,
    redirect_uri:origin+'/', scope:'openid profile telegram:bot_access', nonce, lang:'fa',
  }).toString();
  return url.href;
}

// Telegram replies to the opener. Accept a result only from this popup at its exact origin.
export function requestTelegramToken(clientId,nonce) {
  const url=telegramLoginUrl(clientId,window.location.origin,nonce);
  return new Promise((resolve,reject)=>{
    const popup=window.open(url,'karaex_telegram_login','popup,width=550,height=650');
    if(!popup){reject(Error('مرورگر پنجرهٔ ورود را مسدود کرد. اجازهٔ بازشدن پنجره را بدهید.'));return}
    function finish(token,message){
      window.removeEventListener('message',receive);
      clearInterval(poll);
      clearTimeout(timeout);
      if(!popup.closed)popup.close();
      if(token)resolve(token);else reject(Error(message));
    }
    function receive(event){
      if(event.origin!==telegramOrigin || event.source!==popup)return;
      let data=event.data;
      if(typeof data==='string'){try{data=JSON.parse(data)}catch{return}}
      if(data?.event!=='auth_result')return;
      if(data.error || typeof data.result!=='string')finish(null,'تلگرام ورود را تأیید نکرد.');
      else finish(data.result);
    }
    window.addEventListener('message',receive);
    const poll=setInterval(()=>{if(popup.closed)finish(null,'پنجرهٔ تلگرام بسته شد. دوباره تلاش کنید یا با ایمیل وارد شوید.')},350);
    const timeout=setTimeout(()=>finish(null,'مهلت ورود به تلگرام تمام شد. دوباره تلاش کنید.'),180000);
  });
}
