create table public.rsvps (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  full_name   text not null check (char_length(btrim(full_name)) between 2 and 100),
  attending   boolean not null,
  menu        text check (menu in ('carne','pesce','vegetariano','vegano','bambino')),
  allergens   text check (char_length(allergens) <= 500),
  notes       text check (char_length(notes) <= 1000),
  constraint menu_required_if_attending check (not attending or menu is not null)
);

alter table public.rsvps enable row level security;

revoke all on public.rsvps from anon, authenticated;
grant insert (full_name, attending, menu, allergens, notes) on public.rsvps to anon;

create policy "anon can submit rsvp" on public.rsvps
  for insert to anon with check (true);

create view public.rsvp_summary with (security_invoker = true) as
  select attending, menu, count(*) as total
  from public.rsvps
  group by attending, menu;

revoke all on public.rsvp_summary from anon, authenticated;

-- used by the keep-alive workflow
create function public.ping() returns int
  language sql stable set search_path = '' as $$ select 1 $$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon;
