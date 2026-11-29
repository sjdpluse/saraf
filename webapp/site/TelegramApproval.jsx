import {useEffect,useState} from 'react';
import {TelegramLogo} from '@phosphor-icons/react';
import {approvalClients} from './telegramApproval.mjs';
import {requestTelegramToken} from './telegramPopup.mjs';

export default function TelegramApproval(){
  const [flow,setFlow]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{
    document.title='تأیید ورود با تلگرام | پاکت';
    if(!window.opener){setError('ورود را از صفحهٔ حساب پاکت آغاز کنید.');return}
    function start(event){
      if(event.source!==window.opener || !approvalClients.includes(event.origin) || event.data?.type!=='pakat.start')return;
      const {nonce,clientId}=event.data;
      if(!/^[0-9a-f]{64}$/.test(nonce) || !Number.isSafeInteger(clientId) || clientId<=0)return;
      setFlow({origin:event.origin,nonce,clientId});
    }
    window.addEventListener('message',start);
    for(const origin of approvalClients)window.opener.postMessage({type:'pakat.ready'},origin);
    return ()=>window.removeEventListener('message',start);
  },[]);
  async function confirm(){
    if(!flow || busy)return;
    setBusy(true);setError('');
    try{
      const token=await requestTelegramToken(flow.clientId,flow.nonce);
      window.opener.postMessage({type:'pakat.result',token,nonce:flow.nonce},flow.origin);
    }catch(e){setError(e.message);setBusy(false)}
  }
  return <div className="sw"><main className="sw-wrap sw-gate"><section className="sw-services">
    <img src="/pakat/icon-64.png" width="46" height="46" alt="پاکت"/><h1>تأیید ورود با تلگرام</h1>
    {flow&&<p>پس از تأیید به <bdi>{new URL(flow.origin).host}</bdi> برمی‌گردید.</p>}
    <button className="sw-telegram" onClick={confirm} disabled={!flow||busy}><TelegramLogo/>{busy?'در انتظار تلگرام…':'ادامه در تلگرام'}</button>
    {error&&<p role="alert">{error}</p>}
  </section></main></div>;
}
