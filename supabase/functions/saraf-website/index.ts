// Browser sessions support both independent Karaex accounts and existing Telegram customers.
import {createRemoteJWKSet, decodeJwt, jwtVerify} from 'npm:jose@6.1.3';
import {handleCustomer as finance} from '../saraf-original-transactions/handler.ts';
import {handleCustomer as account} from '../saraf-telegram-bridge/handler.ts';
import {handleCustomer as receipt} from '../saraf-legacy-uploads/handler.ts';
import {handleCustomer as kyc} from '../saraf-legacy-kyc/handler.ts';
import {handleCustomer as card} from '../saraf-original-order-card/handler.ts';
import {handleCustomer as notifications} from '../saraf-original-notifications/handler.ts';
import {createClient} from 'npm:@supabase/supabase-js@2.57.0';
import {handleListings} from './listings.ts';
import {sha256Hex,newSessionToken,matchesLoginProof,verifiedChatId} from './session.mjs';
import {websiteIdentity} from './identity.mjs';

const handlers = {finance, account, receipt, kyc, card, notifications};
const issuer = 'https://oauth.telegram.org';
const keys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json'));
const audience = Deno.env.get('SARAF_WEBSITE_CLIENT_ID') ||
  (Deno.env.get('SARAF_TELEGRAM_BOT_TOKEN') || '').split(':')[0];
