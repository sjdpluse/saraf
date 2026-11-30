import {useEffect,useRef,useState} from 'react';

let scriptReady;
function load(){
  if(window.turnstile)return Promise.resolve(window.turnstile);
  if(!scriptReady)scriptReady=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.async=true;script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload=()=>window.turnstile.ready(()=>resolve(window.turnstile));
    script.onerror=()=>{scriptReady=null;script.remove();reject(Error())};
    document.head.appendChild(script);
  });
  return scriptReady;
}
export default function Challenge({sitekey,cycle,onToken}){
  const host=useRef(null),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true,widget,api;
    onToken('');setFailed(false);
    if(!sitekey)return;
    const error=()=>{if(active){onToken('');setFailed(true)}};
    load().then(t=>{
      if(!active)return;
      api=t;widget=t.render(host.current,{sitekey,action:'listing_save',size:host.current.clientWidth<300?'compact':'flexible',theme:'light',
        callback:t=>{if(active){onToken(t);setFailed(false)}},'expired-callback':()=>onToken(''),'error-callback':error});
    }).catch(error);
    return ()=>{active=false;if(widget!==undefined)api.remove(widget)};
  },[sitekey,cycle,retry,onToken]);
  return <div className="pk-challenge"><div ref={host}/>{failed&&<button className="sw-text-button" type="button"
    onClick={()=>setRetry(x=>x+1)}>تلاش دوباره برای تأیید امنیتی</button>}</div>;
}
