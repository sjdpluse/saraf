-- Membership and ad upgrades use the same verified, deduplicated payment ledger.
alter table public.pakat_promotion_requests
  drop constraint pakat_promotion_requests_kind_check,
  add check (kind in ('boost','featured','membership')),
  alter column listing_snapshot drop not null,
  add check ((kind='membership' and listing_id is null and listing_snapshot is null and amount_afn is not null and amount_afn=250)
    or (kind<>'membership' and listing_snapshot is not null)),
  add column discount_afn integer not null default 0 check (discount_afn>=0);
alter table public.pakat_promotion_plans
  add column member_discount_afn integer not null default 0,
  add check (member_discount_afn>=0 and member_discount_afn<amount_afn and (kind='boost' or member_discount_afn=0));
create unique index pakat_one_open_membership on public.pakat_promotion_requests(owner_id)
  where kind='membership' and status in ('awaiting_payment','pending');
create index pakat_membership_expiry on public.pakat_promotion_requests(owner_id,active_until desc)
  where kind='membership' and status='approved';

create function public.pakat_membership_until(actor bigint) returns timestamptz
language sql stable security invoker set search_path='' as $$
  select max(active_until) from public.pakat_promotion_requests
  where owner_id=actor and kind='membership' and status='approved'
$$;

create function public.pakat_membership(actor bigint) returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('expires_at',expires,'active',coalesce(expires>now(),false),'invoice_id',(
    select id from public.pakat_promotion_requests where owner_id=actor and kind='membership' and status in ('awaiting_payment','pending')
  )) from (select public.pakat_membership_until(actor) expires) m
$$;

create function public.pakat_promotion_quotes(actor bigint)
returns table(kind text,amount_afn integer,standard_amount_afn integer,member_discount_afn integer,days integer,enabled boolean)
language sql stable security invoker set search_path='' as $$
  select p.kind,p.amount_afn-case when public.pakat_membership_until(actor)>now() then p.member_discount_afn else 0 end,
    p.amount_afn,p.member_discount_afn,p.days,p.enabled from public.pakat_promotion_plans p order by p.kind
$$;

create view public.pakat_shop_status with (security_invoker=true) as
  select s.*,coalesce(public.pakat_membership_until(s.owner_id)>now(),false) as membership_active from public.pakat_shops s;
create view public.pakat_visible_shops with (security_invoker=true) as
  select * from public.pakat_shop_status where membership_active and hidden_at is null;
revoke all on public.pakat_shop_status,public.pakat_visible_shops from public,anon,authenticated;
grant select on public.pakat_shop_status,public.pakat_visible_shops to service_role;

create function public.pakat_require_store_membership() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if not coalesce(public.pakat_membership_until(new.owner_id)>now(),false) then
    raise exception 'MEMBERSHIP_REQUIRED' using errcode='P0001';
  end if;
  return new;
end $$;
create trigger pakat_paid_store_write before insert or update of owner_id,name,slug,city,description,avatar_id,cover_id
  on public.pakat_shops for each row execute function public.pakat_require_store_membership();

revoke all on function public.pakat_membership_until(bigint),public.pakat_membership(bigint),
  public.pakat_promotion_quotes(bigint),public.pakat_require_store_membership() from public,anon,authenticated;
grant execute on function public.pakat_membership_until(bigint),public.pakat_membership(bigint),
  public.pakat_promotion_quotes(bigint),public.pakat_require_store_membership() to service_role;

