import {Map,Marker,NavigationControl,setWorkerUrl} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);
export const MAP_STYLE='https://tiles.openfreemap.org/styles/liberty';
export function createVectorMap(host,{point,editable,onPick,onReady,onError}){
  const map=new Map({container:host,style:MAP_STYLE,center:point?[point.longitude,point.latitude]:[66.2,34.1],
    zoom:point?15:5.5,maxZoom:19,renderWorldCopies:false,scrollZoom:false,dragRotate:false,pitchWithRotate:false});
  let marker=null;
  map.addControl(new NavigationControl({showCompass:false}),'top-right');
  map.on('load',onReady);
  map.on('error',onError);
  if(editable)map.on('click',event=>onPick(event.lngLat.lat,event.lngLat.lng));
  return {
    setPoint(p){
      if(!p){marker?.remove();marker=null;return}
      if(!marker){
        marker=new Marker({color:'#EA3815',draggable:editable}).setLngLat([p.longitude,p.latitude]).addTo(map);
        if(editable)marker.on('dragend',()=>{const xy=marker.getLngLat();onPick(xy.lat,xy.lng)});
      }else marker.setLngLat([p.longitude,p.latitude]);
    },
    center(p,zoom=15){map.jumpTo({center:[p.longitude,p.latitude],zoom})},
    getCenter(){const p=map.getCenter();return {latitude:p.lat,longitude:p.lng}},
    resize(){map.resize()},
    destroy(){marker?.remove();map.remove()}
  };
}
