import {useState} from 'react';
import {request} from './listings';
export default function PrivateNote({id}){
 const [open,setOpen]=useState(false),[note,setNote]=useState(''),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function edit(){setOpen(true);setBusy(true);setMessage('');try{const r=await request({},{action:'note-read',id});setNote(r.note);setReady(true)}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 async function save(e,value){e.preventDefault();setBusy(true);try{const r=await request({},{action:'note-save',id,note:value});setNote(r.note);setOpen(false);setMessage(r.note?'یادداشت ذخیره شد.':'یادداشت برداشته شد.')}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <section className="pk-market-tools"><button className="pk-outline" disabled={busy} onClick={()=>open&&ready?setOpen(false):edit()}>{open&&ready?'بستن یادداشت':'یادداشت خصوصی من'}</button>{open&&ready&&<form onSubmit={e=>save(e,note)}><label className="sw-field">فقط خودتان این یادداشت را می‌بینید<textarea maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label><button disabled={busy} className="sw-primary">ذخیرهٔ یادداشت</button>{note&&<button type="button" disabled={busy} onClick={e=>save(e,'')}>پاک کردن یادداشت</button>}</form>}{message&&<p role="status">{message}</p>}</section>;
}
