import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validId=(v:unknown)=>typeof v==='string'&&uuid.test(v);
const cursor=(v:unknown)=>v==null||Number.isSafeInteger(v)&&Number(v)>0;

export async function chatAction(db:SupabaseClient,actor:number,b:any,headers:Record<string,string>){
 const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{...headers,'Cache-Control':'private, no-store'}});
 const invalid=()=>reply({error:'INVALID'},400),missing=()=>reply({error:'MISSING'},404),down=()=>reply({error:'CHAT_UNAVAILABLE'},503);
 if(b.action==='chat-start'){
   if(!validId(b.ad))return invalid();
   const ad=await db.from('karaex_listings').select('id,title,owner_id').eq('id',b.ad).is('hidden_at',null).maybeSingle();
   if(ad.error)return down();if(!ad.data)return missing();
   if(ad.data.owner_id===actor)return reply({own:true,title:ad.data.title});
   const thread=await db.from('pakat_chat_threads').select('id').eq('listing_ref',b.ad).eq('buyer',actor).maybeSingle();
   return thread.error?down():reply({thread:thread.data?.id??null,title:ad.data.title});
 }
 let rpc:string,args:Record<string,unknown>;
 if(b.action==='chat-send'){
   if(!validId(b.nonce)||Number(b.ad!=null)+Number(b.thread!=null)!==1||!validId(b.ad??b.thread)||typeof b.text!=='string'||!b.text.trim()||b.text.length>2000)return invalid();
   rpc='pakat_chat_send';args={p_actor:actor,ad_id:b.ad??null,tid:b.thread??null,client_nonce:b.nonce,message:b.text.trim()};
 }else if(b.action==='chat-unread'){
   rpc='pakat_chat_unread';args={actor_id:actor};
 }else if(b.action==='chat-inbox'){
   if(!cursor(b.before))return invalid();rpc='pakat_chat_inbox';args={actor_id:actor,older_than:b.before??null};
 }else if(b.action==='chat-window'){
   if(!validId(b.thread)||!cursor(b.before)||!cursor(b.after)||(b.before&&b.after))return invalid();
   rpc='pakat_chat_window';args={actor_id:actor,tid:b.thread,before_id:b.before??null,after_id:b.after??null};
 }else if(b.action==='chat-block'){
   if(!validId(b.thread)||typeof b.stop!=='boolean')return invalid();
   rpc='pakat_chat_block';args={actor_id:actor,tid:b.thread,stop:b.stop};
 }else return invalid();
 const r=await db.rpc(rpc,args);
 if(r.error)return down();if(r.data===false)return missing();
 if(typeof r.data==='string')return reply({error:r.data},r.data==='MISSING'?404:r.data==='RATE_LIMIT'?429:409);
 if(b.action==='chat-inbox')return reply({items:r.data.slice(0,30),more:r.data.length>30});
 return reply(r.data);
}
