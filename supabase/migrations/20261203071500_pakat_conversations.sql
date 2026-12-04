create table public.pakat_chat_threads (
 id uuid primary key default gen_random_uuid(), listing_id uuid references public.karaex_listings(id) on delete set null,
 listing_ref uuid not null, title text not null, buyer bigint not null, seller bigint not null,
 last_id bigint not null default 0, last_text text not null default '', updated_at timestamptz not null default now(),
 buyer_seen bigint not null default 0, seller_seen bigint not null default 0,
 buyer_latest bigint not null default 0, seller_latest bigint not null default 0,
 unique(listing_ref,buyer),check(buyer<>seller)
);
create index pakat_buyer_inbox on public.pakat_chat_threads(buyer,last_id desc);
create index pakat_seller_inbox on public.pakat_chat_threads(seller,last_id desc);
create table public.pakat_chat_messages(
 id bigint generated always as identity primary key, thread_id uuid not null references public.pakat_chat_threads(id),
 sender bigint not null, nonce uuid not null, body text not null check(length(btrim(body)) between 1 and 2000),
 sent_at timestamptz not null default now(), unique(sender,nonce)
);
create index pakat_thread_history on public.pakat_chat_messages(thread_id,id);
create index pakat_chat_send_rate on public.pakat_chat_messages(sender,sent_at desc);
create table public.pakat_chat_blocks(actor bigint not null,peer bigint not null,primary key(actor,peer),check(actor<>peer));
alter table public.pakat_chat_threads enable row level security;
alter table public.pakat_chat_messages enable row level security;
alter table public.pakat_chat_blocks enable row level security;
revoke all on public.pakat_chat_threads,public.pakat_chat_messages,public.pakat_chat_blocks from public,anon,authenticated;
grant select,insert,update on public.pakat_chat_threads to service_role;
grant select,insert on public.pakat_chat_messages to service_role;
grant select,insert,delete on public.pakat_chat_blocks to service_role;
grant usage on sequence public.pakat_chat_messages_id_seq to service_role;

create function public.pakat_chat_send(p_actor bigint,ad_id uuid,tid uuid,client_nonce uuid,message text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare t public.pakat_chat_threads; prior public.pakat_chat_messages; ad public.karaex_listings;
 mid bigint; target bigint;
begin
 if p_actor is null or client_nonce is null or message is null or length(trim(message)) not between 1 and 2000 or num_nonnulls(ad_id,tid)<>1 then return '"INVALID"';end if;
 perform pg_advisory_xact_lock(p_actor);
 select * into prior from public.pakat_chat_messages where sender=p_actor and nonce=client_nonce;
 if found then
  select * into t from public.pakat_chat_threads where id=prior.thread_id;
  if prior.body<>trim(message) or (tid is not null and tid<>t.id) or (ad_id is not null and ad_id<>t.listing_ref) then return '"CHAT_CONFLICT"';end if;
  return jsonb_build_object('id',t.id,'message_id',prior.id);
 end if;
 if tid is not null then
  select * into t from public.pakat_chat_threads where id=tid and p_actor in (buyer,seller) for update;
  if not found then return '"MISSING"';end if;
  ad_id:=t.listing_id;
 end if;
 select * into ad from public.karaex_listings where id=ad_id and hidden_at is null for share;
 if not found then return '"CHAT_CLOSED"';end if;
 if tid is null and p_actor=ad.owner_id then return '"CHAT_SELF"';end if;
 target:=case when t.seller=p_actor then t.buyer else ad.owner_id end;
 if exists(select 1 from public.pakat_chat_blocks b where (b.actor,b.peer) in ((p_actor,target),(target,p_actor))) then return '"CHAT_BLOCKED"';end if;
 if (select count(*) from public.pakat_chat_messages m where m.sender=p_actor and m.sent_at>now()-interval '1 minute')>=20 or
    (select count(*) from public.pakat_chat_messages m where m.sender=p_actor and m.sent_at>now()-interval '1 day')>=400 then return '"RATE_LIMIT"'; end if;
 if tid is null then
  insert into public.pakat_chat_threads(listing_id,listing_ref,title,buyer,seller) values(ad.id,ad.id,ad.title,p_actor,ad.owner_id)
  on conflict(listing_ref,buyer) do update set title=excluded.title returning * into t;
 end if;
 insert into public.pakat_chat_messages(thread_id,sender,nonce,body) values(t.id,p_actor,client_nonce,trim(message)) returning id into mid;
 update public.pakat_chat_threads set last_id=mid,last_text=left(trim(message),120),updated_at=now(),title=ad.title,
 buyer_latest=case when buyer=p_actor then mid else buyer_latest end,seller_latest=case when seller=p_actor then mid else seller_latest end where id=t.id;
 return jsonb_build_object('id',t.id,'message_id',mid);
end $$;

create function public.pakat_chat_inbox(actor_id bigint,older_than bigint) returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(r) order by r.last_id desc),'[]') from (
 select t.id,t.listing_id,t.title,t.last_text,t.updated_at,t.last_id,(t.buyer=actor_id) as buying,
 case when t.buyer=actor_id then t.seller_latest>t.buyer_seen else t.buyer_latest>t.seller_seen end as unread
 from public.pakat_chat_threads t where actor_id in (t.buyer,t.seller) and (older_than is null or t.last_id<older_than)
 order by t.last_id desc limit 31) r
