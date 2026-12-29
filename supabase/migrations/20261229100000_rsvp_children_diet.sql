drop view public.rsvp_summary;

alter table public.rsvps drop constraint menu_required_if_attending;
alter table public.rsvps drop column menu;

alter table public.rsvps
  add column children   smallint not null default 0 check (children between 0 and 10),
  add column vegetarian boolean  not null default false,
  add column vegan      boolean  not null default false,
  add column celiac     boolean  not null default false,
  add constraint children_only_if_attending check (attending or children = 0);

grant insert (children, vegetarian, vegan, celiac) on public.rsvps to anon;

create view public.rsvp_summary with (security_invoker = true) as
  select
    count(*) filter (where attending)                                as adults,
    coalesce(sum(children) filter (where attending), 0)              as children,
    count(*) filter (where attending and vegetarian)                 as vegetarian,
    count(*) filter (where attending and vegan)                      as vegan,
    count(*) filter (where attending and celiac)                     as celiac,
    count(*) filter (where attending and allergens is not null)      as with_allergies,
    count(*) filter (where not attending)                            as declined
  from public.rsvps;

revoke all on public.rsvp_summary from anon, authenticated;
