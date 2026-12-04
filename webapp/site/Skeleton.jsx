export default function Skeleton({label='در حال بارگذاری…', cards=false}) {
  return <div role="status" className={cards?'ad-grid pk-skeleton-grid':'sw-wrap pk-loading'}>
    <span className="pk-sr-only">{label}</span>
    {Array.from({length:cards?2:3},(_,index)=><div key={index} className="pk-skeleton" aria-hidden="true">
      {cards&&<i/>}<div><span/><span/></div>
    </div>)}
  </div>;
}
