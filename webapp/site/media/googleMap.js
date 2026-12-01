// Maps JavaScript API, loaded only when a map is opened and configured.
// This browser key must be restricted to the site's HTTP referrers and Maps JS API.
let loading;
export function loadGoogleMaps(key){
  if(!key)return Promise.reject(Error('MAPS_NOT_CONFIGURED'));
  if(loading)return loading;
  loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const callback='__pakatGoogleMapsReady';
    const previousAuth=window.gm_authFailure;
    let settled=false;
    const finish=error=>{
      if(settled)return;settled=true;clearTimeout(timer);
      delete window[callback];
      if(error){script.remove();window.gm_authFailure=previousAuth;reject(error)}
      else resolve(window.google.maps);
    };
    window[callback]=()=>window.google?.maps?.Map?finish():finish(Error('MAPS_UNAVAILABLE'));
    window.gm_authFailure=()=>{finish(Error('MAPS_AUTH'));if(typeof previousAuth==='function')previousAuth()};
    const timer=setTimeout(()=>finish(Error('MAPS_TIMEOUT')),12000);
    script.async=true;
    script.src='https://maps.googleapis.com/maps/api/js?'+new URLSearchParams({key,v:'quarterly',loading:'async',callback,language:'fa',region:'AF'});
    script.onerror=()=>finish(Error('MAPS_NETWORK'));
    document.head.appendChild(script);
  }).catch(e=>{loading=undefined;throw e});
  return loading;
}
export async function createGoogleMap(host,{key,point,editable,onPick,onReady,onError}){
  const maps=await loadGoogleMaps(key);
  const xy=p=>({lat:p.latitude,lng:p.longitude});
  const map=new maps.Map(host,{center:point?xy(point):{lat:34.1,lng:66.2},zoom:point?15:6,
    gestureHandling:'cooperative',streetViewControl:false,mapTypeControl:false,fullscreenControl:false,
    clickableIcons:false,zoomControl:true});
  let marker=null,drag=null,alive=true;
  const previousAuth=window.gm_authFailure;
  const authFailure=()=>{if(alive)onError(Error('MAPS_AUTH'));};
  window.gm_authFailure=authFailure;
  const click=editable?map.addListener('click',e=>{if(e.latLng)onPick(e.latLng.lat(),e.latLng.lng())}):null;
  const idle=maps.event.addListenerOnce(map,'idle',()=>{if(alive)onReady()});
  return {
    setPoint(p){
      if(!p){drag?.remove();drag=null;marker?.setMap(null);marker=null;return}
      if(!marker){
        marker=new maps.Marker({map,position:xy(p),draggable:editable,title:'محل فروش'});
        if(editable)drag=marker.addListener('dragend',e=>{if(e.latLng)onPick(e.latLng.lat(),e.latLng.lng())});
      }else marker.setPosition(xy(p));
    },
    center(p,zoom=15){map.setCenter(xy(p));map.setZoom(zoom)},
    resize(){maps.event.trigger(map,'resize')},
    destroy(){alive=false;click?.remove();idle?.remove();drag?.remove();marker?.setMap(null);maps.event.clearInstanceListeners(map);if(window.gm_authFailure===authFailure)window.gm_authFailure=previousAuth;host.replaceChildren()}
  };
}
