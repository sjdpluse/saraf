create table public.karaex_telegram_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  login_nonce text unique not null check (login_nonce ~ '^[0-9a-f]{64}$'),
  customer_id bigint not null references public.saraf_website_telegram_accounts(customer_id) on delete cascade,
  telegram_id bigint not null check (telegram_id > 0 and telegram_id < 4503599627370496),
  first_name text not null,
  last_name text not null,
  username text not null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  revoked boolean not null default false
);
create index karaex_tg_sessions_expiry on public.karaex_telegram_sessions(expires_at);
create index karaex_tg_sessions_customer on public.karaex_telegram_sessions(customer_id);
alter table public.karaex_telegram_sessions enable row level security;
revoke all on public.karaex_telegram_sessions from public,anon,authenticated;
grant select,insert,update,delete on public.karaex_telegram_sessions to service_role;
