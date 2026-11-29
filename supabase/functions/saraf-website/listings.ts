import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.57.0';

const summary = 'id,seq,title,category,city,price,created_at,has_photo';
const detail = summary + ',description,contact';
const categories = new Set(['goods','vehicles','property','jobs','services','other']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const pageSize = 24;

function validJpeg(value:unknown, limit:number) {
  if(typeof value!=='string' || value.length>limit || !/^\/9j\/[A-Za-z0-9+/]+=*$/u.test(value))return false;
  try {return atob(value).endsWith('\xff\xd9')} catch {return false}
}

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
    if(Number(request.headers.get('content-length'))>480000) return invalid();
    const raw = await request.text();
    if(raw.length>476000) return invalid();
    try {body=JSON.parse(raw)} catch {return invalid()}
    if(!body || typeof body!=='object') return invalid();
    if(body.action==='owned'){
      if(!uuid.test(body.id)) return invalid();
      const {data,error}=await table().select(detail).eq('id',body.id).eq('owner_id',owner).maybeSingle();
      return error?unavailable():data?reply(data):missing();
    }
    if(body.action!=='mine'){
      if(!uuid.test(body.id) || !['create','edit','remove'].includes(body.action)) return invalid();
      if(body.action==='remove'){
        const {data,error}=await table().delete().eq('owner_id',owner).eq('id',body.id).select('id').maybeSingle();
        return error?unavailable():data?reply(data):missing();
      }
      const text = (k:string) => typeof body[k]==='string'?body[k].trim():'';
      const fields:Record<string,unknown> = {title:text('title'),city:text('city'),description:text('description'),
        contact:text('contact'),category:body.category,price:body.price};
      if(!categories.has(body.category) || !/^\+?[0-9]{7,15}$/.test(text('contact')) ||
         text('title').length<2 || text('title').length>100 || text('city').length<2 || text('city').length>60 ||
         text('description').length<10 || text('description').length>3000 ||
         !(body.price===null || Number.isSafeInteger(body.price)&&body.price>=0&&body.price<=999999999999)) return invalid();
      if('photo' in body){
        if(body.photo!==null && !validJpeg(body.photo,400000))return invalid();
        if(body.thumbnail!=null && (!body.photo || !validJpeg(body.thumbnail,56000)))return invalid();
        fields.photo=body.photo;
        fields.thumbnail=body.thumbnail??null;
      }
      if(body.action==='edit'){
        const {data,error}=await table().update(fields).eq('id',body.id).eq('owner_id',owner).select('id').maybeSingle();
        return error?unavailable():data?reply(data):missing();
      }
      const result=await table().insert({...fields,id:body.id,owner_id:owner}).select('id').single();
      if(!result.error) return reply(result.data,201);
      if(result.error.code==='23505'){
        const existing=await table().select('id').eq('id',body.id).eq('owner_id',owner).maybeSingle();
        return existing.data?reply(existing.data):reply({error:'ID_CONFLICT'},409);
      }
      return unavailable();
    }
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
