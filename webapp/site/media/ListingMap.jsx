import {useEffect,useRef,useState} from 'react';
import {createLocationRequest,locationMessage,normalizedPoint,validPoint} from './location.mjs';

export default function ListingMap({point,onChange,autoLocate=false}){
  const host=useRef(null),map=useRef(null),change=useRef(onChange),latest=useRef(point);
  change.current=onChange;latest.current=point;
  const [provider,setProvider]=useState('auto'),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  const [locating,setLocating]=useState(false),[message,setMessage]=useState('');
  const [retry,setRetry]=useState(0);
  const gps=useRef(null),pendingCenter=useRef(null);
  if(!gps.current)gps.current=createLocationRequest(typeof navigator==='undefined'?null:navigator.geolocation);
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
      setMessage(accuracy!==null&&accuracy>1000?'موقعیت تقریبی است؛ روی نقشه اصلاح کنید.':'');
    },code=>{setLocating(false);setMessage(locationMessage(code))});
  }
  function clear(){
    gps.current.cancel();pendingCenter.current=null;setLocating(false);setMessage('');latest.current=null;change.current?.(null);
  }
  useEffect(()=>{
    if(autoLocate&&!latest.current&&change.current)locate();
    return ()=>gps.current.cancel();
  },[autoLocate]);
  useEffect(()=>{
    let alive=true,instance=null,loaded=false,timer,attempt='auto';
    const container=host.current,element=document.createElement('div'),controller=new AbortController();
    element.style.cssText='width:100%;height:100%';container.replaceChildren(element);
    setReady(false);setFailed(false);
    function fallback(){
      if(!alive)return;
      clearTimeout(timer);
      if(attempt==='google'){setProvider('vector');return}
      if(attempt==='vector'){setProvider('raster');return}
      setFailed(true);
    }
    const ok=()=>{if(!alive)return;loaded=true;clearTimeout(timer);setReady(true);setFailed(false)};
    async function init(){
      try{
        let key='';
        if(provider==='auto'){
          const timeout=setTimeout(()=>controller.abort(),5000);
          try{const response=await fetch('/api/gallery-config',{signal:controller.signal});if(response.ok)key=(await response.json()).mapsKey||''}catch{}finally{clearTimeout(timeout)}
          if(!alive)return;
          attempt=key?'google':'vector';
        }else attempt=provider;
        const opts={point:validPoint(latest.current)?latest.current:null,editable:!!change.current,
          onPick:pick,onReady:ok,onError:()=>{if(alive&&!loaded&&attempt==='google')fallback()},key};
        const create=attempt==='google'?(await import('./googleMap')).createGoogleMap:attempt==='vector'?(await import('./vectorMap')).createVectorMap:(await import('./rasterMap')).createRasterMap;
        if(!alive)return;
        timer=setTimeout(fallback,attempt==='google'?22000:12000);
        instance=await create(element,opts);
        if(!alive){instance.destroy();return}
        map.current=instance;instance.setPoint(validPoint(latest.current)?latest.current:null);
        if(pendingCenter.current){instance.center(pendingCenter.current.point,pendingCenter.current.zoom);pendingCenter.current=null}
      }catch{fallback()}
    }
    void init();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>map.current?.resize()):null;
    observer?.observe(element);
    return ()=>{alive=false;controller.abort();clearTimeout(timer);observer?.disconnect();instance?.destroy();map.current=null;element.remove()};
  },[provider,retry]);
  useEffect(()=>{map.current?.setPoint(validPoint(point)?point:null)},[point]);
  return <div className="pk-map-box">
    <div className="pk-map" ref={host} aria-label="نقشهٔ محل فروش" dir="ltr"/>
    {!ready&&!failed&&<small role="status">در حال بارگیری…</small>}
    {failed&&<button type="button" className="pk-outline" onClick={()=>{setProvider('auto');setRetry(n=>n+1)}}>بارگیری دوبارهٔ نقشه</button>}
    {onChange&&<div className="pk-map-tools pk-location-actions">
      <button type="button" disabled={locating} onClick={locate}>{locating?'دریافت موقعیت…':'موقعیت فعلی من'}</button>
      {(point||locating)&&<button className="pk-location-remove" type="button" onClick={clear}>{point?'حذف موقعیت':'لغو'}</button>}
    </div>}
    {onChange&&!message&&ready&&<small>{point?'برای تغییر، نشان را جابه‌جا کنید.':'محل فروش را روی نقشه بزنید.'}</small>}
    {message&&<small role="status">{message}</small>}
  </div>;
}
