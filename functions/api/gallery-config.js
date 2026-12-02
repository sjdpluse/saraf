export function onRequestGet({env}) {
  return Response.json({sitekey:env.TURNSTILE_SITE_KEY||'',captchaRequired:false, uploads:!!env.PAKAT_IMAGES, mapsKey:env.GOOGLE_MAPS_API_KEY||''},
    {headers:{'Cache-Control':'no-store'}});
}
