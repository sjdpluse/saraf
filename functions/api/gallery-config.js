export function onRequestGet({env}) {
  return Response.json({sitekey:env.TURNSTILE_SITE_KEY||'', uploads:!!env.PAKAT_IMAGES},
    {headers:{'Cache-Control':'no-store'}});
}
