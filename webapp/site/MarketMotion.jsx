import {useEffect} from 'react';

export default function MarketMotion() {
  useEffect(()=>{
    const preference=matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
    let scroll, revision=0;
    async function configure() {
      const current=++revision;
      scroll?.destroy();
      if (!preference.matches || navigator.connection?.saveData) return;
      try {
        const {default:Lenis}=await import('lenis');
        if(current===revision) scroll=new Lenis({autoRaf:true,lerp:0.14,allowNestedScroll:true});
      } catch { /* Native scrolling is always available. */ }
    }
    configure();
    preference.addEventListener('change',configure);
    return ()=>{revision++;preference.removeEventListener('change',configure);scroll?.destroy()};
  },[]);
  return null;
}
