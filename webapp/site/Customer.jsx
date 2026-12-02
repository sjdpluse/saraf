import {lazy,useState} from 'react';
const Buy = lazy(()=>import('../src/pages/Buy'));
const Sell = lazy(()=>import('../src/pages/Sell'));
const Orders = lazy(()=>import('../src/pages/Orders'));
const Kyc = lazy(()=>import('../src/pages/Kyc'));
const Reviews = lazy(()=>import('../src/pages/Reviews'));
const Terms = lazy(()=>import('../src/pages/Terms'));
const Notifications = lazy(()=>import('../src/pages/OriginalNotifications'));
const JustMarkets = lazy(()=>import('../src/pages/JustMarkets'));
const Guide = lazy(()=>import('../src/pages/JustMarketsGuide'));
const Verification = lazy(()=>import('../src/pages/JustMarketsVerification'));
const Deposit = lazy(()=>import('../src/pages/JustMarketsDeposit'));
import Toast from '../src/components/Toast';
import TradeLayout from './TradeLayout';
import '../src/index.css';
import '../src/ui.css';
import '../src/flow-refinements.css';
import '../src/justmarkets.css';

const pages={orders:Orders,reviews:Reviews,terms:Terms,notifications:Notifications,
  justmarkets:JustMarkets,'justmarkets-guide':Guide,'justmarkets-verification':Verification,'justmarkets-deposit':Deposit};
export default function Customer({page,navigate,asset,setAsset,resume,setResume,startTransaction}) {
  const [error,showError]=useState(null);
  function kyc(mode,state,threshold) {setResume({target:page,mode,state,threshold});navigate('kyc')}
  let view;
  if(page==='buy'||page==='sell') {
    const Form=page==='buy'?Buy:Sell;
    view=<Form website Layout={TradeLayout} key={page+asset} asset={asset} onSelectAsset={setAsset} navigate={navigate} showError={showError}
      resumeState={resume?.target===page?resume.state:null} onResumeConsumed={()=>setResume(null)}
      onNeedProfile={s=>kyc('profile',s)} onNeedVerification={(s,t)=>kyc('verify',s,t)}/>;
  } else if(page==='kyc') {
    view=<Kyc mode={resume?.mode||'profile'} thresholdUsd={resume?.threshold||250} showError={showError}
      onComplete={()=>navigate(resume?.target||'market')} onCancel={()=>{const target=resume?.target;setResume(null);navigate(target||'market')}}/>;
  } else if(page==='about') {
    view=<article className="sw-about"><h1>دربارهٔ پاکت</h1><p>پاکت بازار دیجیتال افغانستان است. در آن می‌توانید کالا، موتر، ملک، فرصت کاری یا خدمات خود را معرفی کنید و بر اساس شهر و دسته‌بندی دنبال اعلان بگردید.</p><p>در بخش بازار ارز، نرخ‌ها و خدمات خرید و فروش تتر به افغانی در دسترس شماست. بعد از ثبت می‌توانید وضعیت آن را از حساب خود پیگیری کنید.</p><a href="/orders">سفارش‌های من</a></article>;
  } else {
    const Page=pages[page];
    view=Page?<Page website {...{navigate,showError,startTransaction}}/>:null;
  }
  return <div className="sw-customer">{view}<Toast message={error} onClose={()=>showError(null)}/></div>;
}
