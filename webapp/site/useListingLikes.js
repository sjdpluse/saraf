import {useEffect,useRef,useState} from 'react';
import {request} from './listings';
import {navigate} from './routes.mjs';

export default function useListingLikes(rows,viewer){
  const idsKey=rows.map(row=>row.id).join(',');
  const [counts,setCounts]=useState({}),[personal,setPersonal]=useState({}),[error,setError]=useState('');
  const [pending,setPending]=useState({});
  const writes=useRef(new Map()),account=useRef(viewer);
  account.current=viewer;
  function mergeCounts(updates){
    setCounts(previous=>{
      const next={...previous};
      for(const r of updates)if(r.version>=(next[r.listing_id]?.version??0))next[r.listing_id]=r;
      return next;
    });
  }
  useEffect(()=>{
    if(!idsKey)return;
    let stop,active=true;
    import('./liveLikes').then(({watchLikeCounts})=>{
      if(active)stop=watchLikeCounts(idsKey.split(','),updates=>{if(active)mergeCounts(updates)});
    }).catch(()=>{});
    return ()=>{active=false;stop?.()};
  },[idsKey]);
  useEffect(()=>{
    if(!viewer||!idsKey)return;
    const ids=idsKey.split(','),controller=new AbortController();
    async function load(){
      for(let i=0;i<ids.length;i+=80){
        const group=ids.slice(i,i+80),stamp=new Map(writes.current);
        try{
          const liked=new Set(await request({},{action:'liked',ids:group},controller.signal));
          if(controller.signal.aborted)return;
          setPersonal(previous=>{
            const next={...previous};
            for(const id of group)if(writes.current.get(id)===stamp.get(id)&&!writes.current.get(id)?.busy)next[id]=liked.has(id);
            return next;
          });
        }catch{return}
      }
    }
    const visible=()=>{if(!document.hidden)void load()};
    void load();document.addEventListener('visibilitychange',visible);
    return ()=>{controller.abort();document.removeEventListener('visibilitychange',visible)};
  },[idsKey,viewer]);
  async function toggle(id){
    if(!viewer){navigate('login');return}
    if(writes.current.get(id)?.busy)return;
    writes.current.set(id,{busy:true});setPending(map=>({...map,[id]:true}));setError('');
    try{
      const old=personal[id]??(await request({},{action:'liked',ids:[id]})).includes(id);
      const result=await request({},{action:'like',id,liked:!old});
      if(account.current!==viewer)return;
      setPersonal(map=>({...map,[id]:result.liked}));mergeCounts([{...result,listing_id:id}]);
    }catch(e){if(account.current===viewer)setError(e.message)}
    finally{writes.current.set(id,{busy:false});setPending(map=>({...map,[id]:false}))}
  }
  return {toggle,error,button(ad){
    const latest=counts[ad.id],initial=ad.likes;
    return {liked:!!personal[ad.id],pending:!!pending[ad.id],
      count:(latest&&latest.version>=(initial?.version??0)?latest:initial)?.total??0};
  }};
}
