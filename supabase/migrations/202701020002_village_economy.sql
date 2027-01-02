-- New villages append fruit and livestock meat after the three score slots.
alter table wessex.villages add constraint villages_state_economy check (
  jsonb_array_length(state->'stock')=case when state->>'expanded'='true' then 18 else 16 end
  and (state->>'turn')::integer between 0 and coalesce((state#>>'{timing,turns}')::integer,200)
  and case when state ? 'hp' then
    jsonb_array_length(state->'level') between 20 and 1000
    and jsonb_array_length(state->'hp')=jsonb_array_length(state->'level')
    else jsonb_array_length(state->'level')=18 end
);
alter table wessex.villages drop constraint villages_state_editable;

alter table wessex.offers
  drop constraint offers_give_check,
  drop constraint offers_want_check,
  add constraint offers_give_food check (give between 0 and 12 or give in (16,17)),
  add constraint offers_want_food check (want <> give and (want between 0 and 12 or want in (16,17)));
