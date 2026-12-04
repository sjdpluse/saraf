import {RealtimeClient} from '@supabase/realtime-js';
import {authUrl,publishableKey} from '../src/lib/websiteSession.mjs';

const base=new URL(authUrl).origin;
export function watchLikeCounts(ids,onRows){
  const client=new RealtimeClient(base+'/realtime/v1',{params:{apikey:publishableKey}});
  const controller=new AbortController();
  const groups=[];
  for(let i=0;i<ids.length;i+=60)groups.push(ids.slice(i,i+60));
  async function refresh(group){
    if(document.hidden)return;
    const params=new URLSearchParams({listing_id:'in.('+group.join(',')+')',select:'listing_id,total,version'});
    try{
      const response=await fetch(base+'/rest/v1/pakat_like_counts?'+params,{headers:{apikey:publishableKey},signal:controller.signal});
      if(response.ok&&!controller.signal.aborted)onRows(await response.json());
    }catch{/* The next join or visibility change refreshes the snapshot. */}
  }
  const joined=new Set();
  for(const [i,group] of groups.entries()){
    client.channel('listing-counts-'+i).on('postgres_changes',
      {event:'*',schema:'public',table:'pakat_like_counts',filter:'listing_id=in.('+group.join(',')+')'},
      event=>{if(event.new?.listing_id)onRows([event.new])})
      .subscribe(status=>{
        if(status==='SUBSCRIBED'){joined.add(i);void refresh(group)}else joined.delete(i);
      });
  }
  const visible=()=>{if(!document.hidden)groups.forEach(refresh)};
  const fallback=setInterval(()=>groups.forEach((group,i)=>{if(!joined.has(i))void refresh(group)}),30000);
  document.addEventListener('visibilitychange',visible);
  return ()=>{controller.abort();clearInterval(fallback);document.removeEventListener('visibilitychange',visible);client.disconnect()};
}
