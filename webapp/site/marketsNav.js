
export const marketNames=Object.freeze({market:'نرخ ارزها',metals:'طلا و نقره',crypto:'رمزارزها',convert:'مبدل ارز',history:'مقایسه با گذشته'});
export const marketSection='بازارهای مالی';
export const marketPages=Object.freeze(Object.keys(marketNames));
export function isFinanceSection(page){return marketPages.includes(page)||page==='buy'||page==='sell'}
