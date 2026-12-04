import {useState,lazy} from 'react';
import {request} from './listings';
import {customerCredential} from '../src/lib/customerTransport';
import {navigate} from './routes.mjs';
const Admin=lazy(()=>import('./MarketAdmin'));
const reasons={fraud:'تقلب یا فریب',prohibited:'کالای ممنوع',misleading:'معلومات نادرست',duplicate:'اعلان تکراری',other:'سایر'};
export function ReportForm({id}){
 const [open,setOpen]=useState(false),[reason,setReason]=useState('fraud'),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function send(e){e.preventDefault();if(!customerCredential()){navigate('login');return}setBusy(true);setMessage('');try{await request({},{action:'report',id,reason,note});setOpen(false);setMessage('گزارش شما برای بررسی ثبت شد.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <section className="pk-market-tools"><button className="pk-outline" type="button" onClick={()=>setOpen(!open)}>گزارش اعلان</button>{open&&<form onSubmit={send}><label className="sw-field">دلیل<select value={reason} onChange={e=>setReason(e.target.value)}>{Object.entries(reasons).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="sw-field">توضیحات<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label><button disabled={busy} className="sw-primary">ارسال گزارش</button></form>}{message&&<p role="status">{message}</p>}</section>
}
const StoreStudio=lazy(()=>import('./StoreStudio'));
const PublicStore=lazy(()=>import('./StoreProfile').then(m=>({default:m.PublicStore})));
export function ShopPages({page,viewer,search=''}) {
  if(page==='my-shop')return <StoreStudio viewer={viewer} search={search}/>;
  if(page==='market-admin')return <Admin/>;
  return <PublicStore seller={page.startsWith('seller/')} slug={page.split('/')[1]} viewer={viewer} search={search}/>;
}
