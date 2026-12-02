import {ArrowsLeftRight,CurrencyCircleDollar,Scales,Coins,ChartLine,Wallet} from './icons';
import {marketNames} from './marketsNav';
import {plainClick} from './routes.mjs';
import './market.css';
const icons={market:CurrencyCircleDollar,metals:Scales,crypto:Coins,convert:ArrowsLeftRight,history:ChartLine,buy:Wallet};
export default function MarketNav({page,startTransaction}){
 const trade=page==='buy'||page==='sell';
 const links=[...Object.entries(marketNames),['buy','خرید و فروش تتر']];
 return <nav className="pk-market-nav" aria-label="بازارها و ابزارها">{links.map(([id,name])=>{
 const Icon=icons[id],active=id===page||(id==='buy'&&trade);
 return <a key={id} href={'/'+(id==='buy'&&trade?page:id)} aria-current={active?'page':undefined}
 onClick={id==='buy'&&!trade&&startTransaction?e=>{if(plainClick(e)){e.preventDefault();startTransaction('buy')}}:undefined}><Icon size={21}/><span>{name}</span></a>
 })}</nav>;
}
