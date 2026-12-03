export const roots=Object.freeze({
 property:'ملک و خانه',vehicles:'وسایط نقلیه',electronics:'موبایل و وسایل دیجیتال',goods:'خانه و آشپزخانه',
 services:'خدمات',personal:'وسایل شخصی',leisure:'سرگرمی و ورزش',community:'اجتماع و رویدادها',
 industry:'ابزار و تجهیزات کاری',jobs:'کار و استخدام',other:'سایر اعلانات'
});
export const conditions={new:'نو',like_new:'در حد نو',used:'استفاده‌شده'};
export function supportsCondition(root){return ['vehicles','electronics','goods','personal','industry','leisure','other'].includes(root)}
export function rentalPeriod(category,sub){
 if(category!=='property'||!sub)return '';
 if(['temporary-rent','suite-apartment','villa','workspace'].includes(sub))return 'روزانه';
 return sub.endsWith('-rent')?'ماهانه':'';
}
