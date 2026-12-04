import {useEffect,useState} from 'react';
import {photos,planQuestions} from './commerceContent.mjs';
import {Storefront,ClipboardText,ChatCircleDots} from './icons';

export function MerchantPhoto({kind,priority=false}){
  const {src,small,alt}=photos[kind];
  return <img className="pk-editorial-photo" src={src} srcSet={small+' 640w, '+src+' 1280w'}
    sizes="(max-width: 720px) 100vw, (max-width: 1200px) 52vw, 620px" alt={alt}
    width="1280" height="853" decoding="async" loading={priority?'eager':'lazy'}/>;
}
function Actions({primary,secondary}){
  return <div className="pk-editorial-actions"><a className="pk-editorial-button" href={primary[0]}>{primary[1]}</a>
    {secondary&&<a className="pk-editorial-link" href={secondary[0]}>{secondary[1]}</a>}</div>;
}
export function About(){
  return <main className="sw-wrap pk-editorial">
    <section className="pk-story-hero">
      <div className="pk-story-lead"><p className="pk-kicker">دربارهٔ پاکت</p>
        <h1>از دکان شما تا موبایل مشتری</h1>
        <p>خریدار می‌خواهد بداند چه دارید، قیمتش چند است و در کدام ولایت پیدایتان کند. پاکت بازار خرید و فروش افغانستان است. این معلومات را یک‌بار در اعلان بنویسید تا هر مشتری از همان‌جا با شما گفت‌وگو کند.</p>
        <Actions primary={['/ad-new','اعلان رایگان ثبت کنید']} secondary={['/ads','گشتن در بازار']}/>
      </div><div className="pk-story-photo"><MerchantPhoto kind="seller" priority/></div>
    </section>
    <section className="pk-story-intro"><p className="pk-kicker">چرا پاکت را ساختیم؟</p><div>
      <h2>«عکس و قیمت را دوباره می‌فرستید؟»</h2>
      <p>در گفت‌وگوهای پراکنده، عکس جنس زیر پیام‌های تازه می‌ماند و فروشنده به یک پرسش چند بار جواب می‌دهد. در پاکت هر جنس صفحهٔ خودش را دارد. خریدار عکس، قیمت و محل را کنار هم می‌بیند؛ گفت‌وگو از جایی شروع می‌شود که واقعاً به پاسخ شما نیاز دارد.</p>
    </div></section>
    <section className="pk-story-feature"><div className="pk-story-photo"><MerchantPhoto kind="product"/></div>
      <div><p className="pk-kicker">برای فروشنده</p><h2>مشتری که یک جنس را پسندید، بقیهٔ دکان را هم نشانش دهید</h2>
        <p>برای یک قلم جنس، ثبت اعلان رایگان کافی است. وقتی چندین جنس دارید، با پلن فروشنده همهٔ اعلان‌های فعال را زیر نام، عکس و معرفی دکان جمع کنید. یک لینک اختصاصی دارید که می‌توانید در واتساپ یا روی کارت دکان شریک کنید.</p>
        <p>عضویت ماهانه ۲۵۰ افغانی است و ساخت و میزبانی ویترین را پوشش می‌دهد. برای بالا آوردن یک اعلان هم می‌توانید پیش از پرداخت، تعرفهٔ بوست اعضا را ببینید.</p>
        <a className="pk-editorial-link" href="/plans">دیدن امکانات و قیمت پلن فروشنده</a>
      </div></section>
    <section className="pk-story-tools"><div><p className="pk-kicker">برای خریدار</p><h2>از پیدا کردن جنس تا هماهنگی تحویل</h2></div>
      <div><p>از ولایت و دستهٔ دلخواه‌تان شروع کنید. اعلان‌های مناسب را ذخیره کنید، از داخل همان اعلان به فروشنده پیام بدهید و پیش از توافق، قیمت و شرایط تحویل را بپرسید. در ویترین فروشگاه می‌توانید درخواست خریدتان را هم پیگیری کنید.</p>
      <p>اگر قیمت با ارز دیگری نوشته شده، نرخ بازار و مبدل ارز پاکت برای مقایسه در دسترس‌اند.</p><a className="pk-editorial-link" href="/directory">پیدا کردن خدمت مورد نیازم</a></div>
    </section>
  </main>;
}
const benefits=[
  [Storefront,'ویترین با نام دکان‌تان','نام، عکس، شهر و معرفی دکان در کنار همهٔ اعلان‌های فعال‌تان نمایش داده می‌شود.'],
  [ClipboardText,'یک آدرس برای تمام جنس‌ها','آدرس دلخواهِ موجود را یک‌بار انتخاب کنید. با نشر یک اعلان تازه، همان لینک مشتری را به ویترین به‌روز شما می‌رساند.'],
  [ChatCircleDots,'درخواست‌های خرید در پنل شما','خریدار از صفحهٔ جنس درخواست می‌فرستد. در پنل پاسخ دهید و زمان و محل تحویل را در گفت‌وگو هماهنگ کنید.'],
];
const afn=n=>Number(n).toLocaleString('fa-AF')+' افغانی';
function PromotionRates(){
  const [plans,setPlans]=useState(null),[failed,setFailed]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    import('./listings').then(({request})=>request({sellerPlans:1},null,c.signal)).then(rows=>{
      if(!c.signal.aborted&&Array.isArray(rows))setPlans(rows);
    }).catch(()=>{if(!c.signal.aborted)setFailed(true)});
    return ()=>c.abort();
  },[]);
  const boost=plans?.find(p=>p.kind==='boost'),featured=plans?.find(p=>p.kind==='featured');
  return <section className="pk-rate-section"><p className="pk-kicker">خدمات اختیاری برای یک اعلان</p>
    <h2>کدام اعلان به دیده‌شدن دوباره نیاز دارد؟</h2>
    <div className="pk-rate-grid"><article><h3>بوست یا بالا آوردن اعلان</h3>
      <p>پس از تأیید پرداخت، اعلان یک‌بار به ابتدای فهرست تازه‌ترین‌ها می‌آید. مبلغ تخفیف پلن فروشنده را مدیر پاکت تعیین می‌کند. قیمت نهایی هنگام انتخاب اعلان نمایش داده می‌شود.</p>
      {boost&&(boost.enabled?<dl className="pk-rate-facts"><dt>قیمت عادی</dt><dd>{afn(boost.standard_amount_afn)}</dd><dt>تخفیف فعلی اعضا</dt><dd>{afn(boost.member_discount_afn)}</dd><dt>قیمت برای اعضا</dt><dd>{afn(boost.standard_amount_afn-boost.member_discount_afn)}</dd></dl>:<p>فروش بوست فعلاً بسته است.</p>)}
      <a className="pk-editorial-link" href="/my-ads">انتخاب اعلان برای بوست</a></article>
      <article><h3>اعلان ویژه</h3><p>اعلان نشان ویژه می‌گیرد، یک‌بار بالا می‌آید و برای مدت درج‌شده، به نوبت در جایگاه‌های ویژهٔ نتایج مرتبط نمایش داده می‌شود.</p>
      {featured&&(featured.enabled?<p className="pk-rate-value">{afn(featured.amount_afn)} برای {Number(featured.days).toLocaleString('fa-AF')} روز</p>:<p>فروش اعلان ویژه فعلاً بسته است.</p>)}
      <a className="pk-editorial-link" href="/my-shop?tab=promotions">دیدن ارتقاهای اعلان</a></article></div>
    {failed&&<p role="status">تعرفهٔ امروز دریافت نشد. پیش از پرداخت، قیمت را در صورتحساب اعلان ببینید.</p>}
  </section>;
}
export function Plans(){
  return <main className="sw-wrap pk-editorial">
    <section className="pk-plan-hero"><div><p className="pk-kicker">پلن فروشندهٔ پاکت</p><h1>تمام دکان‌تان در یک لینک</h1>
      <p>به‌جای فرستادن عکس هر جنس برای هر مشتری، یک‌بار ویترین را بچینید. مشتری لینک دکان‌تان را باز می‌کند، جنس‌ها را می‌بیند و برای همان چیزی که می‌خواهد پیام یا درخواست خرید می‌فرستد.</p></div>
      <aside className="pk-price-box"><h2>عضویت فروشنده</h2><p className="pk-price"><strong>۲۵۰</strong> افغانی در ماه</p><p>ساخت، میزبانی و لینک اختصاصی ویترین در همین مبلغ شامل است.</p>
      <Actions primary={['/my-shop?tab=membership','دریافت صورتحساب عضویت']}/><small>فعال‌سازی پس از تأیید رسید حساب‌پی</small></aside>
    </section>
    <section className="pk-benefits"><h2>با عضویت چه چیزی در اختیار دارید؟</h2><div>{benefits.map(([Icon,title,description])=><article key={title}><Icon size={27}/><h3>{title}</h3><p>{description}</p></article>)}</div></section>
    <section className="pk-free"><div><h2>برای فروش یک جنس از اینجا شروع کنید</h2><p>با حساب رایگان، اعلان نشر کنید و پیام خریداران را دریافت کنید. هر وقت به ویترین و آدرس دکان نیاز داشتید، می‌توانید پلن فروشنده را فعال کنید.</p></div><a className="pk-editorial-link" href="/ad-new">ثبت اعلان رایگان</a></section>
    <PromotionRates/>
    <section className="pk-questions"><h2>پیش از عضویت</h2><div>{planQuestions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
  </main>;
}
