import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
const pin=L.divIcon({className:'pk-map-pin',html:'<i></i>',iconSize:[24,32],iconAnchor:[12,30]});
export function createRasterMap(host,{point,editable,onPick,onReady,onError}){
  const view=L.map(host,{scrollWheelZoom:false,maxBounds:[[-85,-180],[85,180]],maxBoundsViscosity:1})
    .setView(point?[point.latitude,point.longitude]:[34.1,66.2],point?15:6);
  let marker=null;
  let loaded=false;
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,noWrap:true,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
    .on('tileload',()=>{if(!loaded){loaded=true;onReady()}}).addTo(view);
  if(editable)view.on('click',e=>onPick(e.latlng.lat,e.latlng.lng));
  return {
    setPoint(p){
      if(!p){marker?.remove();marker=null;return}
      const xy=[p.latitude,p.longitude];
      if(marker){marker.setLatLng(xy);return}
      marker=L.marker(xy,{icon:pin,draggable:editable,title:'محل اعلان'}).addTo(view);
      if(editable)marker.on('dragend',e=>{const p=e.target.getLatLng();onPick(p.lat,p.lng)});
    },
    center(p,zoom=15){view.setView([p.latitude,p.longitude],zoom)},
    getCenter(){const p=view.getCenter();return {latitude:p.lat,longitude:p.lng}},
    resize(){view.invalidateSize()},
    destroy(){view.remove()}
  };
}
