import {useEffect} from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

export default function MarketMotion() {
  useEffect(()=>{
    const preference=window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
    let scroll;
    function configure(){
      scroll?.destroy();
      scroll=preference.matches ? new Lenis({autoRaf:true,lerp:0.14,allowNestedScroll:true}) : null;
    }
    configure();
    preference.addEventListener('change',configure);
    return ()=>{preference.removeEventListener('change',configure);scroll?.destroy()};
  },[]);
  return null;
}
