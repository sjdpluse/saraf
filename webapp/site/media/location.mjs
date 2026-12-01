// Coordinates are only published as part of an explicit listing save.
export function validPoint(point){
  return !!point&&Number.isFinite(point.latitude)&&Number.isFinite(point.longitude)&&Math.abs(point.latitude)<=90&&Math.abs(point.longitude)<=180;
}
export function normalizedPoint(latitude,longitude){
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90)return null;
  return {latitude:+latitude.toFixed(6),longitude:+((((longitude+180)%360)+360)%360-180).toFixed(6)};
}
export function locationMessage(code){
  return code===1?'اجازه دسترسی به موقعیت داده نشد. در تنظیمات مرورگر اجازه بدهید یا محل را دستی انتخاب کنید.':
    'موقعیت پیدا نشد. GPS / Location موبایل را روشن کنید و دوباره تلاش کنید یا محل را دستی انتخاب کنید.';
}
// Ignore stale GPS callbacks after a manual pick, removal or unmount.
export function createLocationRequest(geo){
  let token=0;
  return {
    cancel(){token++},
    request(onSuccess,onError){
      const current=++token;
      const fail=code=>{if(current===token){token++;onError(code)}};
      if(!geo){fail(2);return}
      try{geo.getCurrentPosition(result=>{
        if(current!==token)return;
        const {latitude,longitude,accuracy}=result.coords;
        if(!validPoint({latitude,longitude})){fail(2);return}
        token++;onSuccess(normalizedPoint(latitude,longitude),Number.isFinite(accuracy)?Math.max(0,Math.round(accuracy)):null);
      },error=>fail(error.code),{enableHighAccuracy:true,timeout:15000,maximumAge:0})}
      catch{fail(2)}
    }
  };
}
