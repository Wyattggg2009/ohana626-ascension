begin;

-- Install after the existing private anniversary tables and their access policies.
-- Release starts in rehearsal. The vault's per-account unlock_at remains authoritative.
create table everlasting_private.room_release (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into everlasting_private.room_release default values;

create table everlasting_private.room_runs (
  owner uuid not null,
  mode text not null check (mode in ('live', 'preview')),
  seed integer not null default floor(random() * 1000000000)::int,
  stage int not null default 0 check (stage between 0 and 3),
  completed_at timestamptz,
  revision bigint not null default 0,
  save jsonb not null default '{"schema":1,"room":{},"found":{},"history":{},"updatedAt":""}',
  updated_at timestamptz not null default now(),
  primary key (owner,mode),
  check (completed_at is null or stage = 3)
);

alter table everlasting_private.room_release enable row level security;
alter table everlasting_private.room_runs enable row level security;
revoke all on everlasting_private.room_release, everlasting_private.room_runs from public, anon, authenticated;

create function everlasting_private.room_enabled() returns boolean
language sql stable security definer set search_path = '' as $$
  select enabled from everlasting_private.room_release where singleton
$$;
revoke all on function everlasting_private.room_enabled() from public, anon, authenticated;
grant execute on function everlasting_private.room_enabled() to authenticated;

-- A circuit projection contains marks for the current relay only. The expected
-- input is kept out of the projection and checked against the row under lock.
create function everlasting_private.room_marks(p_seed int,p_stage int) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  reversed_mark boolean := (p_seed / 1000) % 2 = 1;
  digit_a int := p_seed % 10;
  digit_b int := (p_seed / 10) % 10;
  digit_c int := (p_seed / 100) % 10;
  contact text[] := array['gold','blue','green','pink'];
  i int := 1 + (p_seed / 2000) % 4;
  j int := 1 + (p_seed / 8000) % 4;
  k int := 1 + (p_seed / 32000) % 4;
  memory text := case when (p_seed / 128000) % 2 = 0 then 'September' else 'November' end;
  details jsonb;
begin
  if p_stage=0 then
    details := jsonb_build_object(
      'plate', format('Notch I: %s. Notch II: %s.', case when reversed_mark then (digit_a+3)%10 else digit_a end, case when reversed_mark then digit_a else (digit_a+3)%10 end),
      'monitor', format('Notch I: %s. Notch II: %s.', case when reversed_mark then (digit_b+5)%10 else digit_b end, case when reversed_mark then digit_b else (digit_b+5)%10 end),
      'clock', format('Notch I: %s. Notch II: %s. The relay selector points to %s.', case when reversed_mark then (digit_c+7)%10 else digit_c end, case when reversed_mark then digit_c else (digit_c+7)%10 end, case when reversed_mark then 'II' else 'I' end)
    );
    return jsonb_build_object('expected', concat(digit_a,digit_b,digit_c), 'clues',details);
  elsif p_stage=1 then
    details := jsonb_build_object('note','Terminal legend. 1 Gold, 2 Blue, 3 Green, 4 Pink.',
      'vent', format('Stamped left to right: %s · %s · %s.',i,j,k));
    return jsonb_build_object('expected',concat_ws(',',contact[i],contact[j],contact[k]),'clues',details);
  elsif p_stage=2 then
    details := jsonb_build_object(
      'photo','Two headings on the sleeve. September 14 and November 22. The reader accepts month and day, two digits each.',
      'clock',format('The memory dial is set to %s.',memory));
    return jsonb_build_object('expected',case when memory='September' then '0914' else '1122' end,'clues',details);
  end if;
  return jsonb_build_object('clues','{}'::jsonb);
end
$$;
revoke all on function everlasting_private.room_marks(int,int) from public, anon, authenticated;

create function everlasting_private.room_legacy_gate() returns boolean
language sql stable security definer set search_path = '' as $$
  select not everlasting_private.room_enabled()
    or (auth.uid() is not null and public.ohana_private_role() = 'admin')
$$;
revoke all on function everlasting_private.room_legacy_gate() from public, anon, authenticated;
grant execute on function everlasting_private.room_legacy_gate() to authenticated;

-- A restrictive policy closes the old full-story endpoint when the new room
-- is enabled. Existing role, ownership and unlock policies continue to apply.
create policy room_legacy_story on public.ohana_anniversary_secret
  as restrictive for select to authenticated using ((select everlasting_private.room_legacy_gate()));
create policy room_legacy_final on public.ohana_console_finale
  as restrictive for select to authenticated using ((select everlasting_private.room_legacy_gate()));

create function everlasting_private.room_audio_allowed(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  role_name text;
  valid_unlock boolean;
  milestone int;
begin
  if uid is null or not everlasting_private.room_enabled() then return false; end if;
  role_name := public.ohana_private_role();
  if role_name is distinct from 'player' then return false; end if;
  select exists (select 1 from public.ohana_anniversary_secret s where s.viewer=uid and now()>=s.unlock_at)
    into valid_unlock;
  if not valid_unlock then return false; end if;
  if p_name='welcome.mp3' then return true; end if;
  if p_name='final.mp3' then
    return exists(select 1 from everlasting_private.room_runs where owner=uid and mode='live' and completed_at is not null);
  end if;
  if p_name ~ '^memory-(005|014|022|046|100|250|500|625)\.mp3$' then
    milestone := substring(p_name from 8 for 3)::int;
    return (select count(*) from public.ohana_console_discoveries where viewer=uid)>=milestone;
  end if;
  return false;
end
$$;
revoke all on function everlasting_private.room_audio_allowed(text) from public, anon, authenticated;
grant execute on function everlasting_private.room_audio_allowed(text) to authenticated;
create policy room_private_audio on storage.objects for select to authenticated
  using (bucket_id='ohana-director-audio' and everlasting_private.room_audio_allowed(name));

create function everlasting_private.room_call(p_mode text,p_action text,p_data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  role_name text;
  src public.ohana_anniversary_secret%rowtype;
  existing everlasting_private.room_runs%rowtype;
  old_config jsonb;
  catalog jsonb;
  legacy jsonb;
  marks jsonb;
  safe_path jsonb;
  payload jsonb;
  cleaned jsonb;
  known jsonb;
  exact int;
  distinct_fields int;
  submitted text;
  expected_revision bigint;
  result jsonb := '{}'::jsonb;
begin
  if uid is null or p_mode is null or p_mode not in ('live','preview') then return '{"sealed":true}'; end if;
  role_name := public.ohana_private_role();
  if (p_mode='preview' and role_name is distinct from 'admin') or
     (p_mode='live' and role_name is distinct from 'player') then return '{"sealed":true}'; end if;
  if p_action='entry' then
    return jsonb_build_object('enabled',p_mode='preview' or everlasting_private.room_enabled());
  end if;
  select * into src from public.ohana_anniversary_secret where viewer=uid;
  if not found or now() < src.unlock_at then
    return jsonb_strip_nulls(jsonb_build_object('sealed',true,'opensAt',src.unlock_at));
  end if;
  if p_mode='live' and not everlasting_private.room_enabled() then return '{"disabled":true}'; end if;

  old_config := src.story->'console';
  if jsonb_typeof(old_config->'endings') is distinct from 'array' or jsonb_typeof(old_config->'controls') is distinct from 'array' then
    return '{"unconfigured":true}';
  end if;
  if p_action in ('load','director') then
    select count(*), least(count(distinct nullif(e->>'id','')),count(distinct nullif(e->>'title','')),count(distinct nullif(e->>'text','')))
      into exact,distinct_fields from jsonb_array_elements(old_config->'endings') e where e->>'final' is distinct from 'true';
    if exact <> 625 or distinct_fields <> 625 or jsonb_array_length(old_config->'endings')<>626 then
      return '{"unconfigured":true}';
    end if;
    select jsonb_agg(e order by ord) into catalog from jsonb_array_elements(old_config->'endings') with ordinality j(e,ord)
      where e->>'final' is distinct from 'true';
    old_config := jsonb_build_object('controls',old_config->'controls','endings',catalog,'decoration',old_config->'decoration');
  end if;
  if p_action in ('director','director-state') then
    if p_mode<>'preview' then return '{"sealed":true}'; end if;
    select coalesce(jsonb_agg(jsonb_build_object(
      'mode',r.mode,'stage',r.stage,'complete',r.completed_at is not null,
      'discoveries', (select count(*) from jsonb_object_keys(r.save->'found')),
      'updatedAt',r.updated_at,'revision',r.revision
    ) order by r.updated_at desc),'[]'::jsonb) into legacy from everlasting_private.room_runs r;
    select min(unlock_at) into src.unlock_at from public.ohana_anniversary_secret
      where viewer<>uid and unlock_at>now()-interval '1 year';
    return (case when p_action='director' then jsonb_build_object('config',old_config) else '{}'::jsonb end) ||
      jsonb_build_object('sessions',legacy,'release',
      jsonb_build_object('enabled',everlasting_private.room_enabled(),'opensAt',src.unlock_at,'serverTime',now()));
  end if;
  if p_action='director-final-preview' then
    if p_mode<>'preview' then return '{"sealed":true}'; end if;
    select f.content into payload from public.ohana_console_finale f where f.viewer=uid;
    if payload is null then return '{"unconfigured":true}'; end if;
    return jsonb_build_object('gift',jsonb_build_object('content',payload,'scenes',src.story->'scenes',
      'start',src.story->'start','narration',src.story->'roomFinalNarration'));
  end if;
  if p_action='director-release' then
    if p_mode<>'preview' or p_data->>'value' not in ('open','hold') then return '{"sealed":true}'; end if;
    if p_data->>'value'='open' and (
      not exists (
        select 1 from public.ohana_anniversary_secret s join public.ohana_console_finale f using(viewer)
        where s.viewer<>uid and jsonb_array_length(s.story->'console'->'endings')=626 and f.content is not null
      ) or not exists (select 1 from storage.objects where bucket_id='ohana-director-audio' and name='final.mp3')
    ) then return '{"unconfigured":true}'; end if;
    update everlasting_private.room_release set enabled=p_data->>'value'='open' where singleton;
    return '{"ok":true}';
  end if;
  if p_action not in ('load','state','save','relay','transmit','replay') then return '{"unknown":true}'; end if;
  insert into everlasting_private.room_runs(owner,mode) values(uid,p_mode) on conflict do nothing;
  select * into strict existing from everlasting_private.room_runs where owner=uid and mode=p_mode for update;

  if p_action='save' then
    if p_data->>'expected' is null or p_data->>'expected' !~ '^[0-9]{1,17}$' then return '{"invalid":true}'; end if;
    expected_revision := (p_data->>'expected')::bigint;
    if expected_revision <> existing.revision then
      return jsonb_build_object('conflict',true,'save',existing.save || jsonb_build_object('revision',existing.revision));
    end if;
    payload := p_data->'save';
    if payload->>'schema' is distinct from '1' or octet_length(payload::text) > 155000 or
       jsonb_typeof(payload->'room') is distinct from 'object' or
       jsonb_typeof(payload->'history') is distinct from 'object' or
       jsonb_typeof(payload->'found') is distinct from 'object' then return '{"invalid":true}'; end if;
    select coalesce(jsonb_object_agg(e->>'id', to_jsonb(coalesce(existing.save->'found'->>(e->>'id'),left(payload->'found'->>(e->>'id'),30)))),'{}'::jsonb)
      into known from jsonb_array_elements(src.story->'console'->'endings') e
      where e->>'final' is distinct from 'true'
        and (existing.save->'found' ? (e->>'id') or payload->'found' ? (e->>'id'));
    if p_mode='live' then
      insert into public.ohana_console_discoveries(viewer,ending_id)
        select uid,id from jsonb_object_keys(known) id
        on conflict(viewer,ending_id) do nothing;
      select coalesce(jsonb_object_agg(d.ending_id,d.discovered_at),'{}'::jsonb) into known
        from public.ohana_console_discoveries d where d.viewer=uid
          and exists (select 1 from jsonb_array_elements(src.story->'console'->'endings') e
            where e->>'final' is distinct from 'true' and e->>'id'=d.ending_id);
    end if;
    cleaned := jsonb_build_object('schema',1,'room',payload->'room','history',payload->'history','found',known,
      'preferences',case when jsonb_typeof(payload->'preferences')='object' then payload->'preferences' else '{}'::jsonb end,
      'updatedAt',left(coalesce(payload->>'updatedAt',''),30));
    update everlasting_private.room_runs set revision=revision+1,save=cleaned,updated_at=now() where owner=uid and mode=p_mode
      returning * into existing;
  end if;

  marks := everlasting_private.room_marks(existing.seed,existing.stage);
  if p_action='relay' and existing.completed_at is null and existing.stage<3
    and p_data->>'stage' = existing.stage::text then
    if not everlasting_private.accept(uid,'room-relay-'||p_mode,16) then
      result := '{"limited":true}';
    else
      submitted := lower(btrim(left(coalesce(p_data->>'input',''),40)));
      if submitted = marks->>'expected' then
        update everlasting_private.room_runs set stage=stage+1,updated_at=now() where owner=uid and mode=p_mode
          returning * into existing;
        marks := everlasting_private.room_marks(existing.seed,existing.stage);
      else
        result := '{"wrong":true}';
      end if;
    end if;
  end if;
  if p_action in ('transmit','replay') then
    if (p_action='transmit' and existing.stage=3) or (p_action='replay' and existing.completed_at is not null) then
      select f.content into payload from public.ohana_console_finale f where f.viewer=uid;
      if payload is null then return '{"unconfigured":true}'; end if;
      if existing.completed_at is null then
        update everlasting_private.room_runs set completed_at=now(),updated_at=now() where owner=uid and mode=p_mode
          returning * into existing;
      end if;
      result := jsonb_build_object('gift',jsonb_build_object('content',payload,'scenes',src.story->'scenes',
        'start',src.story->'start','narration',src.story->'roomFinalNarration'));
    end if;
  end if;
  safe_path := jsonb_build_object('stage',existing.stage,'clues',marks->'clues','complete',existing.completed_at is not null);
  if p_action='load' then
    legacy := '[]'::jsonb;
    if p_mode='live' then
      select coalesce(jsonb_agg(jsonb_build_object('id',d.ending_id,'at',d.discovered_at)),'[]'::jsonb)
        into legacy from public.ohana_console_discoveries d where d.viewer=uid;
    end if;
    result := jsonb_build_object('config',old_config,'legacy',legacy);
  end if;
  return result || jsonb_build_object('path',safe_path,'save',existing.save || jsonb_build_object('revision',existing.revision));
end
$$;

revoke all on function everlasting_private.room_call(text,text,jsonb) from public, anon, authenticated;
grant execute on function everlasting_private.room_call(text,text,jsonb) to authenticated;
create function public.ohana_room(p_mode text,p_action text,p_data jsonb default '{}') returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select everlasting_private.room_call(p_mode,p_action,p_data)
$$;
revoke all on function public.ohana_room(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.ohana_room(text,text,jsonb) to authenticated;

commit;
