import {useEffect,useState} from 'react';
import {TelegramLogo,UserCircle} from './icons';
import MarketNav from './MarketNav';
import {emailLogin} from './account';
import {prepareTelegramLogin,signIn} from './login';

export default function AccountGate({page,onLogin,notice}) {
  const [register,setRegister]=useState(page==='register');
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [busy,setBusy]=useState(''),[error,setError]=useState('');
  const [telegramLogin,setTelegramLogin]=useState(null),[retry,setRetry]=useState(0);
  const [configFailed,setConfigFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    prepareTelegramLogin().then(login=>{if(active)setTelegramLogin(login)}).catch(()=>{if(active)setConfigFailed(true)});
    return ()=>{active=false};
  },[retry]);
  function select(next){setError('');setPassword('');setRegister(next)}
  async function submit(method){
    if(busy)return;
    setBusy(method);setError('');
    try {onLogin(await (method==='telegram'?signIn(telegramLogin):emailLogin(email,password,register)))}
    catch(e){if(method==='telegram'){setTelegramLogin(null);setConfigFailed(false);setRetry(n=>n+1)} setError(e.name==='TypeError'||e.name==='TimeoutError'?'اتصال برقرار نشد. دوباره تلاش کنید.':e.message)}
    finally{setBusy('')}
  }
  const title=page==='ad-new'?'ثبت اعلان':page==='my-ads'?'اعلانات من':page==='buy'?'خرید تتر':page==='sell'?'فروش تتر':'حساب پاکت';
  const trade=page==='buy'||page==='sell';
  const content=<main className="sw-wrap sw-gate"><section className="sw-services">
    <UserCircle size={40}/><h1>{title}</h1>
    <div className="sw-segments">{[[false,'ورود'],[true,'ساخت حساب']].map(([value,label])=>
      <button key={label} disabled={!!busy} onClick={()=>select(value)} aria-pressed={register===value}>{label}</button>)}</div>
    <button className="sw-telegram" disabled={!!busy||!telegramLogin} onClick={()=>submit('telegram')}><TelegramLogo size={20}/>{busy==='telegram'?'در انتظار تأیید تلگرام…':register?'ساخت حساب با تلگرام':'ورود با تلگرام'}</button>
    {configFailed&&<p role="status">اتصال به تلگرام برقرار نشد. <button className="sw-text-button" onClick={()=>{setConfigFailed(false);setRetry(n=>n+1)}}>تلاش دوباره</button></p>}
    <details className="pk-email-method" open={configFailed||undefined}><summary>ادامه با ایمیل</summary>
    <form className="sw-login-form" onSubmit={e=>{e.preventDefault();void submit('email')}}>
      <label className="sw-field">ایمیل<input type="email" dir="ltr" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <label className="sw-field">رمز عبور<input type="password" dir="ltr" autoComplete={register?'new-password':'current-password'} required minLength={register?8:1} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      {register&&<small>رمز عبور باید دست‌کم 8 نویسه داشته باشد.</small>}
      <button className="sw-primary" disabled={!!busy}>{busy==='email'?'لطفاً منتظر بمانید…':register?'ساخت حساب با ایمیل':'ورود با ایمیل'}</button>
    </form></details>
    {(error||notice)&&<p role="alert">{error||notice}</p>}
  </section></main>;
  return trade?<div className="sw-wrap pk-finance-market pk-trade-gate"><MarketNav page={page}/><nav className="pk-gate-sides" aria-label="نوع معامله"><a href="/buy" aria-current={page==='buy'?'page':undefined}>خرید تتر</a><a href="/sell" aria-current={page==='sell'?'page':undefined}>فروش تتر</a></nav>{content}</div>:content;
}
