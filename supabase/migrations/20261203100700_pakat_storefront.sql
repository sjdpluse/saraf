alter table public.pakat_shops add column avatar_id uuid, add column cover_id uuid;

create table public.pakat_store_requests (
  seq bigint generated always as identity unique,
  id uuid primary key default gen_random_uuid(),
  listing_ref uuid not null, buyer bigint not null, seller bigint not null,
  client_nonce uuid not null, thread_id uuid not null references public.pakat_chat_threads(id),
  title text not null, store_name text not null, price bigint, currency text not null,
  status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled','completed')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(buyer,client_nonce), check (buyer<>seller)
);
create unique index pakat_one_active_request on public.pakat_store_requests(listing_ref,buyer) where status in ('pending','accepted');
create index pakat_store_seller_queue on public.pakat_store_requests(seller,seq desc);
create index pakat_store_buyer_queue on public.pakat_store_requests(buyer,seq desc);
alter table public.pakat_store_requests enable row level security;
revoke all on public.pakat_store_requests from public,anon,authenticated;
grant select,insert,update on public.pakat_store_requests to service_role;
grant usage on sequence public.pakat_store_requests_seq_seq to service_role;

create function public.pakat_request_purchase(actor bigint, ad_id uuid, nonce uuid, expected_price bigint, expected_currency text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare ad public.karaex_listings; shop public.pakat_shops; previous public.pakat_store_requests; conversation jsonb; created uuid;
begin
  perform pg_advisory_xact_lock(actor);
  select * into previous from public.pakat_store_requests where buyer=actor and client_nonce=nonce;
  if found then
    if previous.listing_ref<>ad_id then return '"STALE"'; end if;
    return jsonb_build_object('id',previous.id,'thread',previous.thread_id);
  end if;
  select * into ad from public.karaex_listings where id=ad_id and hidden_at is null for share;
  if not found then return '"MISSING"'; end if;
  select * into shop from public.pakat_shops where owner_id=ad.owner_id and hidden_at is null for share;
  if not found then return '"MISSING"'; end if;
  if actor=ad.owner_id then return '"CHAT_SELF"'; end if;
  select * into previous from public.pakat_store_requests where buyer=actor and listing_ref=ad_id and status in ('pending','accepted');
  if found then return jsonb_build_object('id',previous.id,'thread',previous.thread_id); end if;
  if ad.price is distinct from expected_price or ad.currency is distinct from expected_currency then return '"ITEM_PRICE_CHANGED"'; end if;
  conversation:=public.pakat_chat_send(actor,ad_id,null,gen_random_uuid(),'درخواست خرید این مورد را دارم. لطفاً موجود بودن و شرایط تحویل را تأیید کنید.');
  if jsonb_typeof(conversation)<>'object' then return conversation; end if;
  insert into public.pakat_store_requests(listing_ref,buyer,seller,client_nonce,thread_id,title,store_name,price,currency)
    values(ad.id,actor,ad.owner_id,nonce,(conversation->>'id')::uuid,ad.title,shop.name,ad.price,ad.currency) returning id into created;
  return jsonb_build_object('id',created,'thread',conversation->>'id');
end $$;

create function public.pakat_decide_purchase(actor bigint, request_id uuid, decision text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare item public.pakat_store_requests; notification jsonb;
begin
  perform pg_advisory_xact_lock(actor);
  select * into item from public.pakat_store_requests where id=request_id and actor in (buyer,seller) for update;
  if not found then return '"MISSING"'; end if;
  if not ((decision in ('accepted','declined','completed') and actor=item.seller) or (decision='cancelled' and actor=item.buyer)) then return '"FORBIDDEN"'; end if;
  if item.status=decision then return jsonb_build_object('status',decision); end if;
  if not ((item.status='pending' and decision in ('accepted','declined','cancelled')) or (item.status='accepted' and decision='completed')) then return '"STALE"'; end if;
  if decision='accepted' then
    if not exists(select 1 from public.pakat_shops where owner_id=item.seller and hidden_at is null) then return '"MISSING"'; end if;
    notification:=public.pakat_chat_send(actor,null,item.thread_id,gen_random_uuid(),'درخواست خرید شما تأیید شد. برای تعیین محل و زمان تحویل همین‌جا پیام دهید.');
    if jsonb_typeof(notification)<>'object' then return notification; end if;
  end if;
  update public.pakat_store_requests set status=decision,updated_at=now() where id=request_id;
  return jsonb_build_object('status',decision);
end $$;
revoke all on function public.pakat_request_purchase(bigint,uuid,uuid,bigint,text), public.pakat_decide_purchase(bigint,uuid,text) from public,anon,authenticated;
grant execute on function public.pakat_request_purchase(bigint,uuid,uuid,bigint,text), public.pakat_decide_purchase(bigint,uuid,text) to service_role;

-- Shared storefront URLs keep pointing to the original merchant.
create function public.pakat_keep_store_slug() returns trigger language plpgsql set search_path='' as $$
begin
  if old.slug<>new.slug then raise exception 'STORE_ADDRESS_FIXED' using errcode='23514'; end if;
  return new;
end $$;
create trigger pakat_store_address before update of slug on public.pakat_shops for each row execute function public.pakat_keep_store_slug();
