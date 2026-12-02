export const marketNames=Object.freeze({market:'نرخ ارزها',metals:'طلا و نقره',convert:'مبدل ارز'});
export const marketSection='بازارهای مالی';
export const marketPages=Object.freeze(Object.keys(marketNames));
export function isFinanceSection(page){return marketPages.includes(page)}
