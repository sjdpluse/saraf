import {useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const pin=L.divIcon({className:'pk-map-pin',html:'<i></i>',iconSize:[24,32],iconAnchor:[12,30]});
export default function ListingMap({point,onChange}){
  const host=useRef(null),map=useRef(null),marker=useRef(null),change=useRef(onChange);
  const [tileError,setTileError]=useState(false),[locating,setLocating]=useState(false),[locationMessage,setLocationMessage]=useState('');
  const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
  function locate(){if(!navigator.geolocation){setLocationMessage('GPS در این مرورگر در دسترس نیست. محل را روی نقشه انتخاب کنید.');return}setLocating(true);setLocationMessage('');navigator.geolocation.getCurrentPosition(p=>{if(!alive.current||!map.current)return;setLocating(false);const {latitude,longitude,accuracy}=p.coords;map.current.setView([latitude,longitude],Math.min(18,accuracy>1000?12:16));choose(L.latLng(latitude,longitude));setLocationMessage('موقعیت دریافت شد. دقت تقریبی '+Math.round(accuracy)+' متر؛ محل را قبل از نشر بررسی کنید.')},e=>{if(!alive.current)return;setLocating(false);setLocationMessage(e.code===1?'اجازهٔ GPS داده نشد. محل را دستی انتخاب کنید.':'موقعیت پیدا نشد. دوباره تلاش کنید یا محل را دستی انتخاب کنید.')},{enableHighAccuracy:true,timeout:15000,maximumAge:0})}
  const initial=useRef(point);
  change.current=onChange;
  function choose(latlng){
    change.current?.({latitude:+latlng.lat.toFixed(6),longitude:+latlng.wrap().lng.toFixed(6)});
  }
  useEffect(()=>{
    const start=initial.current;
    const view=L.map(host.current,{scrollWheelZoom:false,maxBounds:[[-85,-180],[85,180]],maxBoundsViscosity:1})
      .setView(start?[start.latitude,start.longitude]:[34.1,66.2],start?15:6);
    map.current=view;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,noWrap:true,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
      .on('tileerror',()=>setTileError(true)).addTo(view);
    if(change.current)view.on('click',e=>choose(e.latlng));
    const observer=new ResizeObserver(()=>view.invalidateSize());observer.observe(host.current);
    return ()=>{observer.disconnect();view.remove();map.current=null;marker.current=null};
  },[]);
  useEffect(()=>{
    const view=map.current;
    if(!view)return;
    if(!point){marker.current?.remove();marker.current=null;return}
    const xy=[point.latitude,point.longitude];
    if(marker.current){marker.current.setLatLng(xy);return}
    marker.current=L.marker(xy,{icon:pin,draggable:!!change.current,title:'محل اعلان'})
      .on('dragend',e=>choose(e.target.getLatLng())).addTo(view);
  },[point]);
  return <div className="pk-map-box"><div className="pk-map" ref={host} aria-label="نقشهٔ محل اعلان" dir="ltr"/>
    {tileError&&<small role="status">بخشی از نقشه بارگیری نشد. اتصال اینترنت را بررسی کنید.</small>}
    {onChange&&<div className="pk-map-tools"><button type="button" disabled={locating} onClick={locate}>{locating?'در حال دریافت موقعیت…':'موقعیت فعلی من (GPS)'}</button><button type="button" onClick={()=>choose(map.current.getCenter())}>انتخاب مرکز نقشه</button>
      {point&&<button type="button" onClick={()=>onChange(null)}>حذف موقعیت</button>}</div>}
    {locationMessage&&<p role="status">{locationMessage}</p>}{point&&<small dir="ltr">{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</small>}
  </div>;
}
