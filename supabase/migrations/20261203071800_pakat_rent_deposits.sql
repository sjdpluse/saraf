alter table public.karaex_listings add column rental_deposit bigint check(rental_deposit between 0 and 999999999999);
