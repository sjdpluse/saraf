// Shared first-party login page on Pakat's registered Telegram origin.
export const approvalOrigin='https://karaex.pages.dev';
export const approvalClients=['https://pakataf.pages.dev','https://pakat.af'];
export const approvalHash='#telegram-approval';

export function requestApprovedLogin(clientId,nonce){
  return new Promise((resolve,reject)=>{
    const popup=window.open(approvalOrigin+'/'+approvalHash,'_blank','popup,width=530,height=620');
    if(!popup){reject(Error('برای ورود با تلگرام اجازهٔ بازشدن پنجره را بدهید.'));return}
    function finish(token){
      window.removeEventListener('message',receive);
      clearInterval(poll);clearTimeout(timeout);
      if(!popup.closed)popup.close();
      if(token)resolve(token);else reject(Error('ورود با تلگرام تکمیل نشد. دوباره تلاش کنید.'));
    }
    function receive(event){
      if(event.origin!==approvalOrigin || event.source!==popup)return;
      if(event.data?.type==='pakat.ready')popup.postMessage({type:'pakat.start',clientId,nonce},approvalOrigin);
      if(event.data?.type==='pakat.result' && event.data.nonce===nonce && typeof event.data.token==='string')finish(event.data.token);
    }
    window.addEventListener('message',receive);
    const poll=setInterval(()=>{if(popup.closed)finish()},500);
    const timeout=setTimeout(()=>finish(),240000);
  });
}
