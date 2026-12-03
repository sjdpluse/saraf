alter table public.karaex_listings drop constraint karaex_listings_category_check,
 add constraint karaex_listings_category_check check(category in ('goods','vehicles','property','jobs','services','other','electronics','industry','community','personal','leisure')),
 drop constraint pakat_public_contact,
 add column subcategory text check(length(subcategory) between 1 and 90),
 add column district text check(length(district) between 1 and 60),
 add column item_condition text check(item_condition in ('new','like_new','used')),
 add column photo_count smallint generated always as (cardinality(gallery)) stored;
create index pakat_visible_subcategory on public.karaex_listings(category,subcategory,seq desc) where hidden_at is null;
alter table public.pakat_shops add column opened_at timestamptz;
alter table public.pakat_shops alter column opened_at set default now();

create table public.pakat_ad_notes(
 owner_id bigint not null, listing_id uuid not null references public.karaex_listings(id) on delete cascade,
 note text not null check(length(note) between 1 and 1000),primary key(owner_id,listing_id)
);
alter table public.pakat_ad_notes enable row level security;
revoke all on public.pakat_ad_notes from public,anon,authenticated;
grant select,insert,update,delete on public.pakat_ad_notes to service_role;
create index pakat_liked_by_account on public.pakat_listing_likes(viewer_id,listing_id);

create function public.pakat_discovery_featured(cat text,cities text[],words text[],unit text,low_price bigint,high_price bigint,can_negotiate boolean,
 subs text[],area text,has_image boolean,since_at timestamptz,quality text)
returns table(listing_id uuid) language sql stable security invoker set search_path='' as $$
 with eligible as (
 select a.id,row_number() over(order by a.seq desc)-1 as pos,count(*) over() as total from public.karaex_listings a
 where a.hidden_at is null and a.featured_until>now() and (cat is null or a.category=cat)
 and (cities is null or a.city=any(cities)) and (unit is null or a.currency=unit)
 and (low_price is null or a.price>=low_price) and (high_price is null or a.price<=high_price)
 and (can_negotiate is null or a.negotiable=can_negotiate) and (subs is null or a.subcategory=any(subs))
 and (area is null or strpos(a.district,area)>0) and (not has_image or a.photo_count>0)
 and (since_at is null or a.created_at>=since_at) and (quality is null or a.item_condition=quality)
 and not exists(select 1 from unnest(words) w where strpos(a.search_text,lower(w))=0)
 )
 select id from eligible order by case when total<=4 then pos else
 mod(pos-mod(floor(extract(epoch from now())/3600)::bigint,total)+total,total) end limit 4
$$;
revoke all on function public.pakat_discovery_featured(text,text[],text[],text,bigint,bigint,boolean,text[],text,boolean,timestamptz,text) from public,anon,authenticated;
grant execute on function public.pakat_discovery_featured(text,text[],text[],text,bigint,bigint,boolean,text[],text,boolean,timestamptz,text) to service_role;

create table public.pakat_saved_searches (
 id uuid primary key default gen_random_uuid(), owner_id bigint not null, dest text not null, label text not null check(length(label) between 1 and 180),
 created_at timestamptz not null default now(),unique(owner_id,dest),check(length(dest)<=1000)
);
alter table public.pakat_saved_searches enable row level security;
revoke all on public.pakat_saved_searches from public,anon,authenticated;
grant select,insert,delete on public.pakat_saved_searches to service_role;
create function public.pakat_save_search(actor bigint,path text,caption text) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(actor);
 if exists(select 1 from public.pakat_saved_searches s where s.owner_id=actor and s.dest=path) then return true;end if;
 if (select count(*) from public.pakat_saved_searches s where s.owner_id=actor)>=50 then return false;end if;
 insert into public.pakat_saved_searches(owner_id,dest,label) values(actor,path,caption);
 return true;
end $$;
revoke all on function public.pakat_save_search(bigint,text,text) from public,anon,authenticated;
grant execute on function public.pakat_save_search(bigint,text,text) to service_role;

create table public.pakat_seller_pages(
 owner_id bigint primary key, public_id uuid not null default gen_random_uuid() unique, first_listing_at timestamptz not null
);
alter table public.pakat_seller_pages enable row level security;
revoke all on public.pakat_seller_pages from public,anon,authenticated;
grant select,insert on public.pakat_seller_pages to service_role;
insert into public.pakat_seller_pages(owner_id,first_listing_at) select owner_id,min(created_at) from public.karaex_listings group by owner_id;
create function public.pakat_register_seller() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 insert into public.pakat_seller_pages(owner_id,first_listing_at) values(new.owner_id,new.created_at) on conflict do nothing;
 return null;
end $$;
revoke all on function public.pakat_register_seller() from public,anon,authenticated;
create trigger pakat_listing_seller after insert on public.karaex_listings for each row execute function public.pakat_register_seller();
