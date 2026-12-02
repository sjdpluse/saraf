-- CAPTCHA-free listing publishing: atomic account-level limits before R2 writes.
create table public.pakat_listing_write_limits(
  owner_id bigint primary key,
  minute_start timestamptz not null,
  minute_writes integer not null check(minute_writes>=0),
  day_start timestamptz not null,
  day_writes integer not null check(day_writes>=0),
  day_photos integer not null check(day_photos>=0)
);
alter table public.pakat_listing_write_limits enable row level security;
revoke all on public.pakat_listing_write_limits from public,anon,authenticated;
grant select,insert,update on public.pakat_listing_write_limits to service_role;
create function public.pakat_reserve_listing_write(p_owner bigint,p_photos integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
  minute_bucket timestamptz:=date_trunc('minute',statement_timestamp());
  day_bucket timestamptz:=date_trunc('day',statement_timestamp(),'UTC');
  accepted boolean;
begin
  if p_owner is null or p_owner=0 or p_photos is null or p_photos<0 or p_photos>8 then return false; end if;
  insert into public.pakat_listing_write_limits as q(owner_id,minute_start,minute_writes,day_start,day_writes,day_photos)
  values(p_owner,minute_bucket,1,day_bucket,1,p_photos)
  on conflict(owner_id) do update set
    minute_start=minute_bucket,
    minute_writes=case when q.minute_start=minute_bucket then q.minute_writes+1 else 1 end,
    day_start=day_bucket,
    day_writes=case when q.day_start=day_bucket then q.day_writes+1 else 1 end,
    day_photos=case when q.day_start=day_bucket then q.day_photos+p_photos else p_photos end
  where (q.minute_start<>minute_bucket or q.minute_writes<6)
    and (q.day_start<>day_bucket or (q.day_writes<40 and q.day_photos+p_photos<=120))
  returning true into accepted;
  return coalesce(accepted,false);
end $$;
revoke all on function public.pakat_reserve_listing_write(bigint,integer) from public,anon,authenticated;
grant execute on function public.pakat_reserve_listing_write(bigint,integer) to service_role;