create or replace function public.pakat_invoice(actor bigint, op text, payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare invoice public.pakat_promotion_requests; plan public.pakat_promotion_plans; ad public.karaex_listings;
 k text:=payload->>'kind'; ident uuid:=(payload->>'id')::uuid; ref text:=upper(trim(payload->>'ref'));
 digest text:=payload->>'digest'; note text:=trim(coalesce(payload->>'note','')); cutoff timestamptz;
 discount integer:=0; quoted integer;
begin
 if op in ('plan','approve','reject') and not exists(select 1 from public.pakat_market_staff where owner_id=actor) then return '"FORBIDDEN"'; end if;
 if op='plan' then
   select * into plan from public.pakat_promotion_plans where kind=k for update;
   if not found then return '"INVALID"'; end if;
   discount:=coalesce((payload->>'member_discount')::integer,plan.member_discount_afn);
   if discount<0 or discount>=(payload->>'amount')::integer or (k<>'boost' and discount<>0) then return '"INVALID"'; end if;
   update public.pakat_promotion_plans set member_discount_afn=discount,amount_afn=(payload->>'amount')::integer,days=(payload->>'days')::integer,enabled=(payload->>'enabled')::boolean where kind=k;
   insert into public.pakat_market_audit(actor,event,item,detail) values(actor,'plan.update',k,jsonb_build_object('before',to_jsonb(plan),'after',payload-'kind'));
   return '"OK"';
 end if;
 if op='membership-open' then
   if (payload->>'amount')::integer is distinct from 250 then return '"PRICE_CHANGED"'; end if;
   perform pg_advisory_xact_lock(actor);
   select * into invoice from public.pakat_promotion_requests
     where owner_id=actor and kind='membership' and status in ('awaiting_payment','pending');
   if not found then
     insert into public.pakat_promotion_requests(owner_id,kind,title_snapshot,status,amount_afn,recipient)
       values(actor,'membership','عضویت ماهانهٔ فروشنده','awaiting_payment',250,'0775146747') returning * into invoice;
   end if;
   return jsonb_build_object('id',invoice.id);
 end if;
 if op='open' then
   select * into ad from public.karaex_listings where id=ident and owner_id=actor and hidden_at is null for update;
   if not found then return '"MISSING"'; end if;
   select * into invoice from public.pakat_promotion_requests where listing_snapshot=ident and kind=k and amount_afn is not null and status in ('awaiting_payment','pending');
   if not found then
     select * into plan from public.pakat_promotion_plans where kind=k and enabled for share;
     if not found then return '"DISABLED"'; end if;
     if k='boost' and public.pakat_membership_until(actor)>now() then discount:=plan.member_discount_afn; end if;
     quoted:=plan.amount_afn-discount;
     if quoted is distinct from (payload->>'amount')::integer or plan.days is distinct from (payload->>'days')::integer then return '"PRICE_CHANGED"';end if;
     insert into public.pakat_promotion_requests(listing_id,listing_snapshot,title_snapshot,owner_id,kind,status,amount_afn,duration_days,recipient,discount_afn)
       values(ident,ident,ad.title,actor,k,'awaiting_payment',quoted,plan.days,'0775146747',discount) returning * into invoice;
   end if;
   return jsonb_build_object('id',invoice.id);
 end if;
 select * into invoice from public.pakat_promotion_requests where id=ident for update;
 if not found or (op not in ('approve','reject') and invoice.owner_id<>actor) then return '"MISSING"'; end if;
 if op in ('reserve','submit') then
   if invoice.amount_afn is null or invoice.status not in ('awaiting_payment','pending') then return '"STALE"';end if;
   if ref is null or ref !~ '^[A-Z0-9][A-Z0-9_-]{3,63}$' or digest is null or digest !~ '^[0-9a-f]{64}$' then return '"INVALID"';end if;
   if invoice.receipt_hash is not null and (invoice.receipt_hash<>digest or invoice.transfer_ref<>ref) then return '"LOCKED"'; end if;
   if invoice.status='pending' then return '"DONE"';end if;
   if op='reserve' then
     update public.pakat_promotion_requests set transfer_ref=ref,receipt_hash=digest where id=ident;
   else
     if invoice.receipt_hash is null then return '"STALE"';end if;
     update public.pakat_promotion_requests set status='pending',submitted_at=now() where id=ident;
   end if;
 elsif op='cancel' then
   if invoice.status<>'awaiting_payment' or invoice.submitted_at is not null then return '"STALE"';end if;
   update public.pakat_promotion_requests set status='cancelled',reviewed_at=now() where id=ident;
 elsif op in ('approve','reject') then
   if invoice.status<>'pending' then return '"STALE"';end if;
   if op='approve' then
     if invoice.submitted_at is null or invoice.receipt_hash is null or invoice.amount_afn is null or ref is distinct from invoice.transfer_ref or (payload->>'amount')::integer is distinct from invoice.amount_afn then return '"MISMATCH"';end if;
     if invoice.kind='membership' then
       cutoff:=greatest(now(),public.pakat_membership_until(invoice.owner_id))+interval '1 month';
     else
       update public.karaex_listings set seq=default,boosted_at=now(),featured_until=case when invoice.kind='featured' then greatest(now(),featured_until)+make_interval(days=>invoice.duration_days) else featured_until end
       where id=invoice.listing_id and owner_id=invoice.owner_id and hidden_at is null returning featured_until into cutoff;
       if not found then return '"UNAVAILABLE_AD"';end if;
     end if;
   elsif length(note)<3 then return '"REASON"'; end if;
   update public.pakat_promotion_requests set status=case op when 'approve' then 'approved' else 'rejected' end,
     reviewed_at=now(),reviewed_by=actor,review_note=nullif(left(note,500),''),active_until=case when op='approve' and invoice.kind in ('featured','membership') then cutoff end where id=ident;
 else return '"INVALID"';end if;
 if op<>'reserve' then insert into public.pakat_market_audit(actor,event,item,detail) values(actor,'invoice.'||op,ident::text,jsonb_build_object('kind',invoice.kind,'amount',invoice.amount_afn));end if;
 return '"OK"';
exception when unique_violation then return '"DUPLICATE"';
end $$;
revoke all on function public.pakat_invoice(bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.pakat_invoice(bigint,text,jsonb) to service_role;

create or replace function public.pakat_request_purchase(actor bigint, ad_id uuid, nonce uuid, expected_price bigint, expected_currency text)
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
  select * into shop from public.pakat_shops where owner_id=ad.owner_id and hidden_at is null and public.pakat_membership_until(owner_id)>now() for share;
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
