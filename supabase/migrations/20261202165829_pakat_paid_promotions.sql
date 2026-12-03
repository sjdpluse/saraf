-- Published merchant tariffs. Each invoice keeps its own price and duration.
create table public.pakat_promotion_plans(
 kind text primary key check(kind in ('boost','featured')), amount_afn integer not null check(amount_afn between 1 and 1000000),
 days integer not null, enabled boolean not null default false,
 check((kind='boost' and days=0) or (kind='featured' and days between 1 and 90))
);
insert into public.pakat_promotion_plans(kind,amount_afn,days,enabled) values('boost',50,0,true),('featured',200,7,true);
create table public.pakat_market_audit(
 id bigint generated always as identity primary key, actor bigint not null, event text not null,
 item text not null, detail jsonb not null default '{}', created_at timestamptz not null default now()
);
alter table public.pakat_promotion_plans enable row level security;
alter table public.pakat_market_audit enable row level security;
revoke all on public.pakat_promotion_plans,public.pakat_market_audit from public,anon,authenticated;
grant select,update on public.pakat_promotion_plans to service_role;
grant select,insert on public.pakat_market_audit to service_role;
grant usage on sequence public.pakat_market_audit_id_seq to service_role;

alter table public.pakat_promotion_requests drop constraint pakat_promotion_requests_listing_id_fkey,
 alter column listing_id drop not null, add foreign key(listing_id) references public.karaex_listings(id) on delete set null,
 drop constraint pakat_promotion_requests_status_check,
 add check(status in ('awaiting_payment','pending','approved','rejected','cancelled')),
 add column listing_snapshot uuid, add column title_snapshot text, add column amount_afn integer check(amount_afn>0),
 add column duration_days integer, add column recipient text, add column transfer_ref text, add column receipt_hash text,
 add column submitted_at timestamptz, add column active_until timestamptz, add column review_note text;
update public.pakat_promotion_requests p set listing_snapshot=a.id,title_snapshot=a.title from public.karaex_listings a where a.id=p.listing_id;
alter table public.pakat_promotion_requests alter column listing_snapshot set not null,alter column title_snapshot set not null;
drop index public.pakat_one_pending_promotion;
create unique index pakat_one_open_invoice on public.pakat_promotion_requests(listing_snapshot,kind) where status in ('awaiting_payment','pending') and amount_afn is not null;
create unique index pakat_paid_reference on public.pakat_promotion_requests(transfer_ref) where status in ('awaiting_payment','pending','approved') and transfer_ref is not null;
create unique index pakat_paid_receipt on public.pakat_promotion_requests(receipt_hash) where status in ('awaiting_payment','pending','approved') and receipt_hash is not null;
create index pakat_seller_payments on public.pakat_promotion_requests(owner_id,created_at desc);
create index pakat_featured_ads on public.karaex_listings(featured_until,boosted_at desc) where hidden_at is null and featured_until is not null;

-- Keep legacy moderation, but retire its unchecked promotion approval path.
alter function public.pakat_review_market(bigint,uuid,text,text) rename to pakat_legacy_review_market;
revoke execute on function public.pakat_legacy_review_market(bigint,uuid,text,text) from service_role;
create function public.pakat_review_market(actor bigint,item uuid,queue text,decision text)
returns boolean language plpgsql security definer set search_path='' as $$
declare ok boolean;
begin
 if queue='promotion' or not exists(select 1 from public.pakat_market_staff where owner_id=actor) then return false; end if;
 if queue='listing' and decision='hide' then
   update public.karaex_listings set hidden_at=now() where id=item and hidden_at is null; ok:=found;
 else ok:=public.pakat_legacy_review_market(actor,item,queue,decision); end if;
 if ok then insert into public.pakat_market_audit(actor,event,item) values(actor,queue||'.'||decision,item::text); end if;
 return ok;
end $$;
revoke all on function public.pakat_review_market(bigint,uuid,text,text) from public,anon,authenticated;
grant execute on function public.pakat_review_market(bigint,uuid,text,text) to service_role;

