export const endpoint = 'https://cvernmhpnsgdtegvblyc.supabase.co/functions/v1/saraf-website-market';
export async function readMarket(params,signal) {
  const response = await fetch(endpoint + (params ? '?' + new URLSearchParams(params) : ''),{signal});
  if (!response.ok) throw Error('منبع نرخ فعلاً در دسترس نیست.');
  return response.json();
}
export const format = (n, digits=2) => Number.isFinite(n) ?
  n.toLocaleString('fa-AF',{maximumFractionDigits:digits}) : '—';
