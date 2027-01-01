-- Validate both save formats before switching constraints in this transaction.
alter table wessex.villages add constraint villages_state_v3 check (
  jsonb_array_length(state->'stock')=16 and (state->>'turn')::integer between 0 and 200
  and case when state ? 'hp' then jsonb_array_length(state->'level')=20
    and jsonb_array_length(state->'hp')=20
    else jsonb_array_length(state->'level')=18 end
);
alter table wessex.villages drop constraint villages_state_check;
create or replace function public.wx_save(code_in uuid, doc jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if doc ? 'rev' then
    update wessex.worlds set revision=revision+1, sprint=(doc->>'sprint')::boolean,
      heritage=(doc->>'heritage')::smallint, outcome=nullif(doc->'end','null'::jsonb)
    where code=code_in and revision=(doc->>'rev')::bigint;
  else
    insert into wessex.worlds(code,start_ms,seed,mods)
    values(code_in,(doc->>'start')::bigint,(doc->>'seed')::integer,
      array(select jsonb_array_elements_text(doc->'mods')::smallint))
    on conflict do nothing;
  end if;
  if not found then return false; end if;

  if doc#>'{players,0,s,hp}' is not null then
    update wessex.worlds set rules_version=3 where code=code_in and rules_version<>3;
  end if;
  insert into wessex.villages as v(world,seat,key_hash,account,seq,state)
    select code_in, ord-1, item->>'key', (item->>'uid')::uuid,
      (item->>'seq')::bigint, item->'s'
    from jsonb_array_elements(doc->'players') with ordinality as p(item,ord)
    on conflict (world,seat) do update
      set account=excluded.account, seq=excluded.seq, state=excluded.state
      where (v.account,v.seq,v.state) is distinct from (excluded.account,excluded.seq,excluded.state);

  delete from wessex.offers where world=code_in;
  insert into wessex.offers
    select code_in, "from", id, give, amount, want, ask
    from jsonb_to_recordset(doc->'offers') as o("from" smallint,id smallint,
      give smallint,amount integer,want smallint,ask integer);

  insert into wessex.collection(account,item)
    select account,jsonb_array_elements_text(state->'finds')::smallint
    from wessex.villages where world=code_in and account is not null and not (state ? 'hp')
    on conflict do nothing;
  if doc->>'end' is not null then
    insert into wessex.chronicle(account,world)
      select account,world from wessex.villages
      where world=code_in and seat=0 and account is not null
      on conflict do nothing;
  end if;
  return true;
end;
$$;
create or replace function wessex.check_absence(at_ms bigint)
returns void language plpgsql security invoker set search_path='' as $$
declare
  room uuid;
  gone smallint[];
begin
  for room in
    select w.code from wessex.worlds w
    where w.rules_version=2 and w.outcome is null and exists (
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
-- Each world has one authoritative clock. The endpoint also catches up on demand.
create extension if not exists pg_net;
create function wessex.wake_frontier() returns void language plpgsql
security invoker set search_path='' as $$
declare room uuid;
begin
  for room in
    select w.code from wessex.worlds w where w.rules_version=3 and w.outcome is null
    and exists(select from wessex.villages v where v.world=w.code
      and v.state#>>'{pace,removed}' is null and v.state#>>'{pace,start}' is not null
      and w.start_ms+28800000::bigint*((v.state#>>'{pace,period}')::int+1)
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
select cron.schedule('wessex-frontier','* * * * *','select wessex.wake_frontier()');
