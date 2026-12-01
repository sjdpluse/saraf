const endpoint='https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website/listings';
import {IMAGE_LIMITS,MAX_IMAGES,MAX_GALLERY_REQUEST as maxRequest} from '../../webapp/site/media/imagePolicy.mjs';
const failure=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

async function boundedForm(request){
  if(!request.headers.get('Content-Type')?.startsWith('multipart/form-data;')||!request.body)throw Error();
  const reader=request.body.getReader(),parts=[];let size=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>maxRequest){await reader.cancel();throw Error()}
    parts.push(value);
  }
  return new Response(new Blob(parts),{headers:{'Content-Type':request.headers.get('Content-Type')}}).formData();
}

// Only static WebP bitstreams produced by canvas are accepted. Verify the RIFF
// framing and dimensions before allocating any R2 keys or trusting a MIME label.
export async function imagePart(file,maxBytes,maxSide){
  if(!file||file.type!=='image/webp'||!file.size||file.size>maxBytes)throw Error();
  const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer);
  const tag=(n)=>String.fromCharCode(...bytes.subarray(n,n+4));
  if(bytes.length<30||tag(0)!=='RIFF'||tag(8)!=='WEBP'||v.getUint32(4,true)!==bytes.length-8)throw Error();
  let dimensions=false;
  for(let i=12;i<bytes.length;){
    const type=tag(i),n=v.getUint32(i+4,true),p=i+8,end=p+n+(n%2);
    if(end>bytes.length||!['VP8 ','VP8L','VP8X','ALPH','ICCP'].includes(type))throw Error();
    let w=0,h=0;
    if(type==='VP8 '){
      if(dimensions||n<10||bytes[p+3]!==157||bytes[p+4]!==1||bytes[p+5]!==42)throw Error();
      w=v.getUint16(p+6,true)&16383;h=v.getUint16(p+8,true)&16383;dimensions=true;
    }else if(type==='VP8L'){
      if(dimensions||n<5||bytes[p]!==47)throw Error();
      const d=v.getUint32(p+1,true);w=(d&16383)+1;h=((d>>>14)&16383)+1;dimensions=true;
    }else if(type==='VP8X'){
      if(n!==10||(bytes[p]&2))throw Error();
      w=1+bytes[p+4]+256*bytes[p+5]+65536*bytes[p+6];h=1+bytes[p+7]+256*bytes[p+8]+65536*bytes[p+9];
    }
    if(w>maxSide||h>maxSide||((type==='VP8 '||type==='VP8L')&&(!w||!h)))throw Error();
    i=end;
  }
  if(!dimensions)throw Error();
  return bytes;
}

async function collect(bucket,api){
  const pending=await api({action:'garbage'});
  if(!pending.ok)return;
  const rows=await pending.json();
  if(!rows.length)return;
  await bucket.delete(rows.flatMap(({id,listing_id})=>['thumb','display'].map(v=>listing_id+'/'+id+'/'+v+'.webp')));
  await api({action:'collected',ids:rows.map(x=>x.id)});
}

// Never forward the session or gate header to a redirect destination.
async function listingRequest(auth,gate,body){
  try{
    const response=await fetch(endpoint,{method:'POST',redirect:'manual',
      headers:{Authorization:auth,'X-Pakat-Gate':gate,'Content-Type':'application/json'},
      body:JSON.stringify(body)});
    if(response.status>=300&&response.status<400)return failure('LISTING_SERVICE',502);
    return response;
  }catch{return failure('LISTING_SERVICE',502)}
}

export async function onRequestPost({request,env,waitUntil}){
  const origin=new URL(request.url).origin,auth=request.headers.get('Authorization')||'';
  if(request.headers.get('Origin')!==origin)return failure('ORIGIN',403);
  if(!/^Bearer [\w.-]{1,8192}$/.test(auth))return failure('AUTH',401);
  if(!env.TURNSTILE_SECRET||!env.PAKAT_MEDIA_GATE)return failure('SERVICE',503);
  if(Number(request.headers.get('Content-Length'))>maxRequest)return failure('SIZE',413);
  const form=await boundedForm(request).catch(()=>null);
  if(!form)return failure('UPLOAD',400);
  let meta;
  try{meta=JSON.parse(form.get('listing'))}catch{return failure('FIELDS',400)}
  if(!meta||!uuid.test(meta.id)||!uuid.test(meta.mutation)||!['create','edit','remove'].includes(meta.operation)||
    !Array.isArray(meta.order)||meta.order.length>MAX_IMAGES||new Set(meta.order).size!==meta.order.length)return failure('FIELDS',400);
  const order=meta.order,newKeys=order.filter(k=>typeof k==='string'&&/^new-[0-7]$/.test(k));
  if(!order.every(k=>typeof k==='string'&&(k==='legacy'||uuid.test(k)||newKeys.includes(k))))return failure('FIELDS',400);
  if(newKeys.length&&!env.PAKAT_IMAGES)return failure('STORAGE',503);
  const token=form.get('challenge');
  if(typeof token!=='string'||!token||token.length>2048)return failure('CHALLENGE',403);
  let verified;
  try{
    const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',
      body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token,remoteip:request.headers.get('CF-Connecting-IP')||''})});
    if(!verify.ok)return failure('VERIFY_SERVICE',503);
    verified=await verify.json();
  }catch{return failure('VERIFY_SERVICE',503)}
  if(!verified.success||verified.action!=='listing_save'||verified.hostname!==new URL(origin).hostname)return failure('CHALLENGE',403);
  const api=body=>listingRequest(auth,env.PAKAT_MEDIA_GATE,body);
  const files=[];
  try{
    for(const k of newKeys)files.push({
      thumb:await imagePart(form.get(k+'-thumb'),IMAGE_LIMITS.thumb.bytes,IMAGE_LIMITS.thumb.side),
      display:await imagePart(form.get(k+'-display'),IMAGE_LIMITS.display.bytes,IMAGE_LIMITS.display.side)
    });
  }catch{return failure('IMAGE_FORMAT',400)}
  const {id,mutation,operation,revision,title,city,price,description,category,contact,whatsapp,telegram,currency,negotiable,latitude,longitude}=meta;
  const info={id,operation,revision,mutation};
  const prepare=await api({...info,action:'prepare',count:newKeys.length});
  if(!prepare.ok)return prepare;
  const reservation=await prepare.json();
  if(reservation.done)return Response.json({id});
  if(order.some(k=>!newKeys.includes(k)&&!reservation.existing.includes(k)))return failure('STALE',409);
  try{
    try{
      for(let i=0;i<files.length;i++){
        const prefix=id+'/'+reservation.ids[i]+'/';
        await Promise.all(['display','thumb'].map(v=>env.PAKAT_IMAGES.put(prefix+v+'.webp',files[i][v],{httpMetadata:{contentType:'image/webp'}})));
      }
    }catch{return failure('STORAGE',503)}
    const gallery=order.map(k=>newKeys.includes(k)?reservation.ids[newKeys.indexOf(k)]:k);
    return await api({...info,title,city,price,description,category,contact,whatsapp,telegram,currency,negotiable,latitude,longitude,gallery,action:'commit'});
  }finally{
    if(env.PAKAT_IMAGES)waitUntil(collect(env.PAKAT_IMAGES,api).catch(()=>{}));
  }
}
