-- Telegram user IDs use at most 52 bits. Reserve the next, JS-safe range
-- for website customers in the existing bigint order and KYC ledger.
create table public.saraf_website_accounts (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  customer_id bigint generated always as identity
    (start with 4503599627370496 maxvalue 9007199254740991 no cycle) unique not null
);
alter table public.saraf_website_accounts enable row level security;
revoke all on public.saraf_website_accounts from public, anon, authenticated;
grant select, insert, update on public.saraf_website_accounts to service_role;

create function public.saraf_website_customer_id(account_uuid uuid)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare mapped_id bigint;
begin
  select customer_id into mapped_id from public.saraf_website_accounts where auth_user_id = account_uuid;
  if found then return mapped_id; end if;
  insert into public.saraf_website_accounts (auth_user_id) values (account_uuid)
    on conflict (auth_user_id) do update set auth_user_id = excluded.auth_user_id
    returning customer_id into mapped_id;
  return mapped_id;
end;
$$;
revoke all on function public.saraf_website_customer_id(uuid) from public, anon, authenticated;
grant execute on function public.saraf_website_customer_id(uuid) to service_role;
