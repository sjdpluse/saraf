alter table public.karaex_listings
  add column gallery text[] not null default '{}' check (cardinality(gallery) <= 8),
  add column revision integer not null default 0,
  add column last_mutation uuid;
update public.karaex_listings set gallery=array['legacy'] where has_photo;

create table public.pakat_media_gate (
  digest text primary key check (length(digest)=64)
);
create table public.pakat_media_objects (
  id uuid primary key,
  listing_id uuid not null,
  owner_id bigint not null,
  delete_after timestamptz default (now()+interval '1 hour')
);
create index pakat_media_cleanup on public.pakat_media_objects(delete_after) where delete_after is not null;
alter table public.pakat_media_gate enable row level security;
alter table public.pakat_media_objects enable row level security;
revoke all on public.pakat_media_gate,public.pakat_media_objects from public,anon,authenticated;
grant select on public.pakat_media_gate to service_role;
grant select,insert,update,delete on public.pakat_media_objects to service_role;

-- Register attachments in the same transaction as their ordered gallery. Unattached
-- uploads expire. Replaced and removed objects move to the durable deletion list.
create function public.pakat_track_gallery() returns trigger language plpgsql security invoker set search_path='' as $$
declare before_ids text[] := '{}'; after_ids text[] := '{}'; photo_id text;
begin
  if tg_op <> 'INSERT' then before_ids := old.gallery; end if;
  if tg_op <> 'DELETE' then
    after_ids := new.gallery;
    if cardinality(after_ids) <> (select count(distinct x) from unnest(after_ids) x)
       or ('legacy'=any(after_ids) and new.photo is null) then
      raise exception 'Invalid gallery';
    end if;
    foreach photo_id in array after_ids loop
      if photo_id <> 'legacy' and not (photo_id=any(before_ids)) then
        update public.pakat_media_objects set delete_after=null
          where id=photo_id::uuid and listing_id=new.id and owner_id=new.owner_id and delete_after>now();
        if not found then raise exception 'Image reservation unavailable'; end if;
      end if;
    end loop;
  end if;
  foreach photo_id in array before_ids loop
    if photo_id <> 'legacy' and not (photo_id=any(after_ids)) then
      update public.pakat_media_objects set delete_after=now() where id=photo_id::uuid and listing_id=old.id;
    end if;
  end loop;
  return null;
end $$;
revoke all on function public.pakat_track_gallery() from public,anon,authenticated;
create trigger pakat_track_gallery after insert or delete or update of gallery on public.karaex_listings
  for each row execute function public.pakat_track_gallery();
