export function onRequestGet({env}) {
  return Response.json({sitekey:'',captchaRequired:false, uploads:!!env.PAKAT_IMAGES, mapsKey:env.GOOGLE_MAPS_API_KEY||''},
    {headers:{'Cache-Control':'no-store'}});
}
