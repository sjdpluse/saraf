import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';
import {sha256Hex} from './session.mjs';

const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fields='id,listing_id,listing_snapshot,title_snapshot,kind,status,amount_afn,discount_afn,duration_days,recipient,transfer_ref,created_at,submitted_at,reviewed_at,review_note,active_until,listing:karaex_listings(hidden_at)';
const plans='kind,amount_afn,days,enabled,member_discount_afn';
const statuses=['awaiting_payment','pending','approved','rejected','cancelled'];
const staffActions=new Set(['promo-admin','promo-review','promo-plan','admin-shop','admin-overview','admin-items']);
const bridgeActions=new Set(['promo-reserve','promo-submit','promo-read']);
const actions=new Set([...staffActions,...bridgeActions,'promo-detail','promo-plans','promo-quotes','membership-status','membership-open','promo-open','promo-own','promo-cancel']);
export async function promotionAction(db:SupabaseClient,actor:number,b:any,headers:Record<string,string>,gate:string){
  if(!actions.has(b.action))return null;
  const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{...headers,'Cache-Control':'private, no-store'}});
  const fail=(code:string,status:number)=>reply({error:code},status);
  const unavailable=()=>fail('MARKET_UNAVAILABLE',503);
  const invalid=()=>fail('INVALID',400);
  const kind=['boost','featured'].includes(b.kind);
  async function staff(){
    const r=await db.from('pakat_market_staff').select('owner_id').eq('owner_id',actor).maybeSingle();
    return r.error?unavailable():r.data?null:fail('FORBIDDEN',403);
  }
  if(staffActions.has(b.action)){const denied=await staff();if(denied)return denied}
  if(bridgeActions.has(b.action)){
    if(!/^[a-f0-9]{64}$/.test(gate))return fail('FORBIDDEN',403);
    const r=await db.from('pakat_media_gate').select('digest').eq('digest',await sha256Hex(gate)).maybeSingle();
    if(r.error||!r.data)return r.error?unavailable():fail('FORBIDDEN',403);
  }
  if(b.action==='promo-plans'){
    const r=await db.from('pakat_promotion_plans').select(plans).order('kind');
    return r.error?unavailable():reply(r.data);
  }
  if(b.action==='membership-status'||b.action==='promo-quotes'){
    const r=await db.rpc(b.action==='membership-status'?'pakat_membership':'pakat_promotion_quotes',{actor});
    return r.error?unavailable():reply(r.data);
  }
  if(b.action==='admin-shop'){
    if(typeof b.slug!=='string'||!/^[a-z0-9][a-z0-9-]{2,39}$/.test(b.slug)||typeof b.hide!=='boolean'||typeof b.note!=='string'||b.note.trim().length<3||b.note.length>500)return invalid();
    const r=await db.rpc('pakat_moderate_shop',{actor,shop_slug:b.slug,hide:b.hide,note:b.note.trim()});
    return r.error?unavailable():r.data?reply({ok:true}):fail('STALE',409);
  }
  if(b.action==='admin-overview'){
    const r=await db.rpc('pakat_market_overview');return r.error?unavailable():reply(r.data);
  }
  if(['promo-own','promo-admin','admin-items'].includes(b.action)){
    const page=b.page??0;
    if(!Number.isSafeInteger(page)||page<0||page>1000000)return invalid();
    let q;
    if(b.action==='admin-items'){
      if(b.group==='ads'){
        q=db.from('karaex_listings').select('id,title,city,hidden_at,created_at,featured_until').order('seq',{ascending:false});
        if(b.status==='hidden')q=q.not('hidden_at','is',null);
        if(b.q){if(typeof b.q!=='string'||b.q.length>80)return invalid();q=q.ilike('title','%'+b.q.replace(/[\\%_*]/g,' ')+'%')}
      }else if(b.group==='reports'){
        q=db.from('pakat_listing_reports').select('id,listing_id,reason,note,status,created_at,reviewed_at,listing:karaex_listings(title)').order('created_at',{ascending:false}).order('id');
        if(b.status==='pending')q=q.eq('status','pending');
      }else if(b.group==='shops')q=db.from('pakat_shop_status').select('slug,name,city,updated_at,hidden_at,membership_active').order('updated_at',{ascending:false}).order('slug');
      else if(b.group==='audit')q=db.from('pakat_market_audit').select('id,actor,event,item,detail,created_at').order('id',{ascending:false});
      else return invalid();
    }else{
      q=db.from('pakat_promotion_requests').select(fields).order('created_at',{ascending:false}).order('id');
      if(b.action==='promo-own')q=q.eq('owner_id',actor);
      if(b.status){if(!statuses.includes(b.status))return invalid();q=q.eq('status',b.status)}
    }
    const r=await q.range(page*20,page*20+20);return r.error?unavailable():reply({items:r.data.slice(0,20),more:r.data.length>20});
  }
  const sql=async(op:string,payload:Record<string,unknown>)=>{
    const r=await db.rpc('pakat_invoice',{actor,op,payload});
    if(r.error)return unavailable();
    if(typeof r.data!=='string')return reply(r.data);
    if(r.data==='OK'||r.data==='DONE')return reply({ok:true,done:r.data==='DONE'});
    return fail(r.data,r.data==='MISSING'?404:r.data==='FORBIDDEN'?403:['REASON','INVALID','MISMATCH'].includes(r.data)?400:409);
  };
  const validQuote=kind&&Number.isSafeInteger(b.amount)&&b.amount>=1&&b.amount<=1000000&&Number.isInteger(b.days)&&
    (b.kind==='boost'?b.days===0:b.days>=1&&b.days<=90);
  if(b.action==='membership-open')return b.amount===250?sql('membership-open',{amount:b.amount}):invalid();
  if(b.action==='promo-plan'){
    const discount=b.member_discount;
    if(!validQuote||typeof b.enabled!=='boolean'||(discount!==undefined&&(!Number.isSafeInteger(discount)||discount<0||discount>=b.amount||(b.kind!=='boost'&&discount!==0))))return invalid();
    return sql('plan',{kind:b.kind,amount:b.amount,days:b.days,enabled:b.enabled,member_discount:discount});
  }
  if(typeof b.id!=='string'||!idPattern.test(b.id))return invalid();
  if(b.action==='promo-detail'){
    const r=await db.from('pakat_promotion_requests').select(fields).eq('owner_id',actor).eq('id',b.id).maybeSingle();
    return r.error?unavailable():r.data?reply(r.data):fail('MISSING',404);
  }
  if(b.action==='promo-open')return validQuote?sql('open',{id:b.id,kind:b.kind,amount:b.amount,days:b.days}):invalid();
  if(b.action==='promo-cancel')return sql('cancel',{id:b.id});
  if(b.action==='promo-review'){
    if(!['approve','reject'].includes(b.decision)||typeof b.note!=='string'||b.note.length>500)return invalid();
    if(b.decision==='approve'&&(!Number.isSafeInteger(b.amount)||typeof b.ref!=='string'||b.ref.length>64))return invalid();
    return sql(b.decision,{id:b.id,amount:b.amount,ref:b.ref,note:b.note});
  }
  if(b.action==='promo-read'){
    const r=await db.from('pakat_promotion_requests').select('owner_id,receipt_hash,submitted_at').eq('id',b.id).maybeSingle();
    if(r.error)return unavailable();
    if(!r.data?.submitted_at||!r.data.receipt_hash)return fail('MISSING',404);
    if(r.data.owner_id!==actor){const denied=await staff();if(denied)return denied}
    return reply({digest:r.data.receipt_hash});
  }
  if(typeof b.ref!=='string'||typeof b.digest!=='string')return invalid();
  return sql(b.action==='promo-reserve'?'reserve':'submit',{id:b.id,ref:b.ref,digest:b.digest});
}
