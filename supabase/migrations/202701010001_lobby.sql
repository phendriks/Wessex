-- Keep wx_save's optimistic transaction, including trades and account rewards.
-- Existing worlds inherit a fresh eight-hour period when first accessed.
create function public.wx_commit(code_in uuid, doc jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if doc ? 'rev' then
    perform 1 from wessex.worlds where code=code_in
      and revision=(doc->>'rev')::bigint for update;
    if not found then return false; end if;
    -- The seat is stable. Only a removed lobby seat may receive a new key.
    update wessex.villages v set key_hash=p.item->>'key', account=null
      from jsonb_array_elements(doc->'players') with ordinality as p(item,ord)
      where v.world=code_in and v.seat=p.ord-1
        and v.state#>>'{pace,removed}'='host' and v.state#>>'{pace,start}' is null
        and v.key_hash<>p.item->>'key';
    update wessex.worlds set start_ms=(doc->>'start')::bigint
      where code=code_in and start_ms<>(doc->>'start')::bigint;
  end if;
  return public.wx_save(code_in,doc);
end;
$$;
revoke all on function public.wx_commit(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.wx_commit(uuid,jsonb) to service_role;

-- Offline counterpart of advance(). A played period is exempt. Lock the world
-- before touching seats so a concurrent user command must retry on revision change.
create extension if not exists pg_cron;
create function wessex.check_absence(at_ms bigint)
returns void language plpgsql security invoker set search_path='' as $$
declare
  room uuid;
  gone smallint[];
begin
  for room in
    select w.code from wessex.worlds w
    where w.outcome is null and exists (
      select 1 from wessex.villages v where v.world=w.code
        and v.state#>>'{pace,removed}' is null and (v.state->>'turn')::int<200
        and (v.state#>>'{pace,start}')::bigint+
          28800000::bigint*((v.state#>>'{pace,period}')::int+1)<=at_ms
    ) for update skip locked
  loop
    with pending as (
      select seat, state->'pace' p,
        (at_ms-(state#>>'{pace,start}')::bigint)/28800000 as period
      from wessex.villages where world=room and state#>>'{pace,removed}' is null
        and (state->>'turn')::int<200
    ), elapsed as (
      select seat,period,least(5,period-(p->>'period')::int+
        case when (p->>'played')::int>0 then -1 else (p->>'strikes')::int end) as strikes
      from pending where period>(p->>'period')::int
    ), changed as (
      update wessex.villages v set
        state=jsonb_set(v.state,'{pace}',(v.state->'pace')||jsonb_build_object(
          'played',0,'period',e.period,'strikes',e.strikes,
          'removed',case when e.strikes>=5 then 'idle' end))
          || case when e.strikes>=5 then '{"open":false}'::jsonb else '{}'::jsonb end,
        seq=seq+case when e.strikes>=5 then 1 else 0 end
      from elapsed e where v.world=room and v.seat=e.seat returning v.seat,e.strikes
    ) select array_agg(seat) filter(where strikes>=5) into gone from changed;
    delete from wessex.offers where world=room and maker=any(gone);
    update wessex.worlds set revision=revision+1 where code=room;
  end loop;
end;
$$;
revoke all on function wessex.check_absence(bigint) from public,anon,authenticated;
select cron.schedule('wessex-absence','* * * * *',
  'select wessex.check_absence((extract(epoch from now())*1000)::bigint)');
