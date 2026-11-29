-- Older listings keep their original photo until the owner replaces it.
alter table public.karaex_listings
  add column thumbnail text check (
    photo is not null and length(thumbnail) between 8 and 56000 or thumbnail is null
  );
