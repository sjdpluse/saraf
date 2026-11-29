export const services = [
  {page:'ads', category:'بازار', title:'بازار اعلانات', keywords:'ثبت اعلان جست‌وجو خرید فروش کالا موتر خانه خدمات'},
  {page:'market', category:'بازار', title:'نرخ ارزها', keywords:'دالر دلار کلدار روپیه تومان افغانی سرای شهزاده صرافی نرخ جهانی usd'},
  {page:'metals', category:'بازار', title:'طلا و نقره', keywords:'عیار فلزات هر گرم مثقال اونس gold silver'},
  {page:'crypto', category:'بازار', title:'نرخ رمزارزها', keywords:'بیت کوین اتریوم ارز دیجیتال btc eth'},
  {page:'buy', category:'معامله', title:'خرید تتر', keywords:'خرید USDT USDC پرداخت افغانی'},
  {page:'sell', category:'معامله', title:'فروش تتر', keywords:'فروش USDT USDC دریافت افغانی'},
  {page:'convert', category:'ابزارها', title:'مبدل ارز', keywords:'تبدیل محاسبه نرخ ماشین حساب'},
  {page:'history', category:'ابزارها', title:'مقایسه با گذشته', keywords:'تاریخچه سابقه تغییر قیمت نرخ'},
  {page:'orders', category:'حساب', title:'سفارش‌های من', keywords:'پیگیری سفارش وضعیت معامله کارت'},
  {page:'reviews', category:'حساب', title:'نظر مشتریان', keywords:'دیدگاه امتیاز تجربه'},
  {page:'justmarkets', category:'ابزارها', title:'JustMarkets', keywords:'جاست مارکتس بروکر فارکس'},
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
