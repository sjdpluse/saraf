import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';

import {galleryWrite} from './gallery.ts';

const summary = 'id,seq,title,category,city,price,created_at,has_photo,gallery,excerpt,currency,negotiable,likes:pakat_like_counts(total,version)';
const detail = summary + ',description,contact,whatsapp,telegram,latitude,longitude,revision';
const categories = new Set(['goods','vehicles','property','jobs','services','other']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const pageSize = 24;

export async function handleListings(request:Request, db:SupabaseClient, headers:Record<string,string>, owner?:number) {
  const reply = (body:unknown,status=200) => Response.json(body,{status,headers});
  const invalid = () => reply({error:'INVALID_LISTING'},400);
  const missing = () => reply({error:'NOT_FOUND'},404);
  const unavailable = () => reply({error:'LISTINGS_UNAVAILABLE'},503);
  const table = () => db.from('karaex_listings');
  const params = new URL(request.url).searchParams;
  if(request.method === 'GET' && params.has('id')){
    const id = params.get('id')!;
    if(!uuid.test(id)) return missing();
    const view=params.get('view');
    if(view!=='photo' && view!=='thumbnail'){
      const {data,error}=await table().select(detail).eq('id',id).maybeSingle();
      return error?unavailable():data?reply(data):missing();
    }
    let bytes:string|null=null;
    if(view==='thumbnail'){
      const {data,error}=await table().select('thumbnail').eq('id',id).maybeSingle();
      if(error)return unavailable();
      if(!data)return missing();
      bytes=data.thumbnail;
    }
    if(!bytes){
      const {data,error}=await table().select('photo').eq('id',id).maybeSingle();
      if(error)return unavailable();
      bytes=data?.photo;
    }
    if(!bytes) return missing();
    return new Response(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),{headers:{
      ...headers,'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff',
    }});
  }
  let body;
  if(request.method === 'POST'){
    if(!owner) return reply({error:'INVALID_SESSION'},401);
    if(Number(request.headers.get('content-length'))>24000) return invalid();
    const raw = await request.text();
    if(raw.length>23000) return invalid();
    try {body=JSON.parse(raw)} catch {return invalid()}
    if(!body || typeof body!=='object') return invalid();
    if(body.action==='liked'){
      if(!Array.isArray(body.ids)||body.ids.length>100||!body.ids.every((id:unknown)=>typeof id==='string'&&uuid.test(id)))return invalid();
      const result=await db.from('pakat_listing_likes').select('listing_id').eq('viewer_id',owner).in('listing_id',body.ids);
      return result.error?unavailable():reply(result.data.map(row=>row.listing_id));
    }
    if(body.action==='like'){
      if(!uuid.test(body.id)||typeof body.liked!=='boolean')return invalid();
      const result=await db.rpc('pakat_set_listing_like',{ad:body.id,viewer:owner,liked:body.liked});
      return result.error?unavailable():result.data?reply(result.data):missing();
    }
    if(body.action==='owned'){
      if(!uuid.test(body.id)) return invalid();
      const {data,error}=await table().select(detail).eq('id',body.id).eq('owner_id',owner).maybeSingle();
      return error?unavailable():data?reply(data):missing();
    }
    if(body.action!=='mine')return galleryWrite(db,owner,body,request.headers.get('X-Pakat-Gate')||'',headers);

  }
  let query=table().select(summary).order('seq',{ascending:false}).limit(pageSize+1);
  if(body?.action==='mine') query=query.eq('owner_id',owner!);
  const category=params.get('category'), city=params.get('city')?.trim(), search=params.get('q')?.trim();
  const before=params.get('before');
  if(category){if(!categories.has(category))return invalid();query=query.eq('category',category)}
  if(before){if(!/^[1-9][0-9]{0,15}$/.test(before))return invalid();query=query.lt('seq',before)}
  const literal=(value:string)=>value.replace(/[\\%_]/g,'\\$&').replace(/\*/g,' ');
  if(city){if(city.length>60)return invalid();query=query.ilike('city','%'+literal(city)+'%')}
  if(search){
    if(search.length>100)return invalid();
    const normalized=search.replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/‌/g,' ');
    for(const word of normalized.split(/\s+/).filter(Boolean)) query=query.ilike('search_text','%'+literal(word)+'%');
  }
  const {data,error}=await query;
  if(error || !data) return unavailable();
  return reply({items:data.slice(0,pageSize),next:data.length>pageSize?data[pageSize-1].seq:null});
}
