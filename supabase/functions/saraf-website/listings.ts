import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';

import {canonicalProvince,provinceAliases} from './provinces.mjs';
import {galleryWrite} from './gallery.ts';
import {promotionAction} from './promotions.ts';
import {marketAction,shopSlug,shopFields} from './marketExtras.ts';
import {parseMarketFilters,priceCursor} from './marketFilters.mjs';

const summary = 'id,seq,title,category,city,price,created_at,has_photo,gallery,excerpt,currency,negotiable,featured_until,boosted_at,hidden_at,likes:pakat_like_counts(total,version)';
const detail = summary + ',description,latitude,longitude,revision';
const contactFields='contact,whatsapp,telegram';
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
  if(request.method==='GET'&&params.has('shopProfile')){
    const slug=params.get('shopProfile')!;if(!shopSlug.test(slug))return missing();
    const r=await db.from('pakat_shops').select(shopFields).eq('slug',slug).is('hidden_at',null).maybeSingle();
    return r.error?unavailable():r.data?reply(r.data):missing();
  }
  if(request.method === 'GET' && params.has('id')){
    const id = params.get('id')!;
    if(!uuid.test(id)) return missing();
    const view=params.get('view');
    if(view==='media-visible'){
      const photo=params.get('photo')||'';if(!uuid.test(photo))return missing();
      const r=await table().select('id').eq('id',id).is('hidden_at',null).contains('gallery',[photo]).maybeSingle();
      return r.error?unavailable():r.data?reply({visible:true}):missing();
    }
    if(view!=='photo' && view!=='thumbnail'){
      const {data,error}=await table().select(detail+',owner_id').eq('id',id).is('hidden_at',null).maybeSingle();
      if(error)return unavailable();if(!data)return missing();
      const {owner_id,contact:_contact,whatsapp:_whatsapp,telegram:_telegram,...safe}=data;
      const shop=await db.from('pakat_shops').select(shopFields).eq('owner_id',owner_id).is('hidden_at',null).maybeSingle();
      return shop.error?unavailable():reply({...safe,shop:shop.data});
    }
    let bytes:string|null=null;
    if(view==='thumbnail'){
      const {data,error}=await table().select('thumbnail').eq('id',id).is('hidden_at',null).maybeSingle();
      if(error)return unavailable();
      if(!data)return missing();
      bytes=data.thumbnail;
    }
    if(!bytes){
      const {data,error}=await table().select('photo').eq('id',id).is('hidden_at',null).maybeSingle();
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
    const promo=await promotionAction(db,owner,body,headers,request.headers.get('X-Pakat-Gate')||'');if(promo)return promo;
    const extra=await marketAction(db,owner,body,headers);if(extra)return extra;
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
    if(body.action==='contacts'){
      if(typeof body.id!=='string'||!uuid.test(body.id))return invalid();
      const {data,error}=await table().select(contactFields).eq('id',body.id).is('hidden_at',null).maybeSingle();
      if(error)return unavailable();if(!data)return missing();
      return Response.json({contact:data.contact??null,whatsapp:data.whatsapp??null,telegram:data.telegram??null},{headers:{...headers,'Cache-Control':'private, no-store'}});
    }
    if(body.action==='owned'){
      if(!uuid.test(body.id)) return invalid();
      const {data,error}=await table().select(detail+','+contactFields).eq('id',body.id).eq('owner_id',owner).maybeSingle();
      return error?unavailable():data?reply(data):missing();
    }
    if(body.action!=='mine')return galleryWrite(db,owner,body,request.headers.get('X-Pakat-Gate')||'',headers);

  }
  const f=parseMarketFilters(params);if(!f)return invalid();
  let query=table().select(summary).limit(pageSize+1);
  if(body?.action!=='mine')query=query.is('hidden_at',null);
  const shop=params.get('shop');
  if(shop){if(!shopSlug.test(shop))return invalid();const r=await db.from('pakat_shops').select('owner_id').eq('slug',shop).is('hidden_at',null).maybeSingle();if(r.error)return unavailable();if(!r.data)return missing();query=query.eq('owner_id',r.data.owner_id)}
  if(f.currency)query=query.eq('currency',f.currency);
  if(f.min)query=query.gte('price',Number(f.min));
  if(f.max)query=query.lte('price',Number(f.max));
  if(f.type)query=query.eq('negotiable',f.type==='negotiable');
  if(f.sort==='latest'){
    query=query.order('seq',{ascending:false});if(f.cursor)query=query.lt('seq',f.cursor);
  }else{
    const asc=f.sort==='price-low';query=query.not('price','is',null).order('price',{ascending:asc}).order('seq',{ascending:false});
    if(f.cursor){const [price,seq]=f.cursor.split(':');query=query.or('price.'+(asc?'gt':'lt')+'.'+price+',and(price.eq.'+price+',seq.lt.'+seq+')')}
  }
  if(body?.action==='mine') query=query.eq('owner_id',owner!);
  const category=params.get('category'), city=params.get('city')?.trim(), search=params.get('q')?.trim();
  if(category){if(!categories.has(category))return invalid();query=query.eq('category',category)}
  const literal=(value:string)=>value.replace(/[\\%_]/g,'\\$&').replace(/\*/g,' ');
  if(city){const name=canonicalProvince(city);if(!name)return invalid();query=query.in('city',provinceAliases(name))}
  if(search){
    if(search.length>100)return invalid();
    const normalized=search.replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/‌/g,' ');
    for(const word of normalized.split(/\s+/).filter(Boolean)) query=query.ilike('search_text','%'+literal(word)+'%');
  }
  let featuredIds:string[]|undefined;
  if(params.get('placement')==='featured'){
    if(body||shop||f.cursor||f.sort!=='latest')return invalid();
    const words=(search||'').replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/[‌*]/g,' ').toLowerCase().split(/\s+/).filter(Boolean);
    const window=await db.rpc('pakat_featured_window',{cat:category||null,cities:city?provinceAliases(canonicalProvince(city)):null,words,
      unit:f.currency||null,low_price:f.min?Number(f.min):null,high_price:f.max?Number(f.max):null,can_negotiate:f.type?f.type==='negotiable':null});
    if(window.error)return unavailable();
    featuredIds=(window.data||[]).map((r:{listing_id:string})=>r.listing_id);
    if(!featuredIds?.length)return reply({items:[],next:null});
    query=query.in('id',featuredIds).gt('featured_until',new Date().toISOString()).limit(4);
  }
  const {data,error}=await query;
  if(error || !data) return unavailable();
  if(featuredIds){const ids=featuredIds;data.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))}
  return reply({items:data.slice(0,pageSize),next:data.length>pageSize?(f.sort==='latest'?data[pageSize-1].seq:priceCursor(data[pageSize-1])):null});
}
