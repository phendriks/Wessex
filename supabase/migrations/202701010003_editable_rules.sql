-- Preserve the classic 18-slot format. Additional producers extend both arrays together.
-- Existing worlds without a saved clock retain the 200-turn, eight-hour defaults.
alter table wessex.villages add constraint villages_state_editable check (
  jsonb_array_length(state->'stock')=16
  and (state->>'turn')::integer between 0 and coalesce((state#>>'{timing,turns}')::integer,200)
  and case when state ? 'hp' then
    jsonb_array_length(state->'level') between 20 and 1000
    and jsonb_array_length(state->'hp')=jsonb_array_length(state->'level')
    else jsonb_array_length(state->'level')=18 end
);
alter table wessex.villages drop constraint villages_state_v3;

create or replace function wessex.wake_frontier() returns void language plpgsql
security invoker set search_path='' as $$
declare room uuid;
begin
  for room in
    select w.code from wessex.worlds w where w.rules_version=3 and w.outcome is null
    and exists(select from wessex.villages v where v.world=w.code
      and v.state#>>'{pace,removed}' is null and v.state#>>'{pace,start}' is not null
      and w.start_ms+round(coalesce((v.state#>>'{timing,windowHours}')::numeric,8)*3600000)::bigint*((v.state#>>'{pace,period}')::int+1)
        <= floor(extract(epoch from now())*1000)::bigint)
    order by w.start_ms limit 100
  loop
    perform net.http_post(
      url:='https://dedfhfymsmzpgzsnxlof.supabase.co/functions/v1/wessex',
      body:=jsonb_build_object('op','tick','room',room),timeout_milliseconds:=15000);
  end loop;
end;
$$;
revoke all on function wessex.wake_frontier() from public, anon, authenticated;
