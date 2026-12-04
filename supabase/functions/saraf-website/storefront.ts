import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';
import {sha256Hex} from './session.mjs';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function storeAction(db:SupabaseClient, actor:number, b:any, headers:Record<string,string>, gate:string){
  const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{...headers,'Cache-Control':'private, no-store'}});
  const fail=(code:string,status:number)=>reply({error:code},status);
  const invalid=()=>fail('INVALID',400), down=()=>fail('MARKET_UNAVAILABLE',503);
  if(b.action==='store-image'){
    if(!['avatar','cover'].includes(b.kind)||!uuid.test(b.next)&&b.next!==null||!uuid.test(b.previous)&&b.previous!==null)return invalid();
    if(!/^[a-f0-9]{64}$/.test(gate))return fail('FORBIDDEN',403);
    const verified=await db.from('pakat_media_gate').select('digest').eq('digest',await sha256Hex(gate)).maybeSingle();
    if(verified.error)return down();
    if(!verified.data)return fail('FORBIDDEN',403);
    const column=b.kind+'_id';
    let update=db.from('pakat_shops').update({[column]:b.next,updated_at:new Date().toISOString()}).eq('owner_id',actor).is('hidden_at',null);
    update=b.previous===null?update.is(column,null):update.eq(column,b.previous);
    const result=await update.select('slug').maybeSingle();
    if(result.error?.message==='MEMBERSHIP_REQUIRED')return fail('MEMBERSHIP_REQUIRED',403);
    return result.error?down():result.data?reply({ok:true}):fail('STALE',409);
  }
  if(b.action==='store-requests'){
    if(!['buyer','seller'].includes(b.side)||b.before!=null&&(!Number.isSafeInteger(b.before)||b.before<=0))return invalid();
    let q=db.from('pakat_store_requests').select('seq,id,listing_ref,thread_id,title,store_name,price,currency,status,created_at,updated_at').eq(b.side,actor).order('seq',{ascending:false}).limit(21);
    if(b.before)q=q.lt('seq',b.before);
    const r=await q;
    return r.error?down():reply({items:r.data.slice(0,20),next:r.data.length>20?r.data[19].seq:null});
  }
  let result;
  if(b.action==='store-request'){
    if(!uuid.test(b.ad)||!uuid.test(b.nonce)||!['AFN','USD'].includes(b.currency)||b.price!==null&&(!Number.isSafeInteger(b.price)||b.price<0))return invalid();
    result=await db.rpc('pakat_request_purchase',{actor,ad_id:b.ad,nonce:b.nonce,expected_price:b.price,expected_currency:b.currency});
  }else if(b.action==='store-decide'){
    if(!uuid.test(b.id)||!['accepted','declined','completed','cancelled'].includes(b.decision))return invalid();
    result=await db.rpc('pakat_decide_purchase',{actor,request_id:b.id,decision:b.decision});
  }else return invalid();
  if(result.error)return down();
  if(typeof result.data==='string')return fail(result.data,({MISSING:404,FORBIDDEN:403,RATE_LIMIT:429} as Record<string,number>)[result.data]||409);
  return reply(result.data);
}
