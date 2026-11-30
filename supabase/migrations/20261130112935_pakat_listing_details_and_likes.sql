alter table public.karaex_listings
  alter column contact drop not null,
  add column excerpt text generated always as (left(description,160)) stored,
  add column whatsapp text check (whatsapp ~ '^\+[1-9][0-9]{6,14}$'),
  add column telegram text check (telegram ~ '^[A-Za-z][A-Za-z0-9_]{3,31}$'),
  add column currency text not null default 'AFN' check (currency in ('AFN','USD')),
  add column negotiable boolean not null default false,
  add column latitude double precision check (latitude between -85 and 85),
  add column longitude double precision check (longitude between -180 and 180),
  add constraint pakat_location_pair check ((latitude is null) = (longitude is null)),
  add constraint pakat_public_contact check (num_nonnulls(contact,whatsapp,telegram)>0);
update public.karaex_listings set negotiable=true where price is null;

create table public.pakat_listing_likes (
  listing_id uuid not null references public.karaex_listings(id) on delete cascade,
  viewer_id bigint not null,
  primary key(listing_id,viewer_id)
);
create table public.pakat_like_counts (
  listing_id uuid primary key references public.karaex_listings(id) on delete cascade,
  total integer not null check(total >= 0),
  version bigint not null
);
alter table public.pakat_listing_likes enable row level security;
alter table public.pakat_like_counts enable row level security;
revoke all on public.pakat_listing_likes,public.pakat_like_counts from public,anon,authenticated;
grant select,insert,delete on public.pakat_listing_likes to service_role;
grant select,insert,update on public.pakat_like_counts to service_role;
grant select on public.pakat_like_counts to anon,authenticated;
create policy read_public_listing_counts on public.pakat_like_counts for select to anon,authenticated using(true);
alter publication supabase_realtime add table public.pakat_like_counts;

create function public.pakat_set_listing_like(ad uuid, viewer bigint, liked boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare changed integer; delta integer; stats public.pakat_like_counts;
begin
  perform id from public.karaex_listings where id=ad for update;
  if not found then return null; end if;
  if liked then
    insert into public.pakat_listing_likes values (ad,viewer) on conflict do nothing;
    delta:=1;
  else
    delete from public.pakat_listing_likes where listing_id=ad and viewer_id=viewer;
    delta:=-1;
  end if;
  get diagnostics changed=row_count;
  if changed>0 then
    if liked then
      insert into public.pakat_like_counts as c values(ad,1,1)
        on conflict(listing_id) do update set total=c.total+1, version=c.version+1;
    else
      update public.pakat_like_counts set total=total+delta,version=version+1 where listing_id=ad;
    end if;
  end if;
  select * into stats from public.pakat_like_counts where listing_id=ad;
  return jsonb_build_object('liked',liked,'total',coalesce(stats.total,0),'version',coalesce(stats.version,0));
end $$;
revoke all on function public.pakat_set_listing_like(uuid,bigint,boolean) from public,anon,authenticated;
grant execute on function public.pakat_set_listing_like(uuid,bigint,boolean) to service_role;
