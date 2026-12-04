-- Website marketplace only; existing finance, gallery and auth are preserved.
alter table public.karaex_listings add column hidden_at timestamptz, add column featured_until timestamptz,
  add column boosted_at timestamptz;
create index pakat_price_sort on public.karaex_listings(currency,price asc,seq desc) where hidden_at is null and price is not null;
create index pakat_price_high_sort on public.karaex_listings(currency,price desc,seq desc) where hidden_at is null and price is not null;
create index pakat_visible_recent on public.karaex_listings(seq desc) where hidden_at is null;
create table public.pakat_shops(
 owner_id bigint primary key, slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{2,39}$'),
 name text not null check(char_length(name) between 2 and 80),
 description text not null check(char_length(description)<=1000),
 city text not null check(char_length(city) between 2 and 60),
 updated_at timestamptz not null default now()
);
create table public.pakat_market_staff(owner_id bigint primary key);
create table public.pakat_listing_reports(
 id uuid primary key default gen_random_uuid(), listing_id uuid not null references public.karaex_listings(id) on delete cascade,
 reporter_id bigint not null, reason text not null check(reason in ('fraud','prohibited','misleading','duplicate','other')),
 note text not null default '' check(char_length(note)<=500),
 status text not null default 'pending' check(status in ('pending','dismissed','hidden')),
 created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by bigint,
 unique(listing_id,reporter_id)
);
create table public.pakat_promotion_requests(
 id uuid primary key default gen_random_uuid(), listing_id uuid not null references public.karaex_listings(id) on delete cascade,
 owner_id bigint not null, kind text not null check(kind in ('featured','boost')),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by bigint
);
create unique index pakat_one_pending_promotion on public.pakat_promotion_requests(listing_id,kind) where status='pending';
create index pakat_report_queue on public.pakat_listing_reports(status,created_at);
create index pakat_promotion_queue on public.pakat_promotion_requests(status,created_at);
alter table public.pakat_shops enable row level security;
alter table public.pakat_market_staff enable row level security;
alter table public.pakat_listing_reports enable row level security;
alter table public.pakat_promotion_requests enable row level security;
revoke all on public.pakat_shops,public.pakat_market_staff,public.pakat_listing_reports,public.pakat_promotion_requests from public,anon,authenticated;
grant select,insert,update,delete on public.pakat_shops,public.pakat_listing_reports,public.pakat_promotion_requests to service_role;
grant select on public.pakat_market_staff to service_role;

-- Atomic staff decision. Caller supplies authenticated website customer ID, not a client-supplied role.
create function public.pakat_review_market(actor bigint, item uuid, queue text, decision text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare r public.pakat_listing_reports%rowtype; p public.pakat_promotion_requests%rowtype;
begin
 if not exists(select 1 from public.pakat_market_staff where owner_id=actor) then return false; end if;
 if queue='report' and decision in ('dismiss','hide') then
   select * into r from public.pakat_listing_reports where id=item and status='pending' for update;
   if not found then return false; end if;
   if decision='hide' then update public.karaex_listings set hidden_at=now() where id=r.listing_id; end if;
   update public.pakat_listing_reports set status=case when decision='hide' then 'hidden' else 'dismissed' end,reviewed_at=now(),reviewed_by=actor where id=item;
   return true;
 elsif queue='promotion' and decision in ('approve','reject') then
   select * into p from public.pakat_promotion_requests where id=item and status='pending' for update;
   if not found then return false; end if;
   if decision='approve' then
     update public.karaex_listings set boosted_at=now(), seq=default,
       featured_until=case when p.kind='featured' then greatest(coalesce(featured_until,now()),now()+interval '7 days') else featured_until end
       where id=p.listing_id and owner_id=p.owner_id and hidden_at is null;
     if not found then return false; end if;
   end if;
   update public.pakat_promotion_requests set status=case when decision='approve' then 'approved' else 'rejected' end,reviewed_at=now(),reviewed_by=actor where id=item;
   return true;
 elsif queue='listing' and decision='restore' then
   update public.karaex_listings set hidden_at=null where id=item and hidden_at is not null;
   return found;
 end if;
 return false;
end $$;
revoke all on function public.pakat_review_market(bigint,uuid,text,text) from public,anon,authenticated;
grant execute on function public.pakat_review_market(bigint,uuid,text,text) to service_role;
