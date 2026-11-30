import {useState} from 'react';
import {galleryOf,mediaUrl} from './photos';
export default function Gallery({ad}){
  const photos=galleryOf(ad),[index,setIndex]=useState(0);
  if(!photos.length)return null;
  return <section className="pk-gallery" aria-label="گالری عکس اعلان">
    <img className="ad-hero-photo" src={mediaUrl(ad.id,photos[index])} width="640" height="480"
      decoding="async" alt={ad.title+'، عکس '+(index+1)}/>
    {photos.length>1&&<div className="pk-gallery-rail">{photos.map((photo,i)=><button type="button" key={photo} aria-pressed={i===index}
      aria-label={'نمایش عکس '+(i+1)} onClick={()=>setIndex(i)}><img alt="" src={mediaUrl(ad.id,photo,'thumb')}
      width="64" height="64" loading="lazy" decoding="async"/></button>)}</div>}
  </section>;
}
