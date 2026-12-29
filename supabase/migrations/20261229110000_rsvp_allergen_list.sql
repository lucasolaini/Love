alter table public.rsvps
  add column allergen_list text[] not null default '{}'
  check (allergen_list <@ array['glutine','crostacei','uova','pesce','arachidi','soia','latte','frutta_a_guscio','sedano','senape','sesamo','solfiti','lupini','molluschi']::text[]);

grant insert (allergen_list) on public.rsvps to anon;

create or replace view public.rsvp_summary with (security_invoker = true) as
  select
    count(*) filter (where attending)                                as adults,
    coalesce(sum(children) filter (where attending), 0)              as children,
    count(*) filter (where attending and vegetarian)                 as vegetarian,
    count(*) filter (where attending and vegan)                      as vegan,
    count(*) filter (where attending and celiac)                     as celiac,
    count(*) filter (where attending and (cardinality(allergen_list) > 0 or allergens is not null)) as with_allergies,
    count(*) filter (where not attending)                            as declined
  from public.rsvps;
