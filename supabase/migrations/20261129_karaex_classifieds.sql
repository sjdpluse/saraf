-- Both website sign-in methods allocate IDs from the same website-only sequence.
create table public.saraf_website_telegram_accounts (
  subject text primary key check (length(subject) between 1 and 255),
  customer_id bigint not null unique default nextval('public.saraf_website_accounts_customer_id_seq')
);
alter table public.saraf_website_telegram_accounts enable row level security;
revoke all on public.saraf_website_telegram_accounts from public, anon, authenticated;
grant select, insert, update on public.saraf_website_telegram_accounts to service_role;

create function public.karaex_telegram_customer_id(telegram_subject text)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare mapped_id bigint;
begin
  select customer_id into mapped_id from public.saraf_website_telegram_accounts where subject = telegram_subject;
  if found then return mapped_id; end if;
  insert into public.saraf_website_telegram_accounts(subject) values (telegram_subject)
    on conflict (subject) do update set subject = excluded.subject returning customer_id into mapped_id;
  return mapped_id;
end;
$$;
revoke all on function public.karaex_telegram_customer_id(text) from public, anon, authenticated;
grant execute on function public.karaex_telegram_customer_id(text) to service_role;

create table public.karaex_listings (
  id uuid primary key,
  seq bigint generated always as identity unique,
  owner_id bigint not null check(owner_id between 4503599627370496 and 9007199254740991),
  title text not null check(char_length(title) between 2 and 100),
  category text not null check(category in ('goods','vehicles','property','jobs','services','other')),
  city text not null check(char_length(city) between 2 and 60),
  description text not null check(char_length(description) between 10 and 3000),
  price bigint check(price between 0 and 999999999999),
  contact text not null check(contact ~ '^\+?[0-9]{7,15}$'),
  photo text check(length(photo) between 8 and 400000),
  has_photo boolean generated always as (photo is not null) stored,
  search_text text generated always as (lower(translate(title || ' ' || city || ' ' || description,'كي‌','کی '))) stored,
  created_at timestamptz not null default now()
);
create index karaex_listings_owner on public.karaex_listings(owner_id,seq desc);
create index karaex_listings_category on public.karaex_listings(category,seq desc);
alter table public.karaex_listings enable row level security;
revoke all on public.karaex_listings from public, anon, authenticated;
grant select, insert, update, delete on public.karaex_listings to service_role;
