// The independent website uses Telegram Login. The Mini App keeps its own signed identity.
import {createRemoteJWKSet, jwtVerify} from 'npm:jose@6.1.3';
import {handleCustomer as finance} from '../saraf-original-transactions/handler.ts';
import {handleCustomer as account} from '../saraf-telegram-bridge/handler.ts';
import {handleCustomer as receipt} from '../saraf-legacy-uploads/handler.ts';
import {handleCustomer as kyc} from '../saraf-legacy-kyc/handler.ts';
import {handleCustomer as card} from '../saraf-original-order-card/handler.ts';
import {handleCustomer as notifications} from '../saraf-original-notifications/handler.ts';
import {websiteIdentity} from './identity.mjs';

const handlers = {finance, account, receipt, kyc, card, notifications};
const issuer = 'https://oauth.telegram.org';
const keys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json'));
const audience = Deno.env.get('SARAF_WEBSITE_CLIENT_ID') ||
  (Deno.env.get('SARAF_TELEGRAM_BOT_TOKEN') || '').split(':')[0];
const headers = {
  'Access-Control-Allow-Origin':'*', // bearer only; no ambient cookies or credentials
  'Access-Control-Allow-Headers':'Authorization,Content-Type',
  'Access-Control-Allow-Methods':'POST,OPTIONS',
  'Cache-Control':'no-store',
};
function error(status:number, message:string) {
  return Response.json({error:message},{status,headers});
}
Deno.serve(async request => {
  if(request.method === 'OPTIONS') return new Response(null,{status:204,headers});
  const route = new URL(request.url).pathname.split('/').pop() || '';
  if(request.method === 'GET' && route === 'config' && /^[1-9][0-9]{4,15}$/.test(audience))
    return Response.json({clientId:audience},{headers});
  if(request.method !== 'POST') return error(405,'METHOD_NOT_ALLOWED');
  if(route !== 'session' && !Object.hasOwn(handlers,route)) return error(404,'UNKNOWN_SERVICE');
  const token = request.headers.get('Authorization')?.match(/^Bearer ([\w.-]{1,8192})$/)?.[1];
  if(!audience || !token) return error(401,'INVALID_TELEGRAM_AUTH');
  let user, verifiedNonce, expires;
  try {
    const {payload} = await jwtVerify(token,keys,{issuer,audience,
      algorithms:['RS256','EdDSA','ES256'],maxTokenAge:'1h',requiredClaims:['iat','exp','sub','id','nonce']});
    user = websiteIdentity(payload);
    verifiedNonce = payload.nonce;
    expires = Math.min(Number(payload.exp), Number(payload.iat) + 3600);
  } catch { return error(401,'INVALID_TELEGRAM_AUTH'); }
  if(!user) return error(401,'INVALID_TELEGRAM_AUTH');
  if(route === 'session') {
    const body = await request.json().catch(() => null);
    if(body?.nonce !== verifiedNonce) return error(401,'LOGIN_NONCE_MISMATCH');
    return Response.json({user,expires},{headers});
  }
  // Forward only the body and its representation. Never forward release-proof,
  // admin, identity or caller-supplied forwarding headers into customer handlers.
  const internalHeaders = new Headers({Origin:'https://app8533795882.tgcloud.ai'});
  for(const field of ['Content-Type','Content-Length']) {
    const value = request.headers.get(field);
    if(value) internalHeaders.set(field,value);
  }
  const internal = new Request(request,{headers:internalHeaders});
  const result = await handlers[route as keyof typeof handlers](internal,user);
  return new Response(result.body,{status:result.status,headers:{
    ...headers,'Content-Type':result.headers.get('Content-Type') || 'application/json',
  }});
});
