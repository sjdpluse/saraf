import {marketSnapshot,comparison} from './market.mjs';
import {VALID_CODES} from '../../../serverless-poc/tgcloud/lib/currencies.js';
let cache: {value:Promise<Awaited<ReturnType<typeof marketSnapshot>>>; until:number} | undefined;
function snapshot() {
  if (!cache || Date.now() >= cache.until) {
    const pending = marketSnapshot().catch(e => {
      if (cache?.value === pending) cache = undefined;
      throw e;
    });
    cache = {value:pending,until:Date.now()+60000};
  }
  return cache.value;
}
Deno.serve(async request => {
  const headers = {'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'};
  if (request.method !== 'GET') return Response.json({error:'METHOD_NOT_ALLOWED'},{status:405,headers});
  const search = new URL(request.url).searchParams;
  const target = search.get('target');
  const days = Number(search.get('days'));
  if ((target !== null || search.has('days')) &&
      (!target || ![...VALID_CODES,'gold'].includes(target) || ![1,7,30,90].includes(days)))
    return Response.json({error:'INVALID_SELECTION'},{status:400,headers});
  try {
    const market = await snapshot();
    const data = target ? await comparison(target,days,market) : market;
    return Response.json(data,{headers:{...headers,'Cache-Control':'public,max-age=60'}});
  } catch { return Response.json({error:'SOURCE_UNAVAILABLE'},{status:503,headers}); }
});