create function public.pakat_invoice(actor bigint, op text, payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare invoice public.pakat_promotion_requests; plan public.pakat_promotion_plans; ad public.karaex_listings;
 k text:=payload->>'kind'; ident uuid:=(payload->>'id')::uuid; ref text:=upper(trim(payload->>'ref'));
 digest text:=payload->>'digest'; note text:=trim(coalesce(payload->>'note','')); cutoff timestamptz;
begin
 if op in ('plan','approve','reject') and not exists(select 1 from public.pakat_market_staff where owner_id=actor) then return '"FORBIDDEN"'; end if;
 if op='plan' then
   select * into plan from public.pakat_promotion_plans where kind=k for update;
   if not found then return '"INVALID"'; end if;
   update public.pakat_promotion_plans set amount_afn=(payload->>'amount')::integer,days=(payload->>'days')::integer,enabled=(payload->>'enabled')::boolean where kind=k;
   insert into public.pakat_market_audit(actor,event,item,detail) values(actor,'plan.update',k,jsonb_build_object('before',to_jsonb(plan),'after',payload-'kind'));
   return '"OK"';
 end if;
 if op='open' then
   select * into ad from public.karaex_listings where id=ident and owner_id=actor and hidden_at is null for update;
   if not found then return '"MISSING"'; end if;
   select * into invoice from public.pakat_promotion_requests where listing_snapshot=ident and kind=k and amount_afn is not null and status in ('awaiting_payment','pending');
   if not found then
     select * into plan from public.pakat_promotion_plans where kind=k and enabled for share;
     if not found then return '"DISABLED"'; end if;
     if plan.amount_afn is distinct from (payload->>'amount')::integer or plan.days is distinct from (payload->>'days')::integer then return '"PRICE_CHANGED"';end if;
     insert into public.pakat_promotion_requests(listing_id,listing_snapshot,title_snapshot,owner_id,kind,status,amount_afn,duration_days,recipient)
       values(ident,ident,ad.title,actor,k,'awaiting_payment',plan.amount_afn,plan.days,'0775146747') returning * into invoice;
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
     update public.karaex_listings set seq=default,boosted_at=now(),featured_until=case when invoice.kind='featured' then greatest(now(),featured_until)+make_interval(days=>invoice.duration_days) else featured_until end
       where id=invoice.listing_id and owner_id=invoice.owner_id and hidden_at is null returning featured_until into cutoff;
     if not found then return '"UNAVAILABLE_AD"';end if;
   elsif length(note)<3 then return '"REASON"'; end if;
   update public.pakat_promotion_requests set status=case op when 'approve' then 'approved' else 'rejected' end,
     reviewed_at=now(),reviewed_by=actor,review_note=nullif(left(note,500),''),active_until=case when op='approve' and invoice.kind='featured' then cutoff end where id=ident;
 else return '"INVALID"';end if;
 if op<>'reserve' then insert into public.pakat_market_audit(actor,event,item,detail) values(actor,'invoice.'||op,ident::text,jsonb_build_object('kind',invoice.kind,'amount',invoice.amount_afn));end if;
 return '"OK"';
exception when unique_violation then return '"DUPLICATE"';
end $$;
revoke all on function public.pakat_invoice(bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.pakat_invoice(bigint,text,jsonb) to service_role;
create function public.pakat_market_overview() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
 'ads',(select count(*) from public.karaex_listings where hidden_at is null),
 'hidden',(select count(*) from public.karaex_listings where hidden_at is not null),
 'shops',(select count(*) from public.pakat_shops),
 'reports',(select count(*) from public.pakat_listing_reports where status='pending'),
 'pending',(select count(*) from public.pakat_promotion_requests where status='pending' and submitted_at is not null),
 'revenue',(select coalesce(sum(amount_afn),0) from public.pakat_promotion_requests where status='approved' and submitted_at is not null),
 'featured',(select count(*) from public.karaex_listings where featured_until>now() and hidden_at is null))
$$;
revoke all on function public.pakat_market_overview() from public,anon,authenticated;
grant execute on function public.pakat_market_overview() to service_role;

alter table public.pakat_shops add column hidden_at timestamptz;
create function public.pakat_moderate_shop(actor bigint,shop_slug text,hide boolean,note text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if length(trim(note)) not between 3 and 500 or not exists(select 1 from public.pakat_market_staff where owner_id=actor) then return false; end if;
 update public.pakat_shops set hidden_at=case when hide then now() end where slug=shop_slug and (hidden_at is null)=hide;
 if not found then return false; end if;
 insert into public.pakat_market_audit(actor,event,item,detail) values(actor,case when hide then 'shop.hide' else 'shop.restore' end,shop_slug,jsonb_build_object('note',note));
 return true;
end $$;
revoke all on function public.pakat_moderate_shop(bigint,text,boolean,text) from public,anon,authenticated;
grant execute on function public.pakat_moderate_shop(bigint,text,boolean,text) to service_role;

-- A stable, hourly rotating window over all matching active Featured listings.
create function public.pakat_featured_window(cat text,cities text[],words text[],unit text,low_price bigint,high_price bigint,can_negotiate boolean)
returns table(listing_id uuid) language sql stable security invoker set search_path='' as $$
 with eligible as (
   select a.id,row_number() over(order by a.seq desc)-1 as pos,count(*) over() as total
   from public.karaex_listings a where a.hidden_at is null and a.featured_until>now()
   and (cat is null or a.category=cat) and (cities is null or a.city=any(cities))
   and (unit is null or a.currency=unit) and (low_price is null or a.price>=low_price)
   and (high_price is null or a.price<=high_price) and (can_negotiate is null or a.negotiable=can_negotiate)
   and not exists(select 1 from unnest(words) w where strpos(a.search_text,lower(w))=0)
 )
 select id from eligible order by case when total<=4 then pos else
   mod(pos-mod(floor(extract(epoch from now())/3600)::bigint,total)+total,total) end limit 4
$$;
revoke all on function public.pakat_featured_window(text,text[],text[],text,bigint,bigint,boolean) from public,anon,authenticated;
grant execute on function public.pakat_featured_window(text,text[],text[],text,bigint,bigint,boolean) to service_role;