$$;

create function public.pakat_chat_window(actor_id bigint,tid uuid,after_id bigint,before_id bigint) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare t public.pakat_chat_threads; peer_id bigint; rows jsonb; upto bigint; more boolean; open_ad boolean;
begin
 select * into t from public.pakat_chat_threads where id=tid and actor_id in (buyer,seller) for update;
 if not found then return '"MISSING"';end if;
 peer_id:=case when actor_id=t.buyer then t.seller else t.buyer end;
 select exists(select 1 from public.karaex_listings where id=t.listing_id and hidden_at is null) into open_ad;
 select coalesce(jsonb_agg(to_jsonb(m) order by m.id),'[]'),max(m.id) into rows,upto from (
 select id,(sender=actor_id) as mine,body,sent_at from public.pakat_chat_messages
 where thread_id=tid and (after_id is null or id>after_id) and (before_id is null or id<before_id)
 order by case when after_id is not null then id end asc,id desc limit 40) m;
 if upto is not null and before_id is null and (case when actor_id=t.buyer then t.buyer_seen else t.seller_seen end)<upto then
   update public.pakat_chat_threads set buyer_seen=case when buyer=actor_id then greatest(buyer_seen,upto) else buyer_seen end,
   seller_seen=case when seller=actor_id then greatest(seller_seen,upto) else seller_seen end where id=tid;
 end if;
 select exists(select 1 from public.pakat_chat_messages where thread_id=tid and id<(rows->0->>'id')::bigint) into more;
 return jsonb_build_object('id',tid,'listing_id',t.listing_id,'title',t.title,'buying',t.buyer=actor_id,
 'available',open_ad,'blocked_by_me',exists(select 1 from public.pakat_chat_blocks where actor=actor_id and peer=peer_id),
 'blocked',exists(select 1 from public.pakat_chat_blocks b where (b.actor,b.peer) in ((actor_id,peer_id),(peer_id,actor_id))),
 'items',rows,'more',more,'latest',t.last_id);
end $$;
create function public.pakat_chat_block(actor_id bigint,tid uuid,stop boolean) returns boolean language plpgsql security invoker set search_path='' as $$
declare peer_id bigint;
begin
 select case when buyer=actor_id then seller else buyer end into peer_id from public.pakat_chat_threads where id=tid and actor_id in (buyer,seller);
 if not found then return false;end if;
 if stop then insert into public.pakat_chat_blocks values(actor_id,peer_id) on conflict do nothing;
 else delete from public.pakat_chat_blocks where actor=actor_id and peer=peer_id;end if;
 return true;
end $$;
revoke all on function public.pakat_chat_send(bigint,uuid,uuid,uuid,text),public.pakat_chat_inbox(bigint,bigint),public.pakat_chat_window(bigint,uuid,bigint,bigint),public.pakat_chat_block(bigint,uuid,boolean) from public,anon,authenticated;
grant execute on function public.pakat_chat_send(bigint,uuid,uuid,uuid,text),public.pakat_chat_inbox(bigint,bigint),public.pakat_chat_window(bigint,uuid,bigint,bigint),public.pakat_chat_block(bigint,uuid,boolean) to service_role;
