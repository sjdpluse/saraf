import {useEffect,useRef,useState} from 'react';
import {preparePhoto} from './photos';

export default function PhotoPicker({items,onChange,enabled,locked,onBusy,onError}){
  const input=useRef(null),alive=useRef(true),processing=useRef(false),owned=useRef(new Set());
  const [progress,setProgress]=useState(''),[drag,setDrag]=useState(false);
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;for(const url of owned.current)URL.revokeObjectURL(url)}},[]);
  async function choose(files){
    if(locked||processing.current||!enabled||!files.length)return;
    if(items.length+files.length>8){onError('حداکثر 8 عکس می‌توانید انتخاب کنید. '+(8-items.length)+' جای خالی دارید.');return}
    processing.current=true;onBusy(true);onError('');
    const added=[];
    try{
      for(const [i,file] of Array.from(files).entries()){
        setProgress('آماده‌سازی عکس '+(i+1)+' از '+files.length);
        const next=await preparePhoto(file);
        if(!alive.current){URL.revokeObjectURL(next.preview);return}
        owned.current.add(next.preview);added.push(next);
      }
      onChange([...items,...added]);
    }catch(e){
      for(const item of added){URL.revokeObjectURL(item.preview);owned.current.delete(item.preview)}
      if(alive.current)onError(e.message);
    }finally{processing.current=false;if(alive.current){setProgress('');onBusy(false)}}
  }
  function remove(item){
    if(owned.current.delete(item.preview))URL.revokeObjectURL(item.preview);
    onChange(items.filter(x=>x.key!==item.key));
  }
  function move(i,by){const next=items.slice();[next[i],next[i+by]]=[next[i+by],next[i]];onChange(next)}
  return <section className="pk-picker" aria-label="عکس‌های اعلان">
    <div className="pk-photo-heading"><h2>عکس‌های اعلان</h2><small>{items.length} از 8</small></div>
    {items.length>0&&<ol className="pk-photo-grid">{items.map((item,i)=><li key={item.key}>
      <div className="pk-preview"><img src={item.preview} alt={'عکس '+(i+1)}/>{i===0&&<span>عکس اصلی</span>}</div>
      <div className="pk-image-tools">
        <button type="button" disabled={locked||i===0} onClick={()=>move(i,-1)} aria-label={'جابه‌جایی عکس '+(i+1)+' به قبل'}>→</button>
        <button type="button" disabled={locked||i===items.length-1} onClick={()=>move(i,1)} aria-label={'جابه‌جایی عکس '+(i+1)+' به بعد'}>←</button>
        <button type="button" disabled={locked} onClick={()=>remove(item)} aria-label={'حذف عکس '+(i+1)}>حذف</button>
      </div></li>)}</ol>}
    {items.length<8&&<div className="pk-photo-drop" data-drag={drag} onDragOver={e=>{e.preventDefault();if(enabled&&!locked)setDrag(true)}}
      onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);void choose(e.dataTransfer.files)}}>
      <input ref={input} hidden type="file" multiple accept="image/*,.heic,.heif,.hif" onChange={e=>{const files=Array.from(e.target.files);e.target.value='';void choose(files)}}/>
      <button type="button" disabled={!enabled||locked} onClick={()=>input.current.click()}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M14 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M16 5h7m-3.5-3.5v7M3 17l5-5 4 4 3-3 6 6"/><circle cx="8" cy="8.5" r="1"/>
        </svg> انتخاب عکس‌ها</button>
      <small>{enabled?'عکس‌ها را انتخاب کنید یا این‌جا بکشید. حداکثر 15 مگابایت برای هر عکس.':
        enabled===false?'بارگذاری عکس فعلاً در دسترس نیست. ثبت اعلان بدون عکس فعال است.':'در حال بررسی دسترسی به بارگذاری…'}</small>
    </div>}
    {progress&&<small role="status">{progress}</small>}
  </section>;
}
