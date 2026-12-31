-- Version 2 lives alongside the original worlds, so rollback never loses a save.
create schema if not exists wessex;
revoke all on schema wessex from public, anon, authenticated;
grant usage on schema wessex to service_role;

create table wessex.worlds (
  code uuid primary key,
  revision bigint not null default 0,
  start_ms bigint not null,
  seed integer not null,
  mods smallint[] not null check (cardinality(mods) <= 3),
  sprint boolean not null default false,
  heritage smallint not null default 0 check (heritage between 0 and 99),
  outcome jsonb,
  rules_version smallint not null default 2
);

create table wessex.villages (
  world uuid references wessex.worlds on delete cascade,
  seat smallint check (seat between 0 and 19),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  account uuid references auth.users on delete set null,
  seq bigint not null check (seq >= 0),
  state jsonb not null check (jsonb_array_length(state->'stock') = 16
    and jsonb_array_length(state->'level') = 18
    and (state->>'turn')::integer between 0 and 200),
  primary key (world, seat),
  unique (world, key_hash),
  unique (world, account)
);
create unique index village_name on wessex.villages (world, lower(state->>'name'));
create index village_owner on wessex.villages (account);

create table wessex.offers (
  world uuid not null,
  maker smallint not null,
  turn_id smallint not null,
  give smallint not null check (give between 0 and 12),
  amount integer not null check (amount > 0),
  want smallint not null check (want between 0 and 12 and want <> give),
  ask integer not null check (ask > 0),
  primary key (world, maker),
  foreign key (world,maker) references wessex.villages on delete cascade
);

create table wessex.collection (
  account uuid references auth.users on delete cascade,
  item smallint check (item between 1 and 99),
  found_at timestamptz not null default now(),
  primary key (account,item)
);
create table wessex.chronicle (
  account uuid references auth.users on delete cascade,
  world uuid references wessex.worlds on delete cascade,
  primary key (account,world)
);
create index chronicle_world on wessex.chronicle(world);
alter table wessex.worlds enable row level security;
alter table wessex.villages enable row level security;
alter table wessex.offers enable row level security;
alter table wessex.collection enable row level security;
alter table wessex.chronicle enable row level security;
revoke all on all tables in schema wessex from public, anon, authenticated;
grant select,insert,update,delete on all tables in schema wessex to service_role;

create function public.wx_read(code_in uuid, user_in uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'xp', (select count(*) from wessex.chronicle where account=user_in)
        + (select count(*) from wessex.collection where account=user_in),
    'items', array(select item from wessex.collection where account=user_in order by item),
    'world', (select jsonb_build_object(
      'rev',revision,'start',start_ms,'seed',seed,'mods',mods,'heritage',heritage,
      'sprint',sprint,'end',outcome,
      'players',(select jsonb_agg(jsonb_build_object(
        'key',key_hash,'uid',account,'seq',seq,'s',state) order by seat)
        from wessex.villages where world=code_in),
      'offers',array(select jsonb_build_object('from',maker,'id',turn_id,
        'give',give,'amount',amount,'want',want,'ask',ask)
        from wessex.offers where world=code_in order by maker)
    ) from wessex.worlds where code=code_in)
  );
$$;

-- Optimistic lock for all village updates, both sides of a trade and permanent rewards.
create function public.wx_save(code_in uuid, doc jsonb)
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
    from wessex.villages where world=code_in and account is not null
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
revoke execute on function public.wx_read(uuid,uuid), public.wx_save(uuid,jsonb)
  from public,anon,authenticated;
grant execute on function public.wx_read(uuid,uuid), public.wx_save(uuid,jsonb) to service_role;

