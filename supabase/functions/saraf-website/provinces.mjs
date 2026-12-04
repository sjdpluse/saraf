// Shared canonical province values for UI and listing API.
const rows=[
['ارزگان','Uruzgan','Oruzgan','اورزگان'],['بادغیس','Badghis'],['بامیان','Bamyan','Bamian'],['بدخشان','Badakhshan'],['بغلان','Baghlan'],['بلخ','Balkh','مزار شریف','مزارشریف','Mazar-i-Sharif'],['پروان','Parwan'],['پکتیا','Paktia','Paktya'],['پکتیکا','Paktika'],['پنجشیر','Panjshir'],['تخار','Takhar'],['جوزجان','Jawzjan','Jowzjan'],['خوست','Khost'],['دایکندی','Daykundi','Daikundi'],['زابل','Zabul'],['سرپل','Sar-e Pol','Sar-e-Pul','Sarpol','سر پل'],['سمنگان','Samangan'],['غزنی','Ghazni'],['غور','Ghor'],['فاریاب','Faryab'],['فراه','Farah'],['کابل','Kabul'],['کاپیسا','Kapisa'],['کندهار','Kandahar','قندهار'],['کندز','Kunduz','قندوز','کندوز'],['کنر','Kunar','کنرها','کنر ها'],['لغمان','Laghman'],['لوگر','Logar','Lowgar'],['میدان وردک','Wardak','Maidan Wardak','وردک'],['ننگرهار','Nangarhar','جلال آباد','جلال‌آباد','Jalalabad'],['نورستان','Nuristan'],['نیمروز','Nimruz','Nimroz'],['هرات','Herat'],['هلمند','Helmand']
];
const normalize=v=>typeof v==='string'?v.trim().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[‌\s-]+/g,' ').toLowerCase():'';
export const provinces=Object.freeze(rows.map(r=>r[0]));
export function canonicalProvince(v){const value=normalize(v);return rows.find(row=>row.some(alias=>normalize(alias)===value))?.[0]||''}
export function provinceAliases(v){const name=canonicalProvince(v);return rows.find(r=>r[0]===name)?.slice()||[]}
