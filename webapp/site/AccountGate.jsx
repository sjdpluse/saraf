import {useEffect,useState} from 'react';
import {UserCircle} from '@phosphor-icons/react';
import {emailLogin} from './account';
import {signIn} from './login';
import {websiteClientId} from '../src/lib/customerTransport';

export default function AccountGate({page,onLogin,notice}) {
  const [mode,setMode]=useState('login');
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [clientId,setClientId]=useState(null),[retry,setRetry]=useState(0);
  const telegram=mode==='telegram',register=mode==='register';
  useEffect(()=>{
    if(!telegram)return;
    let active=true;
    const script=document.createElement('script');
    script.src='https://oauth.telegram.org/js/telegram-login.js';
    const sdk=new Promise((resolve,reject)=>{
      if(window.Telegram?.Login?.auth)return resolve();
      script.onload=resolve;script.onerror=reject;document.head.append(script);
    });
    Promise.all([websiteClientId(),sdk]).then(([id])=>{if(active)setClientId(id)})
      .catch(()=>{if(active)setError('اتصال به ورود تلگرام برقرار نشد.')});
    return ()=>{active=false;script.remove()};
  },[telegram,retry]);
  function select(next){setError('');setPassword('');setClientId(null);setMode(next)}
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    setBusy(true);setError('');
    try {onLogin(await (telegram?signIn(clientId):emailLogin(email,password,register)))}
    catch(e){setError(e.name==='TypeError'||e.name==='TimeoutError'?'اتصال برقرار نشد. دوباره تلاش کنید.':e.message)}
    finally{setBusy(false)}
  }
  const title=page==='buy'?'خرید تتر':page==='sell'?'فروش تتر':'حساب Karaex';
  return <main className="sw-wrap sw-gate"><section className="sw-services">
    <UserCircle size={40}/><h1>{title}</h1>
    <p>{telegram?'برای دسترسی به سوابق صراف در تلگرام، با همان حساب وارد شوید.':
      'با حساب Karaex وارد شوید تا سفارش خود را همین‌جا ثبت و پیگیری کنید.'}</p>
    {!telegram&&<div className="sw-segments">{[['login','ورود'],['register','ساخت حساب']].map(([id,label])=>
      <button key={id} disabled={busy} onClick={()=>select(id)} aria-pressed={mode===id}>{label}</button>)}</div>}
    <form className="sw-login-form" onSubmit={submit}>
      {!telegram&&<><label className="sw-field">ایمیل<input type="email" dir="ltr" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <label className="sw-field">رمز عبور<input type="password" dir="ltr" autoComplete={register?'new-password':'current-password'} required minLength={register?8:1} value={password} onChange={e=>setPassword(e.target.value)}/></label>
        {register&&<small>رمز عبور باید دست‌کم ۸ نویسه داشته باشد.</small>}</>}
      <button className="sw-primary" disabled={busy||(telegram&&!clientId)}>{busy?'لطفاً منتظر بمانید…':telegram?'ورود با حساب تلگرام':register?'ساخت حساب و ادامه':'ورود و ادامه'}</button>
    </form>
    {(error||notice)&&<p role="alert">{error||notice}</p>}
    {telegram&&error&&!clientId&&<button className="sw-text-button" onClick={()=>{setError('');setRetry(n=>n+1)}}>تلاش دوباره</button>}
    <button className="sw-text-button" disabled={busy} onClick={()=>select(telegram?'login':'telegram')}>{telegram?'بازگشت به ورود با ایمیل':'دسترسی به سوابق حساب تلگرام'}</button>
  </section></main>;
}
