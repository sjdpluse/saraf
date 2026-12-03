import {useEffect,useState} from 'react';
import {customerCredential} from '../src/lib/customerTransport';
import {openPhoto} from './media/imageDecoder.mjs';
import {apiError} from './listings';
import {storeImage} from './StoreProfile';
const presets={avatar:{width:384,height:384,limit:100000},cover:{width:1440,height:420,limit:320000}};
async function cropWebP(file,kind){
  const photo=await openPhoto(file);
  try{
    const {width,height,limit}=presets[kind],img=photo.image,w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
    const scale=Math.min(w/width,h/height),sw=width*scale,sh=height*scale;
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    canvas.getContext('2d').drawImage(img,(w-sw)/2,(h-sh)/2,sw,sh,0,0,width,height);
    for(const quality of [.86,.74,.58,.4]){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
      if(blob?.type==='image/webp'&&blob.size<=limit)return blob;
    }
    throw Error('عکس کوچک‌تری انتخاب کنید.');
  }finally{photo.close()}
}
function ImageField({kind,shop,onChange}){
  const [blob,setBlob]=useState(null),[preview,setPreview]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  useEffect(()=>{if(!blob){setPreview('');return}const url=URL.createObjectURL(blob);setPreview(url);return()=>URL.revokeObjectURL(url)},[blob]);
  const current=storeImage(shop,kind),label=kind==='avatar'?'تصویر پروفایل':'کاور فروشگاه';
  async function choose(file){
    if(!file)return;setBusy(true);setMessage('');
    try{setBlob(await cropWebP(file,kind))}catch(e){setMessage(e.message)}finally{setBusy(false)}
  }
  async function save(remove=false){
    setBusy(true);setMessage('');
    try{
      const q=new URLSearchParams({kind,previous:shop[kind+'_id']||'',remove:remove?'1':'0'});
      const r=await fetch('/api/store-image?'+q,{method:'POST',headers:{Authorization:'Bearer '+customerCredential(),'Content-Type':'image/webp'},body:remove?null:blob});
      if(!r.ok)throw Error(await apiError(r)||'تصویر ذخیره نشد. دوباره تلاش کنید.');
      const {id}=await r.json();onChange({[kind+'_id']:id});setBlob(null);setMessage(remove?'تصویر برداشته شد.':'تصویر نشر شد.');
    }catch(e){setMessage(e.message)}finally{setBusy(false)}
  }
  return <section className={'st-image st-'+kind+'-edit'}><h3>{label}</h3><div className="st-image-preview">{(preview||current)?<img alt={label} src={preview||current}/>:<span>{kind==='avatar'?'لوگو یا عکس مربعی':'عکس افقی از فروشگاه یا محصولات'}</span>}</div>
    <label className="st-file">انتخاب عکس<input type="file" accept="image/*,.heic,.heif" disabled={busy} onChange={e=>{void choose(e.target.files?.[0]);e.target.value=''}}/></label>
    {blob&&<><button disabled={busy} onClick={()=>save()}>نشر تصویر</button><button disabled={busy} onClick={()=>setBlob(null)}>انصراف</button></>}
    {current&&!blob&&<button disabled={busy} onClick={()=>save(true)}>برداشتن تصویر</button>}{busy&&<small role="status">در حال آماده‌سازی…</small>}{message&&<small role="status">{message}</small>}
  </section>;
}
export default function StoreImages(props){return <div className="st-images">{['avatar','cover'].map(kind=><ImageField key={kind} kind={kind} {...props}/>)}</div>}
