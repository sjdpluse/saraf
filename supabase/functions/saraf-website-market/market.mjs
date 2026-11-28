import {getReferenceRates} from '../../../serverless-poc/tgcloud/lib/reference_rates.js';
import {getLocalMarketRates} from '../../../serverless-poc/tgcloud/lib/local_market_service.js';
import {getCryptoPrices} from '../../../serverless-poc/tgcloud/lib/cryptos.js';
import {getMetalPrice,metalBreakdown} from '../../../serverless-poc/tgcloud/lib/metals.js';
import {VALID_CODES} from '../../../serverless-poc/tgcloud/lib/currencies.js';
import {originalSpreads} from '../../../serverless-poc/tgcloud/lib/legacy_live_rates.js';
import {selectOriginalBasis,historicalOriginalBasis} from '../../../serverless-poc/tgcloud/lib/legacy_rate_engine.js';
import {currencyUnit} from '../../../serverless-poc/tgcloud/lib/legacy_display.js';
import {fetchOriginalHistory} from '../../../serverless-poc/tgcloud/lib/legacy_compare.js';

export async function marketSnapshot() {
  const [refs,local,spreads,gold,silver,crypto] = await Promise.all([
    getReferenceRates().catch(() => null),getLocalMarketRates().catch(() => null),
    originalSpreads(),getMetalPrice('XAU').catch(() => null),
    getMetalPrice('XAG').catch(() => null),getCryptoPrices().catch(() => null),
  ]);
  const quotes = {};
  for (const code of VALID_CODES) {
    if (!local?.markets?.sarai_shahzada?.[code] && !refs?.rates[code]) continue;
    quotes[code] = selectOriginalBasis(code,refs?.rates || {},local?.markets || {},spreads);
  }
  const metals = {};
  for (const [symbol,datum] of [['XAU',gold],['XAG',silver]]) {
    if (datum) metals[symbol] = {...datum,rows:refs?.rates.usd ?
      metalBreakdown(symbol,datum.price,refs.rates.usd) : []};
  }
  if (!Object.keys(quotes).length && !gold && !silver && !crypto)
    throw Error('MARKETS_UNAVAILABLE');
  return {quotes,metals,crypto,reference:refs?.rates || {},referenceSource:refs?.source || null,
    fetchedAt:new Date().toISOString()};
}
export async function comparison(target,days,market) {
  const history = await fetchOriginalHistory(target,days);
  const gold = target === 'gold';
  const old = gold ? {basis:'reference',rate:history.reference_old} :
    historicalOriginalBasis(history.old_local,history.reference_old,target);
  const current = gold ? market.metals.XAU?.rows.find(row => row.karat === 24)?.afnGram :
    market.quotes[target]?.saraf_quote.basis_rate;
  const ratio = old.rate / current;
  const unit = currencyUnit(target);
  const compatible = old.rate > 0 && current > 0 && (unit === 1 || (ratio > 0.01 && ratio < 100));
  return {target,days,previous:compatible ? old.rate * unit : null,
    current:current > 0 ? current * unit : null, oldBasis:old.basis,
    currentBasis:gold ? 'reference' : market.quotes[target]?.saraf_quote.basis,
    percent:compatible ? (current / old.rate - 1) * 100 : null};
}
