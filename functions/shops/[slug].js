export function onRequestGet({request,params}){
  const url=new URL(request.url);
  url.pathname='/store/'+encodeURIComponent(params.slug);
  return Response.redirect(url.href,301);
}
