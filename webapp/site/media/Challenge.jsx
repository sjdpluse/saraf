import {useEffect,useRef,useState} from 'react';

let scriptReady;
let attempt=0;
function loadTurnstile(){
  if(scriptReady)return scriptReady;
  if(window.turnstile?.render)return Promise.resolve(window.turnstile);

  scriptReady=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const callback='pakatTurnstileReady'+(++attempt);
    const clear=()=>{
      clearTimeout(timer);
      script.onerror=null;
      delete window[callback];
    };
    const fail=()=>{
      clear();
      script.remove();
      scriptReady=undefined;
      reject(new Error('Turnstile did not load'));
    };
    const timer=setTimeout(fail,25000);
    window[callback]=()=>{
      if(!window.turnstile?.render){fail();return}
      clear();
      resolve(window.turnstile);
    };
    script.async=true;
    script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload='+callback;
    script.onerror=fail;
    document.head.appendChild(script);
  });
  return scriptReady;
}

const messages={
  loading:'در حال بررسی امنیتی…',
  checking:'در حال بررسی امنیتی…',
  interactive:'برای ادامه، تأیید امنیتی را تکمیل کنید.',
  slow:'تأیید امنیتی بیشتر از معمول طول کشیده است.',
  offline:'اتصال به تأیید امنیتی برقرار نشد. اتصال اینترنت را بررسی کنید.',
  expired:'اعتبار تأیید پایان یافت. در حال دریافت تأیید تازه…',
  unsupported:'مرورگر شما از تأیید امنیتی پشتیبانی نمی‌کند. فرم را در مرورگر به‌روز باز کنید.',
  verified:''
};

export default function Challenge({sitekey,cycle,onToken}){
  const host=useRef(null);
  const [state,setState]=useState('loading'),[retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true,widget,api,timer,latest='loading';
    onToken('');
    setState('loading');
    if(!sitekey)return;
    function show(next){
      if(!active)return;
      clearTimeout(timer);
      latest=next;
      setState(next);
      if(next!=='verified')onToken('');
      if(next==='checking'||next==='expired')timer=setTimeout(()=>{if(active)setState('slow')},25000);
    }
    loadTurnstile().then(t=>{
      if(!active)return;
      api=t;
      show('checking');
      widget=t.render(host.current,{
        sitekey,action:'listing_save',appearance:'interaction-only',theme:'light',
        size:host.current.clientWidth<300?'compact':'flexible',
        'refresh-expired':'auto','refresh-timeout':'auto',
        callback:token=>{if(active){show('verified');onToken(token)}},
        'before-interactive-callback':()=>show('interactive'),
        'after-interactive-callback':()=>{if(latest==='interactive')show('checking')},
        'expired-callback':()=>show('expired'),
        'timeout-callback':()=>show('expired'),
        'unsupported-callback':()=>show('unsupported'),
        'error-callback':()=>{show('offline');return true}
      });
      if(widget===undefined)show('offline');
    }).catch(()=>show('offline'));
    return ()=>{
      active=false;
      clearTimeout(timer);
      if(widget!==undefined)api.remove(widget);
    };
  },[sitekey,cycle,retry,onToken]);
  return <section className="pk-challenge" aria-label="تأیید امنیتی">
    <p role="status" aria-live="polite" hidden={state==='verified'&&!!sitekey}>{sitekey===''?'تأیید امنیتی در دسترس نیست.':messages[state]}</p>
    <div ref={host}/>
    {sitekey&&['slow','offline','expired'].includes(state)&&<button className="sw-text-button" type="button"
      onClick={()=>setRetry(x=>x+1)}>تلاش دوباره برای تأیید امنیتی</button>}
  </section>;
}
