export const services = [
  {page:'ads', category:'بازار', title:'بازار اعلانات', keywords:'ثبت اعلان جست‌وجو خرید فروش کالا موتر خانه خدمات'},
  {page:'market', category:'بازار', title:'نرخ ارزها', keywords:'دالر دلار کلدار روپیه تومان افغانی سرای شهزاده صرافی نرخ جهانی usd'},
  {page:'metals', category:'بازار', title:'طلا و نقره', keywords:'عیار فلزات هر گرم مثقال اونس gold silver'},
  {page:'convert', category:'ابزارها', title:'مبدل ارز', keywords:'تبدیل محاسبه نرخ ماشین حساب'},
  {page:'messages',category:'حساب',title:'پیام‌های من',keywords:'چت پاسخ خریدار فروشنده'},
  {page:'saved',category:'حساب',title:'ذخیره‌های من',keywords:'اعلانات پسندیده جست‌وجو'},
  {page:'help',category:'راهنما',title:'راهنما و پشتیبانی',keywords:'نصب پاکت ثبت اعلان راهنمای فروش'},
  {page:'reviews', category:'حساب', title:'نظر مشتریان', keywords:'دیدگاه امتیاز تجربه'},
];

function normalize(value) {
  return value.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک')
    .replace(/[\u064B-\u065F]/g,'').replace(/\u200c/g,' ').trim();
}

export function searchServices(query,category) {
  const words=normalize(query).split(/\s+/).filter(Boolean);
  return services.filter(service=>{
    const text=normalize([service.title,service.category,service.keywords].join(' '));
    return (!category || service.category===category) && words.every(word=>text.includes(word));
  });
}
