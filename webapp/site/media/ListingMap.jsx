import {useEffect,useRef,useState} from 'react';
import {createLocationRequest,locationMessage,normalizedPoint,validPoint} from './location.mjs';
import {MapPin} from '../icons';

const googleUrl=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.latitude+','+p.longitude);
export default function ListingMap({point,onChange,autoLocate=false,mapsKey}){
  const host=useRef(null),map=useRef(null),change=useRef(onChange),latest=useRef(point);
  change.current=onChange;latest.current=point;
  const [key,setKey]=useState(mapsKey),[provider,setProvider]=useState('google'),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  const [locating,setLocating]=useState(false),[message,setMessage]=useState('');
  const [retry,setRetry]=useState(0);
  const gps=useRef(null),pendingCenter=useRef(null);
  if(!gps.current)gps.current=createLocationRequest(typeof navigator==='undefined'?null:navigator.geolocation);
  useEffect(()=>{
    if(mapsKey!==undefined){setKey(mapsKey);return}
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
    fetch('/api/gallery-config',{signal:controller.signal}).then(r=>r.ok?r.json():{}).then(c=>setKey(c.mapsKey||'')).catch(()=>{if(!controller.signal.aborted)setKey('')}).finally(()=>clearTimeout(timeout));
    return()=>{clearTimeout(timeout);controller.abort()};
  },[mapsKey]);
  function pick(latitude,longitude){
    const next=normalizedPoint(latitude,longitude);if(!next)return;
    gps.current.cancel();pendingCenter.current=null;setLocating(false);setMessage('');
    latest.current=next;change.current?.(next);
  }
  function locate(){
    if(!change.current)return;
    setLocating(true);setMessage('');
    gps.current.request((next,accuracy)=>{
      setLocating(false);latest.current=next;
      pendingCenter.current={point:next,zoom:accuracy!==null&&accuracy>1000?12:16};
      if(map.current){map.current.center(next,pendingCenter.current.zoom);pendingCenter.current=null}
      change.current?.(next);
      setMessage(accuracy!==null&&accuracy>1000?'موقعیت تقریبی است؛ در صورت نیاز اصلاح کنید.':'');
    },code=>{setLocating(false);setMessage(locationMessage(code))});
  }
  function clear(){
    gps.current.cancel();pendingCenter.current=null;setLocating(false);setMessage('');latest.current=null;change.current?.(null);
  }
  useEffect(()=>{
    if(autoLocate&&!latest.current&&change.current)locate();
    return()=>gps.current.cancel();
  },[autoLocate]);
  const showMap=provider==='alternative'||!!key;
  useEffect(()=>{
    if(!showMap||!host.current)return;
    let alive=true,instance=null,failedAttempt=false,timer;
    const container=host.current,element=document.createElement('div');
    element.style.cssText='width:100%;height:100%';container.replaceChildren(element);
    setReady(false);setFailed(false);
    const fail=()=>{if(!alive||failedAttempt)return;failedAttempt=true;clearTimeout(timer);setFailed(true);setReady(false)};
    const ok=()=>{if(!alive||failedAttempt)return;clearTimeout(timer);setReady(true)};
    async function init(){
      try{
        const create=provider==='google'?(await import('./googleMap')).createGoogleMap:(await import('./rasterMap')).createRasterMap;
        if(!alive)return;
        timer=setTimeout(fail,22000);
        instance=await create(element,{point:validPoint(latest.current)?latest.current:null,editable:!!change.current,key,onPick:pick,onReady:ok,onError:fail});
        if(!alive||failedAttempt){instance.destroy();instance=null;return}
        map.current=instance;instance.setPoint(validPoint(latest.current)?latest.current:null);
        if(pendingCenter.current){instance.center(pendingCenter.current.point,pendingCenter.current.zoom);pendingCenter.current=null}
      }catch{fail()}
    }
    void init();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>map.current?.resize()):null;
    observer?.observe(element);
    return()=>{alive=false;clearTimeout(timer);observer?.disconnect();instance?.destroy();map.current=null;element.remove()};
  },[provider,key,showMap,retry]);
  useEffect(()=>{map.current?.setPoint(validPoint(point)?point:null)},[point]);
  return <div className="pk-map-box">
    {showMap&&<div className="pk-map" ref={host} aria-label="نقشهٔ محل فروش" dir="ltr" hidden={failed}/>}
    {showMap&&!ready&&!failed&&<small role="status">در حال بارگیری نقشه…</small>}
    {(!showMap||failed)&&<div className="pk-location-summary">
      <MapPin size={24}/><span>{validPoint(point)?'موقعیت انتخاب شد':locating?'در حال دریافت موقعیت…':'محل فروش را مشخص کنید'}</span>
      {validPoint(point)&&<a href={googleUrl(point)} target="_blank" rel="noopener noreferrer">Google Maps ↗</a>}
    </div>}
    {onChange&&<div className="pk-map-tools pk-location-actions">
      <button type="button" disabled={locating} onClick={locate}>{locating?'دریافت موقعیت…':'موقعیت فعلی من'}</button>
      {(point||locating)&&<button className="pk-location-remove" type="button" onClick={clear}>{point?'حذف موقعیت':'لغو'}</button>}
      {(!showMap||failed)&&provider!=='alternative'&&<button type="button" onClick={()=>setProvider('alternative')}>انتخاب دستی (نقشهٔ جایگزین)</button>}
      {failed&&provider==='alternative'&&<button type="button" onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button>}
      {failed&&provider==='google'&&!!key&&<button type="button" onClick={()=>setRetry(n=>n+1)}>تلاش دوباره</button>}
    </div>}
    {onChange&&!message&&ready&&<small>{point?'برای تغییر، نشان را جابه‌جا کنید.':'محل فروش را روی نقشه بزنید.'}</small>}
    {message&&<small role="status">{message}</small>}
  </div>;
}
