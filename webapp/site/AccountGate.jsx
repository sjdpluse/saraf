import {useEffect,useState} from 'react';
import {TelegramLogo,UserCircle} from '@phosphor-icons/react';
import {emailLogin} from './account';
import {signIn} from './login';
import {websiteClientId} from '../src/lib/customerTransport';

export default function AccountGate({page,onLogin,notice}) {
  const [register,setRegister]=useState(page==='register');
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [busy,setBusy]=useState(''),[error,setError]=useState('');
  const [clientId,setClientId]=useState(null),[retry,setRetry]=useState(0);
  const [configFailed,setConfigFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    websiteClientId().then(id=>{if(active)setClientId(id)}).catch(()=>{if(active)setConfigFailed(true)});
    return ()=>{active=false};
  },[retry]);
  function select(next){setError('');setPassword('');setRegister(next)}
  async function submit(method){
    if(busy)return;
    setBusy(method);setError('');
    try {onLogin(await (method==='telegram'?signIn(clientId):emailLogin(email,password,register)))}
    catch(e){setError(e.name==='TypeError'||e.name==='TimeoutError'?'اتصال برقرار نشد. دوباره تلاش کنید.':e.message)}
    finally{setBusy('')}
  }
  const title=page==='ad-new'?'ثبت آگهی':page==='my-ads'?'آگهی‌های من':page==='buy'?'خرید تتر':page==='sell'?'فروش تتر':'حساب کارایکس';
  return <main className="sw-wrap sw-gate"><section className="sw-services">
    <UserCircle size={40}/><h1>{title}</h1>
    <div className="sw-segments">{[[false,'ورود'],[true,'ساخت حساب']].map(([value,label])=>
      <button key={label} disabled={!!busy} onClick={()=>select(value)} aria-pressed={register===value}>{label}</button>)}</div>
    <form className="sw-login-form" onSubmit={e=>{e.preventDefault();void submit('email')}}>
      <label className="sw-field">ایمیل<input type="email" dir="ltr" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <label className="sw-field">رمز عبور<input type="password" dir="ltr" autoComplete={register?'new-password':'current-password'} required minLength={register?8:1} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      {register&&<small>رمز عبور باید دست‌کم 8 نویسه داشته باشد.</small>}
      <button className="sw-primary" disabled={!!busy}>{busy==='email'?'لطفاً منتظر بمانید…':register?'ساخت حساب با ایمیل':'ورود با ایمیل'}</button>
    </form>
    <div className="sw-auth-or">یا</div>
    <button className="sw-telegram" disabled={!!busy||!clientId} onClick={()=>submit('telegram')}><TelegramLogo size={20}/>{busy==='telegram'?'در انتظار تأیید تلگرام…':register?'ساخت حساب با تلگرام':'ورود با تلگرام'}</button>
    {configFailed&&<p role="status">اتصال به تلگرام برقرار نشد. <button className="sw-text-button" onClick={()=>{setConfigFailed(false);setRetry(n=>n+1)}}>تلاش دوباره</button></p>}
    {(error||notice)&&<p role="alert">{error||notice}</p>}
  </section></main>;
}
