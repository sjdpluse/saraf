import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const shopSlug=/^[a-z0-9][a-z0-9-]{2,39}$/;
export const shopFields='slug,name,description,city,updated_at,avatar_id,cover_id';
const actions=new Set(['shop-own','shop-save','report','promote','promotions-own','market-staff','market-queue','market-review']);
export async function marketAction(db:SupabaseClient,owner:number,b:any,headers:Record<string,string>){
 if(!actions.has(b.action))return null;
 const reply=(data:unknown,status=200)=>Response.json(data,{headers,status});
 const invalid=()=>reply({error:'INVALID_MARKET_REQUEST'},400);
 const unavailable=()=>reply({error:'MARKET_UNAVAILABLE'},503);
 const missing=()=>reply({error:'NOT_FOUND'},404);
 const shops=()=>db.from('pakat_shops'), ads=()=>db.from('karaex_listings');
 if(b.action==='shop-own'){
   const r=await db.from('pakat_shop_status').select(shopFields+',hidden_at').eq('owner_id',owner).eq('membership_active',true).maybeSingle();
   return r.error?unavailable():reply(r.data);
 }
 if(b.action==='shop-save'){
   const clean=(v:unknown)=>typeof v==='string'?v.trim():'';
   const slug=clean(b.slug).toLowerCase(),name=clean(b.name),description=clean(b.description),city=clean(b.city);
   if(!shopSlug.test(slug)||name.length<2||name.length>80||description.length>1000||city.length<2||city.length>60)return invalid();
   const r=await shops().upsert({owner_id:owner,slug,name,description,city,updated_at:new Date().toISOString()},{onConflict:'owner_id'}).select(shopFields+',hidden_at').single();
   if(r.error?.message==='MEMBERSHIP_REQUIRED')return reply({error:'MEMBERSHIP_REQUIRED'},403);
   return r.error?r.error.code==='23505'?reply({error:'SHOP_SLUG_TAKEN'},409):r.error.code==='23514'?reply({error:'STORE_ADDRESS_FIXED'},409):unavailable():reply(r.data);
 }
 if(b.action==='promotions-own'){
   const r=await db.from('pakat_promotion_requests').select('id,listing_id,kind,status,created_at').eq('owner_id',owner).order('created_at',{ascending:false}).limit(100);
   return r.error?unavailable():reply(r.data);
 }
 if(['market-staff','market-queue','market-review'].includes(b.action)){
   const staff=await db.from('pakat_market_staff').select('owner_id').eq('owner_id',owner).maybeSingle();
   if(staff.error)return unavailable();
   if(b.action==='market-staff')return reply({staff:!!staff.data});
   if(!staff.data)return reply({error:'FORBIDDEN'},403);
   if(b.action==='market-review'){
     if(typeof b.id!=='string'||!uuid.test(b.id)||!['report','promotion','listing'].includes(b.queue)||!['hide','dismiss','approve','reject','restore'].includes(b.decision))return invalid();
     const r=await db.rpc('pakat_review_market',{actor:owner,item:b.id,queue:b.queue,decision:b.decision});
     return r.error?unavailable():r.data?reply({ok:true}):reply({error:'STALE'},409);
   }
   const [reports,promotions,hidden]=await Promise.all([
     db.from('pakat_listing_reports').select('id,listing_id,reason,note,created_at,listing:karaex_listings(title)').eq('status','pending').order('created_at').limit(100),
     db.from('pakat_promotion_requests').select('id,listing_id,kind,created_at,listing:karaex_listings(title)').eq('status','pending').order('created_at').limit(100),
     ads().select('id,title,hidden_at').not('hidden_at','is',null).order('hidden_at',{ascending:false}).limit(100)]);
   return reports.error||promotions.error||hidden.error?unavailable():reply({reports:reports.data,promotions:promotions.data,hidden:hidden.data});
 }
 if(typeof b.id!=='string'||!uuid.test(b.id))return invalid();
 const ad=await ads().select('id,owner_id,hidden_at').eq('id',b.id).maybeSingle();
 if(ad.error)return unavailable();if(!ad.data||ad.data.hidden_at)return missing();
 if(b.action==='report'){
   if(ad.data.owner_id===owner)return invalid();
   const note=typeof b.note==='string'?b.note.trim():'';
   if(!['fraud','prohibited','misleading','duplicate','other'].includes(b.reason)||note.length>500)return invalid();
   const r=await db.from('pakat_listing_reports').upsert({listing_id:b.id,reporter_id:owner,reason:b.reason,note},{onConflict:'listing_id,reporter_id',ignoreDuplicates:true});
   return r.error?unavailable():reply({ok:true});
 }
 if(ad.data.owner_id!==owner)return missing();
 if(!['featured','boost'].includes(b.kind))return invalid();
 return reply({error:'CHECKOUT_REQUIRED'},409);
}
