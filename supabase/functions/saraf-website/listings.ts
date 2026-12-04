import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';

import {canonicalProvince,provinceAliases} from './provinces.mjs';
import {galleryWrite} from './gallery.ts';
import {promotionAction} from './promotions.ts';
import {marketAction,shopSlug,shopFields} from './marketExtras.ts';
import {roots} from './categoryRoots.mjs';
import {browseAttributes} from './discovery.mjs';
import {storeAction} from './storefront.ts';
import {chatAction} from './chat.ts';
import {parseMarketFilters,priceCursor} from './marketFilters.mjs';

const summary = 'id,seq,title,category,subcategory,district,item_condition,rental_deposit,photo_count,city,price,created_at,has_photo,gallery,excerpt,currency,negotiable,featured_until,boosted_at,hidden_at,likes:pakat_like_counts(total,version)';
const detail = summary + ',description,latitude,longitude,revision';
const contactFields='contact,whatsapp,telegram';
const categories = new Set(Object.keys(roots));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const pageSize = 24;

export async function handleListings(request:Request, db:SupabaseClient, headers:Record<string,string>, owner?:number) {
  const reply = (body:unknown,status=200) => Response.json(body,{status,headers});
  const invalid = () => reply({error:'INVALID_LISTING'},400);
  const missing = () => reply({error:'NOT_FOUND'},404);
  const unavailable = () => reply({error:'LISTINGS_UNAVAILABLE'},503);
  const table = () => db.from('karaex_listings');
  const params = new URL(request.url).searchParams;
  if(request.method==='GET'&&params.has('sellerPlans')){
    const result=await db.rpc('pakat_promotion_quotes',{actor:null});
    return result.error?unavailable():reply(result.data);
  }
  if(request.method==='GET'&&params.has('sellerProfile')){
    const publicId=params.get('sellerProfile');if(!publicId||!uuid.test(publicId))return missing();
    const profile=await db.from('pakat_seller_pages').select('owner_id,first_listing_at').eq('public_id',publicId).maybeSingle();
    if(profile.error)return unavailable();if(!profile.data)return missing();
    const shop=await db.from('pakat_visible_shops').select('slug').eq('owner_id',profile.data.owner_id).maybeSingle();
    if(shop.error)return unavailable();if(!shop.data)return missing();
    const count=await table().select('id',{count:'exact',head:true}).eq('owner_id',profile.data.owner_id).is('hidden_at',null);
    return count.error?unavailable():!count.count?missing():reply({shop_slug:shop.data.slug,active_count:count.count,first_listing_at:profile.data.first_listing_at});
  }
  if(request.method==='GET'&&params.has('shopProfile')){
    const slug=params.get('shopProfile')!;if(!shopSlug.test(slug))return missing();
    const r=await db.from('pakat_visible_shops').select(shopFields+',owner_id,opened_at').eq('slug',slug).maybeSingle();
    if(r.error)return unavailable();if(!r.data)return missing();
    const {owner_id,...profile}=r.data;
    const count=await table().select('id',{count:'exact',head:true}).eq('owner_id',owner_id).is('hidden_at',null);
    return count.error?unavailable():reply({...profile,active_count:count.count});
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
      const shop=await db.from('pakat_visible_shops').select(shopFields).eq('owner_id',owner_id).maybeSingle();
      if(shop.error)return unavailable();
      if(shop.data)return reply({...safe,shop:shop.data});
      return reply({...safe,shop:null,seller_page:null});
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
    if(typeof body.action==='string'&&body.action.startsWith('store-'))return storeAction(db,owner,body,headers,request.headers.get('X-Pakat-Gate')||'');
    if(typeof body.action==='string'&&body.action.startsWith('chat-'))return chatAction(db,owner,body,headers);
    if(body.action==='searches'){
      const r=await db.from('pakat_saved_searches').select('id,dest,label').eq('owner_id',owner).order('created_at',{ascending:false}).limit(50);
      return r.error?unavailable():reply(r.data);
    }
    if(body.action==='search-forget'){
      if(!uuid.test(body.id))return invalid();
      const r=await db.from('pakat_saved_searches').delete().eq('id',body.id).eq('owner_id',owner);
      return r.error?unavailable():reply({ok:true});
    }
    if(body.action==='search-save'){
      if(typeof body.dest!=='string'||body.dest.length>1000||!/^\/[a-z]+(?:\?[^#\\]*)?$/.test(body.dest)||typeof body.label!=='string'||!body.label.trim()||body.label.length>180)return invalid();
      const url=new URL(body.dest,'https://pakat.invalid'),root=url.pathname.slice(1);
      if(root!=='ads'&&!categories.has(root)||!parseMarketFilters(url.searchParams)||!browseAttributes(url.searchParams,root==='ads'?'':root))return invalid();
      const r=await db.rpc('pakat_save_search',{actor:owner,path:body.dest,caption:body.label.trim()});
      return r.error?unavailable():r.data?reply({ok:true}):reply({error:'SEARCH_LIMIT'},409);
    }
    if(body.action==='saved-list'){
      if(body.before!=null&&(!Number.isSafeInteger(body.before)||body.before<=0))return invalid();
      let q=table().select(summary+',pakat_listing_likes!inner(viewer_id)').eq('pakat_listing_likes.viewer_id',owner).is('hidden_at',null).order('seq',{ascending:false}).limit(pageSize+1);
      if(body.before)q=q.lt('seq',body.before);
      const r=await q;if(r.error)return unavailable();
      const items=r.data.slice(0,pageSize).map(({pakat_listing_likes,...ad})=>ad);
      return reply({items,next:r.data.length>pageSize?items.at(-1)?.seq:null});
    }
    if(body.action==='note-read'||body.action==='note-save'){
      if(!uuid.test(body.id))return invalid();
      const notes=()=>db.from('pakat_ad_notes');
      if(body.action==='note-read'){
        const r=await notes().select('note').eq('owner_id',owner).eq('listing_id',body.id).maybeSingle();
        return r.error?unavailable():reply({note:r.data?.note||''});
      }
      if(typeof body.note!=='string'||body.note.length>1000)return invalid();
      const note=body.note.trim();
      const ad=await table().select('id').eq('id',body.id).is('hidden_at',null).maybeSingle();
      if(ad.error)return unavailable();if(!ad.data)return missing();
      const r=note?await notes().upsert({owner_id:owner,listing_id:body.id,note},{onConflict:'owner_id,listing_id'}):
         await notes().delete().eq('owner_id',owner).eq('listing_id',body.id);
      return r.error?unavailable():reply({note});
    }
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
  if(shop){if(!shopSlug.test(shop))return invalid();const r=await db.from('pakat_visible_shops').select('owner_id').eq('slug',shop).maybeSingle();if(r.error)return unavailable();if(!r.data)return missing();query=query.eq('owner_id',r.data.owner_id)}
  const seller=params.get('seller');
  if(seller){
    if(body||shop||!uuid.test(seller))return invalid();
    const r=await db.from('pakat_seller_pages').select('owner_id').eq('public_id',seller).maybeSingle();
    if(r.error)return unavailable();if(!r.data)return missing();query=query.eq('owner_id',r.data.owner_id)
  }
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
  const discovery=browseAttributes(params,category);
  if(!discovery)return invalid();
  if(discovery.subs)query=query.in('subcategory',discovery.subs);
  if(discovery.area)query=query.like('district','%'+literal(discovery.area)+'%');
  if(discovery.has_image)query=query.gt('photo_count',0);
  if(discovery.since_at)query=query.gte('created_at',discovery.since_at);
  if(discovery.quality)query=query.eq('item_condition',discovery.quality);
  if(city){const name=canonicalProvince(city);if(!name)return invalid();query=query.in('city',provinceAliases(name))}
  if(search){
    if(search.length>100)return invalid();
    const normalized=search.replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/‌/g,' ');
    for(const word of normalized.split(/\s+/).filter(Boolean)) query=query.ilike('search_text','%'+literal(word)+'%');
  }
  let featuredIds:string[]|undefined;
  if(params.get('placement')==='featured'){
    if(body||shop||seller||f.cursor||f.sort!=='latest')return invalid();
    const words=(search||'').replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/[‌*]/g,' ').toLowerCase().split(/\s+/).filter(Boolean);
    const window=await db.rpc('pakat_discovery_featured',{...discovery,cat:category||null,cities:city?provinceAliases(canonicalProvince(city)):null,words,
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
