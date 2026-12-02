import {useLayoutEffect,useRef} from 'react';

// Native modal provides inert background, keyboard focus containment and Escape.
// Keep the same calculator state across desktop and mobile.
export default function MobileCalculator({onClose,children}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const dialog=ref.current,previous=document.activeElement;
  if(!dialog)return;
  const overflow=document.body.style.overflow;
  dialog.showModal();
  document.body.style.overflow='hidden';
  return()=>{
   if(dialog.open)dialog.close();
   document.body.style.overflow=overflow;
   if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});
  };
 },[]);
 return <dialog ref={ref} className="pk-calc-sheet" dir="rtl" aria-labelledby="pk-currency-calculator-title"
 onCancel={e=>{e.preventDefault();onClose()}}
 onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}}}>
  <div className="pk-sheet-handle" aria-hidden="true"/>
  {children}
 </dialog>;
}
