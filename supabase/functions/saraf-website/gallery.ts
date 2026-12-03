import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';
import {canonicalProvince} from './provinces.mjs';
import {listingAttributes} from './discovery.mjs';
import {listingDetails} from './listingDetails.mjs';
import {sha256Hex} from './session.mjs';

export const photoId=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export async function galleryWrite(db:SupabaseClient, owner:number, body:Record<string,any>, key:string, headers:Record<string,string>){
  const reply=(data:unknown,status=200)=>Response.json(data,{headers,status});
  const fail=(status:number)=>reply({error:'GALLERY_REQUEST_FAILED'},status);
  if(!/^[a-f0-9]{64}$/.test(key))return fail(403);
  const gate=await db.from('pakat_media_gate').select('digest').eq('digest',await sha256Hex(key)).maybeSingle();
  if(gate.error||!gate.data)return fail(gate.error?503:403);
  const objects=()=>db.from('pakat_media_objects');
  const due=new Date().toISOString();
  if(body.action==='garbage'){
    const rows=await objects().select('id,listing_id').lte('delete_after',due).limit(24);
    return rows.error?fail(503):reply(rows.data);
  }
  if(body.action==='collected'){
    if(!Array.isArray(body.ids)||body.ids.length>24||!body.ids.every(x=>photoId.test(x)))return fail(400);
    const removed=await objects().delete().in('id',body.ids).lte('delete_after',due);
    return removed.error?fail(503):reply({ok:true});
  }
  if(!photoId.test(body.id)||!photoId.test(body.mutation)||!['create','edit','remove'].includes(body.operation))return fail(400);
  const table=()=>db.from('karaex_listings');
  const current=await table().select('gallery,revision,last_mutation,owner_id,category,subcategory,district,item_condition,rental_deposit,currency,negotiable,whatsapp,telegram,latitude,longitude').eq('id',body.id).maybeSingle();
  if(current.error)return fail(503);
  const ad=current.data;
  if(ad && ad.owner_id!==owner)return fail(404);
  if(ad?.last_mutation===body.mutation)return reply({id:body.id,done:true});
  if(body.operation==='remove'&&!ad)return reply({id:body.id,done:true});
  if(body.operation==='create'?!!ad:!ad||ad.revision!==body.revision)return fail(409);
  if(body.action==='prepare'){
    if(!Number.isInteger(body.count)||body.count<0||body.count>8)return fail(400);
    // Charge accepted attempts, including failed uploads; successful idempotent retries
    // already returned above. No quota is spent on stale or unauthorized writes.
    const limit=await db.rpc('pakat_reserve_listing_write',{p_owner:owner,p_photos:body.count});
    if(limit.error)return fail(503);
    if(limit.data!==true)return reply({error:'RATE_LIMIT'},429);
    const ids=Array.from({length:body.count},()=>crypto.randomUUID());
    if(ids.length){
      const inserted=await objects().insert(ids.map(id=>({id,owner_id:owner,listing_id:body.id})));
      if(inserted.error)return fail(503);
    }
    return reply({ids,existing:ad?.gallery??[]});
  }
  if(body.action!=='commit')return fail(400);
  if(body.operation==='remove'){
    const removed=await table().delete().eq('id',body.id).eq('owner_id',owner).eq('revision',body.revision).select('id').maybeSingle();
    return removed.error?fail(503):removed.data?reply(removed.data):fail(409);
  }
  const gallery=body.gallery;
  if(!Array.isArray(gallery)||gallery.length>8||new Set(gallery).size!==gallery.length||
    !gallery.every(x=>typeof x==='string'&&(photoId.test(x)||x==='legacy'&&ad?.gallery.includes(x))))return fail(400);
  const text=(k:string)=>typeof body[k]==='string'?body[k].trim():'';
  const title=text('title'),city=canonicalProvince(text('city')),description=text('description');
  const details=listingDetails(body,ad);
  const attributes=listingAttributes(body,ad);
  if(!attributes||!details||title.length<2||title.length>100||city.length<2||city.length>60||description.length<10||description.length>3000||
     !(body.price===null||Number.isSafeInteger(body.price)&&body.price>=0&&body.price<=999999999999))return fail(400);
  const fields={title,city,description,...details,...attributes,category:body.category,price:body.price,gallery,last_mutation:body.mutation,
    revision:(ad?.revision??0)+1,...!gallery.includes('legacy')&&{photo:null,thumbnail:null}};
  const write=ad?table().update(fields).eq('id',body.id).eq('owner_id',owner).eq('revision',body.revision):
    table().insert({...fields,id:body.id,owner_id:owner});
  const result=await write.select('id').maybeSingle();
  return result.error?fail(result.error.code==='23505'?409:503):result.data?reply(result.data):fail(409);
}
