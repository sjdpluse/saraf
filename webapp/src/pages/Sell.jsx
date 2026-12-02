import { useEffect, useMemo, useRef, useState } from "react";
import {
  CaretRight,
  TrendDown,
  Buildings,
  Bank,
  UploadSimple,
  CheckCircle,
  Warning,
  ClipboardText,
  House,
  ChatCircleDots,
  Headset,
  ArrowRight,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { api, ApiError } from "../lib/api";
import {latinDigits} from "../lib/digits.mjs";
import {rememberOriginalOrderCard,dispatchOriginalOrderCard} from "../lib/originalAutoOrderCard";
import { hapticSuccess, hapticError, openTelegramChat } from "../lib/telegram";
import CopyRow from "../components/CopyRow";
import OrderReview from "../components/OrderReview";
import { assetLogo, ASSET_NAMES_FA, normalizeAsset } from "../lib/brand";
import NetworkOption from "../components/NetworkOption";
import InPersonPass from "../components/InPersonPass";
import { WhatsAppActionButton } from "../components/WhatsAppSupport";
import { generateInPersonCode } from "../lib/inPerson";
import AssetSelector from "../components/AssetSelector";

const EXCHANGES = ["Binance", "Bybit", "OKX", "KuCoin"];
const AZIZI_LOGO_URL = "https://i.postimg.cc/Y2FRCN2z/azizi.png";
const HESABPAY_LOGO_URL = "https://i.postimg.cc/63khhqcm/hesab.png";
const AZIZI_MIN_AMOUNT = 500;
const STEPS = ["amount", "quote", "exchange", "network", "deposit", "txproof", "receive", "bank", "review", "done"];

const providerLogoStyle = {
  width: 34,
  height: 34,
  objectFit: "contain",
  borderRadius: 8,
  background: "#fff",
};

function receiveLabel(method) {
  if (method === "in_person") return "دریافت حضوری";
  if (method === "online_hesabpay") return "حساب‌پی";
  if (method === "online_azizi") return "عزیزی بانک";
  return "—";
}

function resolveNetwork(input, networks) {
  const q = String(input || "").trim().toLowerCase();
  if (!q) return null;
  return networks.find((item) => item.code.toLowerCase() === q || item.label.toLowerCase() === q) || null;
}

const MiniLayout=({children})=><div className="app-shell">{children}</div>;
export default function Sell({website=false, Layout=MiniLayout, asset = "USDT", onSelectAsset, navigate, showError, resumeState, onResumeConsumed, onNeedProfile, onNeedVerification }) {
  const selectedAsset = normalizeAsset(asset);
  const coinLogo = assetLogo(selectedAsset);
  const coinName = ASSET_NAMES_FA[selectedAsset];

  const [stepIdx, setStepIdx] = useState(0);
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [exchange, setExchange] = useState(null);
  const [exchangeCustom, setExchangeCustom] = useState("");
  const [network, setNetwork] = useState(null);
  const [networkCustom, setNetworkCustom] = useState("");
  const [txProof, setTxProof] = useState("");
  const [txProofUploading, setTxProofUploading] = useState(false);
  const [txProofUrl, setTxProofUrl] = useState(null);
  const [receiveMethod, setReceiveMethod] = useState(null);
  const [showInPersonPass, setShowInPersonPass] = useState(false);
  const [inPersonCode] = useState(() => generateInPersonCode());
  const [showOnlineProviders, setShowOnlineProviders] = useState(false);
  const [bankInfo, setBankInfo] = useState("");
  const [stablecoinConfig, setStablecoinConfig] = useState(null);
  const [configAttempt,setConfigAttempt]=useState(0),[configError,setConfigError]=useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [cardPreviewUrl, setCardPreviewUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLock=useRef(false);
  const previewRef=useRef(null);
  useEffect(()=>()=>{if(previewRef.current)URL.revokeObjectURL(previewRef.current)},[]);
  const [orderCode, setOrderCode] = useState(null);
  const [orderId,setOrderId]=useState(null);
  const [cardDelivery,setCardDelivery]=useState('idle');
  const [cardDeliveryReason,setCardDeliveryReason]=useState('');
  async function deliverCard(id,code){
    setCardDelivery('sending');
    setCardDeliveryReason('');
    const job={order_id:Number(id),order_code:String(code),action:'sell',
      asset:selectedAsset,amount:parseFloat(amount)};
    try{
      const {state}=await dispatchOriginalOrderCard(
        job,request=>api.deliverOriginalOrderCard(request));
      setCardDelivery(state);
    }catch(err){
      // The canonical financial order was already committed. Never repeat
      // order.buy/order.sell to recover from a Telegram photo delivery error.
      setCardDeliveryReason(String(err?.code||err?.message||'CARD_DELIVERY_UNAVAILABLE').slice(0,100));
      setCardDelivery('failed');
    }
  }

  const step = STEPS[stepIdx];
  const networks = stablecoinConfig?.[selectedAsset]?.sell_networks || [];
  const finalExchange = exchange === "other" ? exchangeCustom.trim() : exchange;
  const finalNetwork = network === "other" ? resolveNetwork(networkCustom, networks)?.code : network;
  const selectedNetworkInfo = networks.find((item) => item.code === finalNetwork) || null;
  const walletForNetwork = selectedNetworkInfo?.deposit_address || null;
  const canUseAzizi = Number(amount) > AZIZI_MIN_AMOUNT;

  useEffect(()=>{
    let active=true;
    setConfigError(false);
    api.getStablecoinConfig().then(value=>{if(active)setStablecoinConfig(value)}).catch(e=>{
      if(!active)return;
      setConfigError(true);
      if(!website)showError(e instanceof ApiError?e.message:"دریافت شبکه‌های پشتیبانی‌شده ناموفق بود.");
    });
    return()=>{active=false};
  },[configAttempt]);

  useEffect(() => {
    if (resumeState?.amount && resumeState?.quote && normalizeAsset(resumeState.asset) === selectedAsset) {
      setAmount(String(resumeState.amount));
      setQuote(resumeState.quote);
      checkGateAndProceed(resumeState.amount, resumeState.quote);
      onResumeConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const networkLabel = useMemo(() => {
    const item = networks.find((n) => n.code === finalNetwork);
    return item ? `${item.label} (${item.code})` : finalNetwork || "—";
  }, [networks, finalNetwork]);

  function clearPreview() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current=null;
    setCardPreviewUrl(null);
  }

  function goBack() {
    if (website&&step==='review'){backFromReview();return}
    if (stepIdx === 0) navigate(website?"market":"home");
    else setStepIdx((i) => i - 1);
  }

  function backFromReview() {
    clearPreview();
    setStepIdx(receiveMethod === "in_person" ? 6 : 7);
  }

  async function fetchQuote() {
    const amt = website&&/^\d+(?:\.\d+)?$|^\.\d+$/.test(amount)?Number(amount):website?NaN:parseFloat(amount);
    if (!Number.isFinite(amt) || amt <= 0) return showError("لطفاً یک مقدار معتبر وارد کنید.");
    setLoadingQuote(true);
    try {
      const q = await api.getQuote("sell", amt, selectedAsset);
      setQuote(q);
      setStepIdx(1);
    } catch (e) {
      showError(e instanceof ApiError ? e.message : "خطا در دریافت نرخ.");
    } finally {
      setLoadingQuote(false);
    }
  }

  async function checkGateAndProceed(amt, q) {
    setCheckingProfile(true);
    try {
      const profile = await api.getProfile();
      const resumeData = { asset: selectedAsset, amount: amt, quote: q };
      if (!profile.has_basic_profile) return onNeedProfile?.(resumeData);
      const threshold = profile.identity_verification_threshold_usd || 250;
      if (amt > threshold && !profile.has_identity_verification) return onNeedVerification?.(resumeData, threshold);
      setStepIdx(2);
    } catch (e) {
      showError(e instanceof ApiError ? e.message : "خطا در بررسی وضعیت پروفایل.");
    } finally {
      setCheckingProfile(false);
    }
  }

  function chooseExchange(ex) {
    setExchange(ex);
    if (ex === "other") {
      setExchangeCustom("");
      return;
    }
    setStepIdx(3);
  }

  function continueCustomExchange() {
    if (!exchangeCustom.trim()) return showError("نام صرافی یا کیف پول را وارد کنید.");
    setStepIdx(3);
  }

  function chooseNetwork(code) {
    setNetwork(code);
    if (code === "other") {
      setNetworkCustom("");
      return;
    }
    setStepIdx(4);
  }

  function continueCustomNetwork() {
    if (!networkCustom.trim()) return showError("نام شبکه را وارد کنید.");
    const resolved = resolveNetwork(networkCustom, networks);
    if (!resolved) return showError(`این شبکه برای فروش ${selectedAsset} در صراف فعال نیست.`);
    setNetwork(resolved.code);
    setStepIdx(4);
  }

  async function handleProofFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setTxProofUploading(true);
    try {
      const res = await api.uploadReceipt(file);
      setTxProofUrl(res.url);
    } catch (err) {
      showError(err instanceof ApiError ? err.message : "آپلود رسید ناموفق بود.");
    } finally {
      setTxProofUploading(false);
    }
  }

  function chooseReceive(method) {
    if (method === "in_person") {
      setShowOnlineProviders(false);
      setReceiveMethod("in_person");
      setShowInPersonPass(true);
      return;
    }
    if (method === "online") {
      setReceiveMethod(null);
      setShowOnlineProviders(true);
      return;
    }
    setShowOnlineProviders(false);
    setReceiveMethod(method);
    prepareReview(method);
  }

  function chooseOnlineProvider(provider) {
    if (provider === "azizi" && !canUseAzizi) {
      showError(`عزیزی بانک فقط برای معاملات بیشتر از ${AZIZI_MIN_AMOUNT} ${selectedAsset} فعال است.`);
      return;
    }
    setBankInfo("");
    setReceiveMethod(provider === "hesabpay" ? "online_hesabpay" : "online_azizi");
    setStepIdx(7);
  }

  async function prepareReview(methodOverride) {
    const method = methodOverride || receiveMethod;
    const proof = txProofUrl || txProof.trim();
    if (!proof) return showError("لطفاً کد تراکنش (TxID) یا رسید تراکنش را وارد کنید.");
    if (!finalExchange) return showError("نام صرافی یا کیف پول الزامی است.");
    if (!finalNetwork || !walletForNetwork) return showError("یک شبکهٔ دریافت فعال را انتخاب کنید.");
    if (!method) return showError("روش دریافت مبلغ را انتخاب کنید.");
    if (method.startsWith("online_") && !bankInfo.trim()) {
      return showError(method === "online_hesabpay" ? "شماره حساب‌پی خود را وارد کنید." : "معلومات حساب عزیزی بانک را وارد کنید.");
    }

    setPreviewLoading(true);
    clearPreview();
    try {
      const blob = await api.getCardPreview({
        action: "sell",
        asset: selectedAsset,
        amount: parseFloat(amount),
        exchange_name: finalExchange,
        network: finalNetwork,
      });
      previewRef.current=URL.createObjectURL(blob);
      setCardPreviewUrl(previewRef.current);
      setStepIdx(8);
    } catch (err) {
      showError(err instanceof ApiError ? err.message : "آماده‌سازی صفحهٔ بررسی ناموفق بود.");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function submitOrder() {
    if(submitLock.current)return;
    submitLock.current=true;
    const proof = txProofUrl || txProof.trim();
    setSubmitting(true);
    try {
      const res = await api.createSellOrder({
        asset: selectedAsset,
        amount: parseFloat(amount),
        exchange_name: finalExchange,
        network: finalNetwork,
        tx_proof: proof,
        receive_method: receiveMethod,
        bank_info: receiveMethod?.startsWith("online_") ? bankInfo.trim() : null,
        in_person_code: receiveMethod === "in_person" ? inPersonCode : null,
      });
      clearPreview();
      // Queue the already-committed order FIRST, before any UI transition.
      // If the user closes Telegram, the card is retried automatically
      // on their next Mini App opening without a second confirmation tap.
      rememberOriginalOrderCard({
        order_id:Number(res.order_id),order_code:String(res.order_code),
        action:'sell',asset:selectedAsset,amount:parseFloat(amount),
      });
      setOrderId(res.order_id);
      setOrderCode(res.order_code);
      setStepIdx(9);
      hapticSuccess();
      // Send the committed order's signed customer card and independent
      // canonical-data captions to the customer and authorized admins.
      // No retry of the financial RPC. The delivery service deduplicates
      // per order and recipient, including uncertain Telegram responses.
      await deliverCard(res.order_id,res.order_code);
    } catch (err) {
      hapticError();
      if (err instanceof ApiError && err.code === "IDENTITY_VERIFICATION_REQUIRED") {
        onNeedVerification?.({ asset: selectedAsset, amount: parseFloat(amount), quote });
        return;
      }
      showError(err instanceof ApiError ? err.message : "ثبت سفارش ناموفق بود.");
    } finally {
      submitLock.current=false;
      setSubmitting(false);
    }
  }

  const isHesabPay = receiveMethod === "online_hesabpay";
  const feeUsd = Number(quote?.fee_usd ?? 0);
  const feeAfn = Number(quote?.fee_afn ?? 0);
  const grossAfn = Number(quote?.base_afn ?? 0);
  const proofLabel = txProofUrl ? "تصویر رسید بارگذاری‌شده" : txProof.trim();

  return (
    <Layout action="sell" asset={selectedAsset} amount={amount} quote={quote} step={step} busy={loadingQuote||checkingProfile||txProofUploading||previewLoading||submitting} onBack={goBack} exchange={finalExchange} network={networkLabel} method={receiveLabel(receiveMethod)}>
      {!website&&<div className="header">
        {step !== "done" ? <button className="back-btn" onClick={goBack} aria-label="بازگشت"><CaretRight size={18} weight="bold" /></button> : <div className="header-spacer" />}
        <h1><TrendDown size={18} className="header-icon" weight="bold" /> فروش {selectedAsset}</h1>
        <div className="header-spacer" />
      </div>}

      {!website&&step !== "done" && <div className="stepper">{STEPS.slice(0, -1).map((s, i) => <div key={s} className={`dot ${i <= stepIdx ? "active" : ""}`} />)}</div>}

      {step === "amount" && (
        <div className="card animate-in">
          <AssetSelector value={selectedAsset} onChange={onSelectAsset} />
          <div className="field"><label className="field-label" htmlFor="trade-amount">چند {selectedAsset} می‌خواهید بفروشید؟</label><div className="amount-field"><input className="input num" type={website?"text":"number"} inputMode="decimal" autoComplete="off" id="trade-amount" placeholder="مثال: 100" value={amount} onChange={(e) => setAmount(website?latinDigits(e.target.value).replace(/٫/g,"."):e.target.value)} /><span className="amount-badge"><img src={coinLogo} alt={selectedAsset} style={{ borderRadius: "50%" }} /></span></div><div className="notice" style={{ marginTop: 10 }}>{coinName} ({selectedAsset})</div></div>
          <button className="btn btn-sell" onClick={fetchQuote} disabled={loadingQuote}>{loadingQuote ? <span className="spinner" /> : "محاسبهٔ نرخ"}</button>
        </div>
      )}

      {step === "quote" && quote && (
        <div className="card animate-in">
          <div className="quote-box"><div className="quote-row"><span>مقدار درخواستی</span><span className="value num" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><img src={coinLogo} alt="" className="tether-badge" style={{ borderRadius: "50%" }} />{Number(amount).toLocaleString('en-US')} {selectedAsset}</span></div><div className="quote-row"><span>مبلغ قابل دریافت به دالر</span><span className="value num">${Number(quote.receivable_usd ?? quote.total_usd ?? amount).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span></div><div className="quote-row"><span>نرخ دالر</span><span className="value num">{quote.usd_rate.toLocaleString('en-US')} افغانی</span></div>{feeUsd > 0 && <><div className="quote-row"><span>مبلغ پایه</span><span className="value num">{grossAfn.toLocaleString('en-US')} افغانی</span></div><div className="quote-row"><span>کارمزد صراف</span><span className="value num">−$ {feeUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })} • −{feeAfn.toLocaleString('en-US')} افغانی</span></div></>}<div className="quote-total sell"><span className="label">مبلغ قابل دریافت</span><span className="amount num">{quote.total_afn.toLocaleString('en-US')} ؋</span></div></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}><button className="btn btn-sell" onClick={() => checkGateAndProceed(parseFloat(amount), quote)} disabled={checkingProfile}>{checkingProfile ? <span className="spinner" /> : <>ادامهٔ درخواست فروش <ArrowRight size={16} weight="bold" /></>}</button>{!website && <div className="help-actions-grid"><button className="btn btn-outline" onClick={() => openTelegramChat("SJDPLUS", `سلام، در مورد خرید و فروش ${selectedAsset} در صراف معلومات بیشتر می‌خواهم.`)}><ChatCircleDots size={17} /> اطلاعات بیشتر</button><button className="btn btn-outline" onClick={() => openTelegramChat("SJDPLUS", `سلام، برای خرید و فروش ${selectedAsset} در صراف به پشتیبانی نیاز دارم.`)}><Headset size={17} /> پشتیبانی</button><WhatsAppActionButton mode="support" asset={selectedAsset} /></div>}</div>
        </div>
      )}

      {step === "exchange" && (
        <div className="card animate-in">
          <label className="field-label">{selectedAsset} را از کدام صرافی یا کیف پول ارسال می‌کنید؟</label>
          <div className="choice-row" style={{ marginTop: 4 }}>{EXCHANGES.map((ex) => <button key={ex} className={`choice-btn ${exchange === ex ? "selected" : ""}`} onClick={() => chooseExchange(ex)}>{ex}</button>)}</div>
          <div style={{ marginTop: 10 }}><button className={`choice-btn ${exchange === "other" ? "selected" : ""}`} style={{ width: "100%" }} onClick={() => chooseExchange("other")}>صرافی / کیف پول دیگر</button></div>
          {exchange === "other" && <><input className="input" style={{ marginTop: 12 }} placeholder="نام صرافی یا کیف پول" value={exchangeCustom} onChange={(e) => setExchangeCustom(e.target.value)} /><button className="btn btn-sell" style={{ marginTop: 12 }} onClick={continueCustomExchange} disabled={!exchangeCustom.trim()}>ادامه</button></>}
        </div>
      )}

      {step === "network" && website&&!stablecoinConfig&&(<div className="card" role="status">{configError?<><p>دریافت شبکه‌ها ممکن نشد.</p><button className="btn btn-outline" onClick={()=>setConfigAttempt(n=>n+1)}>تلاش دوباره</button></>:<p>در حال دریافت شبکه‌ها…</p>}</div>)}
      {step === "network" && (!website||stablecoinConfig) && (
        <div className="card animate-in">
          <label className="field-label">شبکهٔ ارسال {selectedAsset}</label>
          {networks.length === 0 ? (
            <div className="notice warn"><Warning size={16} weight="fill" />در حال حاضر آدرس دریافت صراف برای فروش {selectedAsset} تنظیم نشده است. تا زمان تنظیم آدرس، فروش این دارایی {website?"":"از طریق مینی‌اپ "}ثبت نمی‌شود.</div>
          ) : (
            <>
              <div className="notice" style={{ marginBottom: 12 }}>فقط شبکه‌هایی نمایش داده می‌شوند که آدرس دریافت صراف برای همان {selectedAsset} تنظیم شده باشد.</div>
              <div className="network-option-list" style={{ marginTop: 4 }}>{networks.map((item) => <NetworkOption key={item.code} item={item} selected={network === item.code} onClick={() => chooseNetwork(item.code)} />)}</div>
              <div style={{ marginTop: 10 }}><button className={`choice-btn ${network === "other" ? "selected" : ""}`} style={{ width: "100%" }} onClick={() => chooseNetwork("other")}><MagnifyingGlass size={16} /> وارد کردن نام شبکه</button></div>
              {network === "other" && <><input className="input" style={{ marginTop: 12 }} placeholder="نام شبکه" value={networkCustom} onChange={(e) => setNetworkCustom(e.target.value)} /><button className="btn btn-sell" style={{ marginTop: 12 }} onClick={continueCustomNetwork} disabled={!networkCustom.trim()}>بررسی و ادامه</button></>}
            </>
          )}
        </div>
      )}

      {step === "deposit" && (
        <div className="card animate-in"><div className="notice" style={{ marginBottom: 14 }}>لطفاً مقدار <b className="num">{amount} {selectedAsset}</b> را دقیقاً روی شبکهٔ <b>{networkLabel}</b> به آدرس زیر ارسال کنید:</div><div className="info-box" style={{ marginBottom: 14 }}><CopyRow value={walletForNetwork} /></div><div className="notice warn" style={{ marginBottom: 16 }}><Warning size={16} className="notice-icon" weight="fill" />دارایی و شبکه باید دقیقاً با همین مشخصات مطابقت داشته باشند. انتقال روی شبکهٔ دیگر ممکن است قابل بازیابی نباشد.</div><button className="btn btn-sell" onClick={() => setStepIdx(5)}>{selectedAsset} را ارسال کردم، ادامه</button></div>
      )}

      {step === "txproof" && (
        <div className="card animate-in"><label className="field-label">کد تراکنش (TxID) را وارد کنید یا عکس رسید را بارگذاری کنید</label><input className="input num" placeholder="TxID (اختیاری اگر عکس رسید بارگذاری می‌کنید)" value={txProof} onChange={(e) => setTxProof(e.target.value)} style={{ marginBottom: 12 }} /><label className={`upload-box ${txProofUrl ? "has-file" : ""}`}><input type="file" accept="image/*" onChange={handleProofFile} />{txProofUploading ? <span className="spinner" style={{ borderTopColor: "var(--color-buy)" }} /> : txProofUrl ? <CheckCircle size={22} weight="fill" /> : <UploadSimple size={22} />}<span>{txProofUploading ? "در حال آپلود..." : txProofUrl ? "رسید بارگذاری شد" : "یا انتخاب تصویر رسید"}</span></label><button className="btn btn-sell" style={{ marginTop: 16 }} disabled={!txProof.trim() && !txProofUrl} onClick={() => setStepIdx(6)}>ادامه</button></div>
      )}

      {step === "receive" && (
        <div className="card animate-in">
          <label className="field-label">می‌خواهید مبلغ فروش را چگونه دریافت کنید؟</label>
          <div className="choice-row" style={{ marginTop: 4 }}><button className="choice-btn" onClick={() => chooseReceive("in_person")} disabled={previewLoading}><Buildings size={16} /> حضوری</button><button className={`choice-btn ${showOnlineProviders ? "selected" : ""}`} onClick={() => chooseReceive("online")} disabled={previewLoading}><Bank size={16} /> آنلاین</button></div>
          {showOnlineProviders && <div style={{ marginTop: 16 }}><label className="field-label">روش دریافت آنلاین را انتخاب کنید</label><div className="choice-row" style={{ marginTop: 6 }}>{canUseAzizi && <button className="choice-btn" onClick={() => chooseOnlineProvider("azizi")}><img src={AZIZI_LOGO_URL} alt="Azizi Bank" style={providerLogoStyle} /> عزیزی بانک</button>}<button className="choice-btn" onClick={() => chooseOnlineProvider("hesabpay")}><img src={HESABPAY_LOGO_URL} alt="HesabPay" style={providerLogoStyle} /> حساب‌پی</button></div>{!canUseAzizi && <div className="notice" style={{ marginTop: 10 }}>برای معاملات تا 500 {selectedAsset}، دریافت آنلاین فقط از طریق حساب‌پی انجام می‌شود. عزیزی بانک برای مبالغ بیشتر از 500 {selectedAsset} فعال است.</div>}</div>}
          {showInPersonPass && <div style={{ marginTop: 16 }}><InPersonPass website={website} action="sell" asset={selectedAsset} code={inPersonCode} buttonClass="btn-sell" showError={showError} onContinue={() => { setShowInPersonPass(false); prepareReview("in_person"); }} /></div>}
        </div>
      )}

      {step === "bank" && (
        <div className="card animate-in"><div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><img src={isHesabPay ? HESABPAY_LOGO_URL : AZIZI_LOGO_URL} alt={isHesabPay ? "HesabPay" : "Azizi Bank"} style={{ ...providerLogoStyle, width: 54, height: 54 }} /></div><div className="field"><label className="field-label">{isHesabPay ? "شماره حساب‌پی خود را وارد کنید" : "نام صاحب حساب و شمارهٔ حساب عزیزی بانک خود را وارد کنید"}</label>{isHesabPay ? <input className="input num" inputMode="tel" placeholder="مثال: 0775123456" value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} /> : <textarea className="input" rows={3} placeholder="نام صاحب حساب — شماره حساب" value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} />}</div><button className="btn btn-sell" onClick={() => prepareReview(receiveMethod)} disabled={!bankInfo.trim() || previewLoading}>{previewLoading ? <span className="spinner" /> : <>بررسی درخواست <ArrowRight size={16} weight="bold" /></>}</button></div>
      )}

      {step === "review" && quote && (
        <OrderReview
          action="sell"
          asset={selectedAsset}
          amount={amount}
          quote={quote}
          exchange={finalExchange}
          network={networkLabel}
          walletAddress={walletForNetwork}
          receiveLabel={receiveLabel(receiveMethod)}
          inPersonCode={receiveMethod === "in_person" ? inPersonCode : null}
          payoutInfo={receiveMethod?.startsWith("online_") ? bankInfo.trim() : null}
          proofLabel={proofLabel}
          cardPreviewUrl={cardPreviewUrl}
          previewLoading={previewLoading}
          onBack={backFromReview}
          onConfirm={submitOrder}
          submitting={submitting}
        />
      )}

      {step === "done" && (
        <div className="card success-screen animate-in"><div className="success-icon"><CheckCircle size={36} weight="fill" /></div><div style={{ fontWeight: 700, fontSize: 16 }}>سفارش فروش {selectedAsset} ثبت شد</div><div className="code num">{orderCode}</div>
        <div className="notice" role="status" style={{textAlign:"right",marginTop:10}}>
          {website?'وضعیت و کارت این معامله را در «سفارش‌های من» ببینید.':cardDelivery==='sending'?'🪪 در حال ارسال گزارش و کارت به تلگرام مشتری و مدیر…':
           cardDelivery==='sent'?'✅ گزارش و کارت دیجیتال به تلگرام مشتری و مدیر ارسال شد.':
           cardDelivery==='uncertain'?'⚠️ وضعیت ارسال برخی کارت‌ها نامشخص است؛ برای جلوگیری از پیام تکراری با پشتیبانی بررسی کنید.':
           cardDelivery==='failed'?'⚠️ سفارش ثبت شد، ولی ارسال کارت به تلگرام کامل نشد.'+(cardDeliveryReason?' ('+cardDeliveryReason+')':''):'🪪 کارت سفارش پس از ثبت به تلگرام ارسال می‌شود.'}
          {cardDelivery==='failed'&&orderId&&
            <button className="btn btn-outline" type="button" style={{marginTop:10}}
             onClick={()=>deliverCard(orderId,orderCode)}>🔄 تلاش دوباره برای ارسال کارت (بدون ثبت سفارش جدید)</button>}
        </div><div className="notice" style={{ textAlign: "right" }}>{website?"درخواست پس از تأیید تراکنش بررسی و تسویه می‌شود.":`پس از تأیید تراکنش ${selectedAsset} توسط تیم ما، مبلغ ظرف کمتر از 1 ساعت پرداخت خواهد شد.`}<br />پشتیبانی: @SJDPLUS</div><button className="btn btn-secondary" onClick={() => navigate("orders")}><ClipboardText size={17} /> مشاهدهٔ سفارش‌های من</button><button className="btn btn-outline" onClick={() => navigate(website?"market":"home")}><House size={17} /> بازگشت به منوی اصلی</button></div>
      )}
    </Layout>
  );
}
