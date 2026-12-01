import {useEffect,useRef,useState} from 'react';
import {createLocationRequest,locationMessage,normalizedPoint,validPoint} from './location.mjs';

export default function ListingMap({point,onChange,autoLocate=false}){
  const host=useRef(null),map=useRef(null),change=useRef(onChange),latest=useRef(point);
  change.current=onChange;latest.current=point;
  const [provider,setProvider]=useState('vector'),[ready,setReady]=useState(false),[tileError,setTileError]=useState(false);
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
      setMessage('موقعیت دریافت شد.'+(accuracy===null?'':' دقت تقریبی '+accuracy+' متر.')+' پیش از نشر، محل را بررسی کنید.');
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
    let alive=true,instance=null,loaded=false,timer;
    setReady(false);setTileError(false);
    const fail=()=>{if(!alive)return;setTileError(true);if(provider==='vector'&&!loaded)setProvider('raster')};
    const ok=()=>{if(!alive)return;loaded=true;clearTimeout(timer);setReady(true)};
    async function init(){
      try{
        const create=provider==='vector'?(await import('./vectorMap')).createVectorMap:(await import('./rasterMap')).createRasterMap;
        if(!alive)return;
        if(provider==='vector')timer=setTimeout(fail,12000);
        instance=create(host.current,{point:validPoint(latest.current)?latest.current:null,editable:!!change.current,
          onPick:pick,onReady:ok,onError:()=>{if(alive)setTileError(true)}});
        map.current=instance;instance.setPoint(validPoint(latest.current)?latest.current:null);
        if(pendingCenter.current){instance.center(pendingCenter.current.point,pendingCenter.current.zoom);pendingCenter.current=null}
      }catch{fail()}
    }
    void init();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>map.current?.resize()):null;
    observer?.observe(host.current);
    return ()=>{alive=false;clearTimeout(timer);observer?.disconnect();instance?.destroy();map.current=null;if(host.current)host.current.replaceChildren()};
  },[provider,retry]);
  useEffect(()=>{map.current?.setPoint(validPoint(point)?point:null)},[point]);
  return <div className="pk-map-box">
    <div className="pk-map" ref={host} aria-label="نقشهٔ محل اعلان" dir="ltr"/>
    {!ready&&<small role="status">در حال بارگیری نقشه…</small>}
    {tileError&&<small role="status">بخشی از نقشه بارگیری نشد. اتصال اینترنت را بررسی کنید.</small>}
    {provider==='raster'&&<small>نقشهٔ سازگار با دستگاه شما فعال است.</small>}
    {onChange&&<div className="pk-map-tools">
      <button type="button" disabled={locating} onClick={locate}>{locating?'در حال دریافت موقعیت…':'موقعیت فعلی من (GPS)'}</button>
      <button type="button" disabled={!ready} onClick={()=>{const p=map.current?.getCenter();if(p)pick(p.latitude,p.longitude)}}>انتخاب مرکز نقشه</button>
      {(point||locating)&&<button type="button" onClick={clear}>{point?'حذف موقعیت':'لغو دریافت موقعیت'}</button>}
    </div>}
    {tileError&&<button type="button" className="pk-outline" onClick={()=>provider==='vector'?setProvider('raster'):setRetry(n=>n+1)}>نقشهٔ جایگزین / تلاش دوباره</button>}
    {onChange&&<small>برای انتخاب دستی روی نقشه بزنید یا نشان محل را جابه‌جا کنید. روشن بودن GPS و اجازه مرورگر برای دریافت خودکار لازم است.</small>}
    {message&&<p role="status">{message}</p>}{validPoint(point)&&<small dir="ltr">{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</small>}
  </div>;
}
