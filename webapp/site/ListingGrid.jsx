import {useLayoutEffect,useRef} from 'react';

// Place each listing in the shortest column. Keeping the API order in the DOM
// also keeps keyboard navigation and the visible price/date ranking in sync.
export default function ListingGrid({children}){
  const grid=useRef(null);
  const listingKeys=children.map(child=>child.key).join(',');
  useLayoutEffect(()=>{
    const element=grid.current,items=Array.from(element.children);
    if(!items.length||!window.ResizeObserver)return;
    let frame;
    function layout(){
      const style=getComputedStyle(element);
      const columns=Number(style.getPropertyValue('--pin-columns'))||1;
      for(const item of items){
        if(Number(item.style.gridColumnStart)>columns)item.style.gridColumnStart='';
      }
      const gap=parseFloat(style.columnGap)||0,unit=4;
      const bottom=Array(columns).fill(0);
      const heights=items.map(item=>item.getBoundingClientRect().height);
      element.dataset.packed='true';
      element.style.gridAutoRows=unit+'px';
      items.forEach((item,index)=>{
        const top=Math.min(...bottom),column=bottom.indexOf(top);
        const span=Math.max(1,Math.ceil(heights[index]/unit));
        item.style.gridColumnStart=String(column+1);
        item.style.gridRow=(top+1)+' / span '+span;
        bottom[column]=top+span+Math.ceil(gap/unit);
      });
    }
    function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)}
    layout();
    const observer=new ResizeObserver(schedule);
    items.forEach(item=>observer.observe(item));
    // Column count may change even when individual card widths stay equal.
    observer.observe(element);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame)};
  },[listingKeys]);
  return <div ref={grid} className="pk-pin-grid">{children}</div>;
}
