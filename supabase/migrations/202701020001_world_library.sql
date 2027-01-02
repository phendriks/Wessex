-- Additive. Roll back the Edge Function first, then drop public.wx_library(uuid).
begin;
create or replace function public.wx_library(user_in uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'room',mine.world,'id',mine.seat,'name',mine.state->>'name',
    'turn',(mine.state->>'turn')::integer + case when mine.state->>'open'='true' then 1 else 0 end,
    'state',case when w.outcome is not null then 'finished'
                 when mine.state#>>'{pace,start}' is null then 'lobby' else 'playing' end,
    'players',(select jsonb_agg(v.state->>'name' order by v.seat)
               from wessex.villages v where v.world=mine.world and v.state#>>'{pace,removed}' is null)
  ) order by w.start_ms desc,mine.world),'[]'::jsonb)
  from wessex.villages mine join wessex.worlds w on w.code=mine.world
  where mine.account=user_in and mine.state#>>'{pace,removed}' is null;
$$;
revoke all on function public.wx_library(uuid) from public, anon, authenticated;
grant execute on function public.wx_library(uuid) to service_role;
commit;
