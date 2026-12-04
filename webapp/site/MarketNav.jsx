import {ArrowsLeftRight,CurrencyCircleDollar,Scales} from './icons';
import {marketNames} from './marketsNav';
import './market.css';
const icons={market:CurrencyCircleDollar,metals:Scales,convert:ArrowsLeftRight};
export default function MarketNav({page}){
 return <nav className="pk-market-nav" aria-label="بازارها و ابزارها">{Object.entries(marketNames).map(([id,name])=>{
 const Icon=icons[id];
 return <a key={id} href={'/'+id} aria-current={id===page?'page':undefined}><Icon size={21}/><span>{name}</span></a>
 })}</nav>;
}
