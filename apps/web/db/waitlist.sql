-- Launch waitlist: private confirmed subscribers only.
-- Run once in the Supabase SQL editor for the launch environment.
create table if not exists public.waitlist_subscribers (
  email text primary key check (char_length(email) between 6 and 254),
  confirmed_at timestamptz not null,
  source text not null default 'launch-landing',
  created_at timestamptz not null default now()
);
alter table public.waitlist_subscribers enable row level security;
-- Never permit browser/anonymous roles to read the list.
revoke all on public.waitlist_subscribers from anon, authenticated;
create index if not exists waitlist_subscribers_confirmed_at_idx
  on public.waitlist_subscribers(confirmed_at desc);
