import {useEffect,useState} from 'react';
import {galleryOf,mediaUrl} from './photos';
export default function Gallery({ad}){
  const photos=galleryOf(ad),[index,setIndex]=useState(0),[failed,setFailed]=useState(false);
  const total=photos.length,current=Math.min(index,Math.max(0,total-1));
  useEffect(()=>setFailed(false),[ad.id,current]);
  function step(n){setIndex(i=>(i+n+total)%total)}
  if(!total)return <div className="pk-gallery-empty"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.8"/><path d="m3 17 5-5 4 4 4-5 5 6"/></svg><small>بدون عکس</small></div>;
  return <section className="pk-gallery" aria-label="گالری عکس اعلان" onKeyDown={e=>{if(total>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?1:-1)}}}>
    <div className="pk-gallery-stage">
      {failed?<div className="pk-gallery-empty"><small>عکس بارگیری نشد.</small><button className="pk-outline" type="button" onClick={()=>setFailed(false)}>تلاش دوباره</button></div>:<img key={photos[current]} className="ad-hero-photo" src={mediaUrl(ad.id,photos[current])} width="640" height="480" decoding="async" fetchPriority="high" onError={()=>setFailed(true)} alt={ad.title+'، عکس '+(current+1)}/>}
      {total>1&&<><button className="pk-gallery-arrow pk-gallery-prev" type="button" onClick={()=>step(-1)} aria-label="عکس قبلی">‹</button><button className="pk-gallery-arrow pk-gallery-next" type="button" onClick={()=>step(1)} aria-label="عکس بعدی">›</button><span className="pk-gallery-count" dir="ltr" aria-live="polite">{current+1} / {total}</span></>}
    </div>
    {total>1&&<div className="pk-gallery-rail">{photos.map((photo,i)=><button type="button" key={photo} aria-pressed={i===current} aria-label={'نمایش عکس '+(i+1)} onClick={()=>setIndex(i)}><img alt="" src={mediaUrl(ad.id,photo,'thumb')} width="68" height="68" loading="lazy" decoding="async"/></button>)}</div>}
  </section>;
}