const headers = {
  'Access-Control-Allow-Origin':'*', // bearer only; no ambient cookies or credentials
  'Access-Control-Allow-Headers':'Authorization,Content-Type',
  'Access-Control-Allow-Methods':'GET,POST,OPTIONS',
  'Cache-Control':'no-store',
};
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  {auth:{persistSession:false,autoRefreshToken:false}});
function error(status:number, message:string) {
  return Response.json({error:message},{status,headers});
}
Deno.serve(async request => {
  if(request.method === 'OPTIONS') return new Response(null,{status:204,headers});
  const route = new URL(request.url).pathname.split('/').pop() || '';
  if(request.method === 'GET' && route === 'config' && /^[1-9][0-9]{4,15}$/.test(audience))
    return Response.json({clientId:audience},{headers});
  if(request.method === 'GET' && route === 'listings') return handleListings(request, db, headers);
  if(request.method !== 'POST') return error(405,'METHOD_NOT_ALLOWED');
  if(route !== 'logout' && route !== 'session' && route !== 'listings' && !Object.hasOwn(handlers,route)) return error(404,'UNKNOWN_SERVICE');
  const token = request.headers.get('Authorization')?.match(/^Bearer ([\w.-]{1,8192})$/)?.[1];
  if(!token) return error(401,'INVALID_SESSION');
  let user, expires, sessionToken;
  let linkedOrderChatId:number|undefined;
  const sessions=() => db.from('karaex_telegram_sessions');
  if(route==='logout'){
    if(/^kt\.[a-f0-9]{64}$/.test(token)){
      const revoked=await sessions().update({revoked:true}).eq('token_hash',await sha256Hex(token));
      if(revoked.error)return error(503,'SESSION_UNAVAILABLE');
    }
    return new Response(null,{status:204,headers});
  }
  if(token.startsWith('web.')) {
    const accessToken = token.slice(4);
    const verified = await db.auth.getUser(accessToken);
    const identity = verified.data.user;
    if(verified.error || !identity?.email || identity.is_anonymous || identity.role !== 'authenticated')
      return error(401,'INVALID_SESSION');
    // getUser has verified this exact token against the project's Auth API.
    expires = decodeJwt(accessToken).exp;
    if(!expires || expires <= Date.now()/1000) return error(401,'INVALID_SESSION');
    const mapping = await db.rpc('saraf_website_customer_id',{account_uuid:identity.id});
    if(mapping.error || !Number.isSafeInteger(mapping.data) || mapping.data < 2**52)
      return error(503,'ACCOUNT_UNAVAILABLE');
    user = {id:mapping.data,first_name:'',last_name:'',username:'',websiteOnly:true};
  } else if(token.startsWith('kt.')){
    if(!/^kt\.[a-f0-9]{64}$/.test(token) || route==='session')return error(401,'INVALID_SESSION');
    const session=await sessions().select('customer_id,telegram_id,first_name,last_name,username')
      .eq('token_hash',await sha256Hex(token)).eq('revoked',false)
      .gt('expires_at',new Date().toISOString()).maybeSingle();
    if(session.error)return error(503,'SESSION_UNAVAILABLE');
    if(!session.data)return error(401,'INVALID_SESSION');
    const {customer_id,telegram_id,...display}=session.data;
    linkedOrderChatId=telegram_id;
    user={id:customer_id,...display,websiteOnly:true};
  } else {
    if(!audience) return error(401,'INVALID_TELEGRAM_AUTH');
    try {
      const {payload} = await jwtVerify(token,keys,{issuer,audience,
        algorithms:['RS256','EdDSA','ES256'],maxTokenAge:'1h',requiredClaims:['iat','exp','sub','nonce']});
      const profile = websiteIdentity(payload);
      if(!profile) return error(401,'INVALID_TELEGRAM_AUTH');
      expires = Math.min(Number(payload.exp), Number(payload.iat) + 3600);
      let exchange=false;
      if(route === 'session') {
        const body = await request.json().catch(() => null);
        if(body?.nonce !== payload.nonce) return error(401,'LOGIN_NONCE_MISMATCH');
        if(body.verifier!==undefined){
          if(!await matchesLoginProof(body.verifier,payload.nonce))return error(401,'LOGIN_PROOF_MISMATCH');
          exchange=true;
        } else if(!/^[a-f0-9-]{36}$/.test(String(payload.nonce)))return error(401,'LOGIN_PROOF_REQUIRED');
      }
      const {subject,...display} = profile;
      const mapping = await db.rpc('karaex_telegram_customer_id',{telegram_subject:subject});
      if(mapping.error || !Number.isSafeInteger(mapping.data) || mapping.data < 2**52)
        return error(503,'ACCOUNT_UNAVAILABLE');
      user = {id:mapping.data,...display,websiteOnly:true};
      if(exchange){
        const telegramId=verifiedChatId(payload.id);
        if(!telegramId)return error(401,'INVALID_TELEGRAM_PROFILE');
        sessionToken=newSessionToken();
        await sessions().delete().lt('expires_at',new Date().toISOString());
        const issued=await sessions().insert({token_hash:await sha256Hex(sessionToken),login_nonce:payload.nonce,
          customer_id:mapping.data,telegram_id:telegramId,...display}).select('expires_at').single();
        if(issued.error)return issued.error.code==='23505'?error(401,'LOGIN_ALREADY_USED'):error(503,'SESSION_UNAVAILABLE');
        expires=Math.floor(Date.parse(issued.data.expires_at)/1000);
      } else if(route!=='session' && !/^[a-f0-9-]{36}$/.test(String(payload.nonce))){
        return error(401,'WEBSITE_SESSION_REQUIRED');
      }
    } catch { return error(401,'INVALID_TELEGRAM_AUTH'); }
  }
  if(route === 'session') {
    return Response.json({user,expires,expiresIn:Number(expires)-Math.ceil(Date.now()/1000),sessionToken},{headers});
  }
  if(route === 'listings') return handleListings(request,db,headers,user.id);
  if(route === 'notifications') return error(403,'TELEGRAM_ACCOUNT_REQUIRED');
  // Forward only the body and its representation. Never forward release-proof,
  // admin, identity or caller-supplied forwarding headers into customer handlers.
  const internalHeaders = new Headers({Origin:'https://app8533795882.tgcloud.ai'});
  for(const field of ['Content-Type','Content-Length']) {
    const value = request.headers.get(field);
    if(value) internalHeaders.set(field,value);
  }
  const internal = new Request(request,{headers:internalHeaders});
  const result = await handlers[route as keyof typeof handlers](internal,route==='account'&&linkedOrderChatId?{...user,linkedOrderChatId}:user);
  return new Response(result.body,{status:result.status,headers:{
    ...headers,'Content-Type':result.headers.get('Content-Type') || 'application/json',
  }});
});
