begin;

-- Extends the existing OHANA Auth and state contract. No legacy writes or role changes.
create schema if not exists everlasting_private;
revoke all on schema everlasting_private from public, anon, authenticated;

create table everlasting_private.releases (
  id bigint generated always as identity primary key,
  scenes jsonb not null check (jsonb_typeof(scenes) = 'array'),
  created_at timestamptz not null default now()
);

create table everlasting_private.artwork (
  path text primary key check (path ~ '^[A-Za-z0-9/_-]+[.]webp$'),
  content bytea not null check (octet_length(content) between 1 and 250000)
);

create table everlasting_private.config (
  singleton boolean primary key default true check (singleton),
  premiere_at timestamptz not null default '2026-12-15 00:00:00+00'
    check (premiere_at >= '2026-12-14 05:00:00+00'),
  armed boolean not null default false,
  difficulty integer not null default 2 check (difficulty between 0 and 4),
  sync boolean not null default true,
  safe boolean not null default false,
  paused boolean not null default false,
  live_letter boolean not null default true,
  release_id bigint references everlasting_private.releases,
  draft jsonb not null default '[]' check (jsonb_typeof(draft) = 'array'),
  revision bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into everlasting_private.config default values;

create table everlasting_private.config_history (
  revision bigint primary key,
  settings jsonb not null,
  saved_at timestamptz not null default now()
);

create table everlasting_private.runs (
  owner uuid not null,
  mode text not null check (mode in ('live','preview')),
  release_id bigint not null references everlasting_private.releases,
  position integer not null default 0 check (position >= 0),
  frontier integer not null default 0 check (frontier >= position),
  checkpoint integer not null default 0 check (checkpoint between 0 and frontier),
  complete boolean not null default false,
  revision bigint not null default 0,
  last_request uuid,
  last_effect text,
  hint_count integer not null default 0,
  solved_steps integer[] not null default '{}',
  elapsed_seconds integer not null default 0,
  last_error text,
  hint_position integer,
  hint_level integer not null default 0,
  quality text check (quality in ('Low','Medium','High','Cinematic')),
  started_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  primary key (owner, mode)
);

create table everlasting_private.limits (
  owner uuid not null,
  bucket text not null,
  window_start timestamptz not null default clock_timestamp(),
  requests integer not null default 1,
  primary key (owner,bucket)
);

create table everlasting_private.memories (
  id bigint generated always as identity primary key,
  owner uuid not null,
  kind text not null check (kind in ('memory','time capsule','guestbook','favorite')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) <= 3000),
  opens_at date,
  created_at timestamptz not null default now(),
  unique (owner,kind,title)
);

alter table everlasting_private.releases enable row level security;
alter table everlasting_private.artwork enable row level security;
alter table everlasting_private.config enable row level security;
alter table everlasting_private.config_history enable row level security;
alter table everlasting_private.runs enable row level security;
alter table everlasting_private.limits enable row level security;
alter table everlasting_private.memories enable row level security;
revoke all on all tables in schema everlasting_private from public, anon, authenticated;

-- Restrict the browser to one aggregate request for launch status, with no story fields.
create function everlasting_private.signal() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('server_time', now(), 'premiere_at', premiere_at,
    'on_air', armed and release_id is not null and now() >= premiere_at)
  from everlasting_private.config where singleton
$$;
revoke all on function everlasting_private.signal() from public;
grant usage on schema everlasting_private to anon, authenticated;
grant execute on function everlasting_private.signal() to anon, authenticated;
create function public.everlasting_signal() returns jsonb
language sql stable set search_path = '' as $$ select everlasting_private.signal() $$;
revoke all on function public.everlasting_signal() from public;
grant execute on function public.everlasting_signal() to anon, authenticated;

create function everlasting_private.accept(p_owner uuid,p_bucket text,p_max integer) returns boolean
language sql volatile set search_path = ''
as $$
  insert into everlasting_private.limits as l(owner,bucket) values(p_owner,p_bucket)
  on conflict(owner,bucket) do update set
    requests = case when l.window_start + interval '30 seconds' < clock_timestamp()
      then 1 else least(l.requests + 1,p_max+1) end,
    window_start = case when l.window_start + interval '30 seconds' < clock_timestamp()
      then clock_timestamp() else l.window_start end
  returning requests <= p_max
$$;

create function everlasting_private.diff_snapshot(c everlasting_private.config) returns jsonb
language sql immutable set search_path = ''
as $$
  select to_jsonb(c) - array['singleton','draft','revision','updated_at']
$$;

-- Only the server uses the ordered expected values. The public scene projection below
-- describes what to operate and the clues available at this checkpoint.
create function everlasting_private.expected(scene jsonb, level int, fragments jsonb) returns jsonb
language plpgsql immutable set search_path = ''
as $$
declare
  answer jsonb := coalesce(scene->'solutions'->level,scene->'solution');
  day text;
  evidence jsonb := '[]'::jsonb;
begin
  if scene->>'mechanic' <> 'evidence' then return answer; end if;
  for day in select value from jsonb_array_elements_text(scene->'evidence_order') loop
    if coalesce(fragments->>('d'||day),'') = '' then return null; end if;
    evidence := evidence || jsonb_build_array(upper(fragments->>('d'||day)));
  end loop;
  return evidence;
end
$$;

create function everlasting_private.for_client(scene jsonb, level int, fragments jsonb, show_letter boolean)
returns jsonb language plpgsql volatile set search_path = ''
as $$
declare
  safe_scene jsonb;
  pinned jsonb;
  expected jsonb;
  count integer;
  memory jsonb;
  safe_options jsonb;
  safe_nodes jsonb;
begin
  if scene is null then return null; end if;
  if scene->>'kind' = 'archive' and not show_letter then
    return jsonb_build_object('kind','archive','title',scene->>'title','chapter',scene->'chapter',
      'theme',scene->>'theme','caption','Authorization pending. You can continue to the credits.');
  end if;
  expected := everlasting_private.expected(scene,level,fragments);
  count := case when jsonb_typeof(expected) = 'array' then jsonb_array_length(expected) else 1 end;
  if scene ? 'evidence_days' then
    select jsonb_agg(jsonb_build_object('day',value,'stamp',fragments->>('d'||value)))
      into pinned from jsonb_array_elements_text(scene->'evidence_days');
  end if;
  select jsonb_agg(jsonb_build_object('id',v->>'id','label',v->>'label','note',v->>'note') order by n)
    into safe_options from jsonb_array_elements(coalesce(scene->'options_by_level'->level,scene->'options','[]'::jsonb))
    with ordinality a(v,n);
  select jsonb_agg(jsonb_build_object('id',v->>'id','label',v->>'label','note',v->>'note','x',v->'x','y',v->'y') order by n)
    into safe_nodes from jsonb_array_elements(coalesce(scene->'nodes','[]'::jsonb)) with ordinality a(v,n);
  if scene->>'memory_day' ~ '^([1-9]|1[0-9]|20)$' then
    begin
      memory := to_jsonb(public.ohana_world(p_action=>'get',p_day=>(scene->>'memory_day')::int));
    exception when undefined_function then memory := null;
    end;
  end if;
  safe_scene := jsonb_build_object(
    'kind',scene->'kind','title',scene->'title','chapter',scene->'chapter','section',scene->'section',
    'caption',scene->'caption','beats',coalesce(scene->'beats','[]'::jsonb) ||
      case when nullif(memory->'chapter'->>'memory','') is not null then jsonb_build_array(memory->'chapter'->>'memory') else '[]'::jsonb end,'theme',scene->'theme','clue',scene->'clue',
    'objective',scene->'objective','mechanic',scene->'mechanic','nodes',safe_nodes,
    'options',safe_options,
    'evidence',pinned,'size',count,'window',scene->'windows'->level,
    'speaker',scene->'speaker','audio',scene->'audio','photos',scene->'photos','letter',scene->'letter',
    'envelope',scene->'envelope','timeline',scene->'timeline','credits',scene->'credits',
    'unlock',scene->'unlock','pace',scene->'pace','art',scene->'art','next_label',scene->'next_label');
  return jsonb_strip_nulls(safe_scene);
end
$$;

create function everlasting_private.validate(p_scenes jsonb) returns void
language plpgsql immutable set search_path = ''
as $$
declare node jsonb; step int := 0; kind text;
begin
  if jsonb_typeof(p_scenes) is distinct from 'array' or jsonb_array_length(p_scenes) not between 2 and 100
    or octet_length(p_scenes::text) > 400000 then
    raise exception 'Specify between 2 and 100 scenes, within the 400 KB limit.';
  end if;
  for node in select value from jsonb_array_elements(p_scenes) loop
    kind := node->>'kind';
    if jsonb_typeof(node) <> 'object' or coalesce(char_length(node->>'title'),0) not between 1 and 240
      or kind is null or kind not in ('story','field','puzzle','response','archive','credits','museum','end')
      or (kind = 'end') <> (step = jsonb_array_length(p_scenes)-1)
      or coalesce(node->>'chapter','') !~ '^([1-9]|10)$' then
      raise exception 'Invalid scene at position %.', step + 1;
    end if;
    if exists(select 1 from jsonb_each(node) kv where key in
        ('beats','nodes','windows','hints','options','options_by_level','photos','timeline','credits','evidence_days','evidence_order','solutions')
        and jsonb_typeof(value) <> 'array') then
      raise exception 'Scene % has an invalid list field.', step + 1;
    end if;
    if kind in ('field','puzzle') and not (node ?| array['solution','solutions','evidence_order']) then
      raise exception 'Missing validation for scene %.', step + 1;
    end if;
    step := step + 1;
  end loop;
end
$$;

create function everlasting_private.call(p_action text,p_data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  role_name text;
  clearance public.ohana_progress;
  mode_name text := case when p_data->>'mode' = 'preview' then 'preview' else 'live' end;
  c everlasting_private.config;
  r everlasting_private.runs;
  scenes jsonb;
  scene jsonb;
  fragments jsonb;
  current_scene jsonb;
  old_settings jsonb;
  next_config jsonb;
  step int;
  request_id uuid;
  difficulty integer;
  target uuid;
  effect text;
  answer jsonb;
  submitted jsonb;
  good boolean;
  reply jsonb := '{}'::jsonb;
  data jsonb;
begin
  if uid is null then raise exception 'Sign in to OHANA first.' using errcode = '42501'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 450000 then
    raise exception 'Invalid request.';
  end if;

  role_name := public.ohana_private_role();
  if role_name is null or role_name not in ('admin','player') then
    raise exception 'OHANA clearance required.' using errcode = '42501';
  end if;
  select * into strict c from everlasting_private.config where singleton;

  if p_action in ('desk','configure','draft','publish','rollback','command','preview_reset','cleanup') then
    if role_name <> 'admin' then raise exception 'Director clearance required.' using errcode = '42501'; end if;
    if p_action = 'desk' then
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into data from (
        select owner,position,frontier,checkpoint,complete,hint_count,quality,elapsed_seconds,solved_steps,last_error,started_at,seen_at,release_id
        from everlasting_private.runs where mode = 'live' order by seen_at desc limit 20
      ) x;
      select coalesce(jsonb_agg(jsonb_build_object('position',n-1,'title',v->>'title','chapter',v->>'chapter',
        'objective',v->>'objective','kind',v->>'kind') order by n), '[]'::jsonb) into reply
        from everlasting_private.releases rel, jsonb_array_elements(rel.scenes) with ordinality as a(v,n)
        where rel.id = c.release_id;
      return jsonb_build_object('settings',to_jsonb(c),'sessions',data,'scenes',reply,
        'server_time',now(),'history',(select coalesce(jsonb_agg(revision order by revision desc),'[]'::jsonb)
          from (select revision from everlasting_private.config_history order by revision desc limit 30) h));
    end if;
    if not everlasting_private.accept(uid,'director',35) then return '{"rate_limited":true}'; end if;

    if p_action = 'preview_reset' then
      delete from everlasting_private.runs where owner=uid and mode='preview';
      return '{"ok":true}';
    elsif p_action = 'cleanup' then
      delete from everlasting_private.runs where mode='preview' and seen_at < now() - interval '7 days';
      delete from everlasting_private.limits where window_start < now() - interval '1 day';
      return '{"ok":true}';
    end if;

    select * into strict c from everlasting_private.config where singleton for update;
    if p_action in ('configure','draft','publish','rollback') then
      if (p_data->>'revision')::bigint is distinct from c.revision then
        raise exception 'Settings changed in another session. Reload and try again.';
      end if;
      if p_action = 'draft' then
        perform everlasting_private.validate(p_data->'scenes');
        update everlasting_private.config set draft=p_data->'scenes', revision=revision+1,
          updated_at=now() where singleton;
        return '{"ok":true}';
      end if;
      insert into everlasting_private.config_history(revision,settings)
        values(c.revision,everlasting_private.diff_snapshot(c));
      if p_action = 'publish' then
        if c.armed then raise exception 'Disarm live access before publishing.'; end if;
        perform everlasting_private.validate(c.draft);
        insert into everlasting_private.releases(scenes) values(c.draft) returning id into c.release_id;
        update everlasting_private.config set release_id=c.release_id,revision=revision+1,
          updated_at=now() where singleton;
        return '{"ok":true}';
      end if;
      if p_action = 'rollback' then
        select settings into strict old_settings from everlasting_private.config_history
          where revision = (p_data->>'restore')::bigint;
        next_config := old_settings || '{"armed":false,"paused":false}'::jsonb;
      else
        next_config := everlasting_private.diff_snapshot(c) || ((p_data->'settings') -
          array['release_id','revision','draft','singleton','updated_at']);
      end if;
      if next_config is null or jsonb_typeof(next_config) <> 'object' then raise exception 'Invalid settings.'; end if;
      update everlasting_private.config set
        premiere_at=(next_config->>'premiere_at')::timestamptz, armed=(next_config->>'armed')::boolean,
        difficulty=(next_config->>'difficulty')::int, sync=(next_config->>'sync')::boolean,
        safe=(next_config->>'safe')::boolean, paused=(next_config->>'paused')::boolean,
        live_letter=(next_config->>'live_letter')::boolean, release_id=(next_config->>'release_id')::bigint,
        revision=revision+1, updated_at=now() where singleton;
      return '{"ok":true}';
    end if;

    effect := p_data->>'command';
    if effect in ('pause','resume','start','end','safe','letter') then
      if effect='start' and c.release_id is null then raise exception 'Publish a release before arming the event.'; end if;
      insert into everlasting_private.config_history(revision,settings)
        values(c.revision,everlasting_private.diff_snapshot(c));
      update everlasting_private.config set
        paused=case effect when 'pause' then true when 'resume' then false else c.paused end,
        armed=case effect when 'start' then true when 'end' then false else c.armed end,
        safe=case when effect='safe' then true else c.safe end,
        live_letter=case when effect='letter' then true else c.live_letter end,
        revision=revision+1,updated_at=now() where singleton;
      return '{"ok":true}';
    end if;

    if not c.sync then raise exception 'Enable live synchronization to send player commands.'; end if;
    target := (p_data->>'owner')::uuid;
    select * into strict r from everlasting_private.runs where owner=target and mode='live' for update;
    if r.complete then raise exception 'This player has completed the event.'; end if;
    select releases.scenes into scenes from everlasting_private.releases where id=r.release_id;
    step := r.position;
    if effect = 'jump' then step := (p_data->>'position')::int;
    elsif effect in ('boss','credits','post') then
      select min(n)-1 into step from jsonb_array_elements(scenes) with ordinality a(v,n)
      where (effect='boss' and v->>'chapter'='6') or (effect='credits' and v->>'kind'='credits')
        or (effect='post' and v->>'kind'='museum');
    elsif effect = 'restore' then step := r.checkpoint;
    elsif effect = 'restart' then
      select min(n)-1 into step from jsonb_array_elements(scenes) with ordinality a(v,n)
        where v->>'chapter'=scenes->r.position->>'chapter';
    elsif effect = 'skip' then step := r.position+1;
    elsif effect is null or effect not in ('cinematic','dialogue','effect') then raise exception 'Unknown command.';
    end if;
    if step is null or step not between 0 and jsonb_array_length(scenes)-2 then raise exception 'Invalid checkpoint.'; end if;
    update everlasting_private.runs set position=step, frontier=greatest(frontier,step),
      hint_position=null, hint_level=0, revision=revision+1, last_request=null,
      solved_steps=case when effect='skip' and scenes->r.position->>'kind' in ('field','puzzle')
        and not r.position=any(solved_steps) then array_append(solved_steps,r.position) else solved_steps end,
      last_effect=case when effect in ('cinematic','dialogue','effect') then effect else null end
      where owner=target and mode='live';
    return '{"ok":true}';
  end if;

  if p_action = 'artwork' then
    if not everlasting_private.media(p_data->>'path',false) then
      raise exception 'Asset clearance required.' using errcode = '42501';
    end if;
    if not everlasting_private.accept(uid,'artwork',30) then return '{"rate_limited":true}'; end if;
    select jsonb_build_object('content',replace(encode(content,'base64'),chr(10),'')) into data
      from everlasting_private.artwork where path=p_data->>'path';
    return coalesce(data,'{}'::jsonb);
  end if;

  if role_name='player' then
    select * into clearance from public.ohana_progress as progress where progress.uid=auth.uid();
  end if;

  if p_action = 'availability' then
    return jsonb_build_object('completed',role_name='player'
      and exists(select 1 from everlasting_private.runs where owner=uid and mode='live' and complete));
  end if;

  if mode_name = 'preview' then
    if role_name <> 'admin' then raise exception 'Director clearance required.' using errcode = '42501'; end if;
  elsif role_name <> 'player' or not coalesce(clearance.vault_unlocked,false)
      or not coalesce(clearance.solved_days @> array(select generate_series(1,20)),false) then
    return '{"sealed":true}';
  elsif not c.armed or now() < c.premiere_at then
    if p_action is null or p_action not in ('read','replay','replay_check','museum','remember') or not exists (
      select 1 from everlasting_private.runs where owner=uid and mode='live' and complete
    ) then return '{"sealed":true}'; end if;
  end if;
  if c.release_id is null and not exists (select 1 from everlasting_private.runs where owner=uid and mode=mode_name) then
    return '{"unconfigured":true}';
  end if;
  if p_action is null or p_action not in ('read','act','hint','telemetry','preview_jump','replay','replay_check','museum','remember') then
    raise exception 'Unknown operation.';
  end if;

  if not everlasting_private.accept(uid,'run-'||mode_name,120) then return '{"rate_limited":true}'; end if;
  insert into everlasting_private.runs(owner,mode,release_id)
    select uid,mode_name,c.release_id where c.release_id is not null
    on conflict(owner,mode) do nothing;
  select * into strict r from everlasting_private.runs where owner=uid and mode=mode_name for update;
  select releases.scenes into strict scenes from everlasting_private.releases where id=r.release_id;
  scene := scenes->r.position;
  difficulty := c.difficulty;
  fragments := coalesce(clearance.fragments,'{}'::jsonb);
  if mode_name = 'preview' then
    select jsonb_object_agg('d'||day,chr(64+day)) into fragments from generate_series(1,20) as t(day);
  end if;

  if p_action = 'preview_jump' then
    if mode_name <> 'preview' then raise exception 'Director clearance required.' using errcode = '42501'; end if;
    step := (p_data->>'position')::int;
    if step is null or step not between 0 and jsonb_array_length(scenes)-1 then raise exception 'Invalid scene.'; end if;
    update everlasting_private.runs set position=step,frontier=greatest(frontier,step),
      complete=step=jsonb_array_length(scenes)-1, revision=revision+1, hint_level=0, hint_position=null
      where owner=uid and mode=mode_name returning * into r;
  elsif p_action in ('replay','replay_check') then
    step := (p_data->>'position')::int;
    if not r.complete or step is null or step not between 0 and jsonb_array_length(scenes)-1 then
      raise exception 'Replay unlocks after completion.' using errcode = '42501';
    end if;
    current_scene := scenes->step;
    if p_action = 'replay_check' then
      if not everlasting_private.accept(uid,'replay-'||mode_name,20) then return '{"rate_limited":true}'; end if;
      answer := everlasting_private.expected(current_scene,difficulty,fragments);
      good := current_scene->>'kind' not in ('field','puzzle') or answer=p_data->'answer';
      return jsonb_build_object('correct',coalesce(good,false));
    end if;
    return jsonb_build_object('position',step,'total',jsonb_array_length(scenes),'difficulty',difficulty,
      'scene',everlasting_private.for_client(current_scene,difficulty,fragments,c.live_letter or mode_name='preview'));
  elsif p_action in ('museum','remember') then
    if not r.complete then raise exception 'The archive is sealed.' using errcode = '42501'; end if;
    if p_action = 'remember' then
      if mode_name <> 'live' then raise exception 'Rehearsal is read only.'; end if;
      if not everlasting_private.accept(uid,'museum',10) then return '{"rate_limited":true}'; end if;
      if (select count(*) from everlasting_private.memories where owner=uid) >= 200 then
        raise exception 'The archive holds up to 200 entries.';
      end if;
      insert into everlasting_private.memories(owner,kind,title,body,opens_at)
        values(uid,p_data->>'kind',btrim(p_data->>'title'),coalesce(p_data->>'body',''),
          case when p_data->>'kind'='time capsule' then nullif(p_data->>'opens_at','')::date end)
        on conflict(owner,kind,title) do nothing;
    end if;
    return jsonb_build_object(
      'scenes',(select jsonb_agg(jsonb_build_object('position',n-1,'title',v->>'title',
          'chapter',v->'chapter','kind',v->>'kind') order by n)
          from jsonb_array_elements(scenes) with ordinality a(v,n)),
      'timeline',(select v->'timeline' from jsonb_array_elements(scenes) a(v) where v ? 'timeline' limit 1),
      'home',(select everlasting_private.for_client(v,difficulty,fragments,true)
          from jsonb_array_elements(scenes) a(v) where v->>'kind'='museum' limit 1),
      'collectibles',(select coalesce(jsonb_agg(v->'fragment'),'[]'::jsonb)
          from jsonb_array_elements(scenes) with ordinality a(v,n) where n-1=any(r.solved_steps) and v ? 'fragment'),
      'archive',(select everlasting_private.for_client(v,difficulty,fragments,c.live_letter or mode_name='preview')
          from jsonb_array_elements(scenes) a(v) where v->>'kind'='archive' limit 1),
      'entries',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'title',title,
        'opens_at',opens_at,'body',case when opens_at is null or opens_at <= (now() at time zone 'America/New_York')::date
          then body end) order by created_at desc),'[]'::jsonb)
        from everlasting_private.memories where owner=uid),
      'evidence',fragments);
  elsif p_action = 'hint' then
    if c.sync and c.paused and mode_name='live' then return '{"paused":true}'; end if;
    if (p_data->>'revision')::bigint is distinct from r.revision then return '{"conflict":true}'; end if;
    if not everlasting_private.accept(uid,'hint-'||mode_name,10) then return '{"rate_limited":true}'; end if;
    if r.hint_level < (case when difficulty<3 then 2 else 1 end) then
      update everlasting_private.runs set hint_count=hint_count+1,hint_level=hint_level+1,
        hint_position=r.position where owner=uid and mode=mode_name returning * into r;
    end if;
  elsif p_action = 'act' then
    if c.sync and c.paused and mode_name='live' then return '{"paused":true}'; end if;
    request_id := (p_data->>'request')::uuid;
    if request_id is null then raise exception 'A request identifier is required.'; end if;
    if request_id is distinct from r.last_request then
      if (p_data->>'revision')::bigint is distinct from r.revision
        or (p_data->>'difficulty')::int is distinct from difficulty then return '{"conflict":true}'; end if;
      if not everlasting_private.accept(uid,'action-'||mode_name,20) then return '{"rate_limited":true}'; end if;
      submitted := p_data->'answer';
      answer := everlasting_private.expected(scene,difficulty,fragments);
      if (scene->>'mechanic') = 'cipher' and jsonb_typeof(submitted)='string' then
        submitted := to_jsonb(lower(regexp_replace(submitted#>>'{}','[^a-zA-Z0-9]','','g')));
      end if;
      good := case scene->>'kind'
        when 'field' then coalesce(submitted=answer,false)
        when 'puzzle' then coalesce(submitted=answer,false)
        when 'response' then coalesce(char_length(btrim(submitted#>>'{}')) between 1 and 1500,false)
        when 'end' then false
        else true
      end;
      if good then
        step := least(r.position+1,jsonb_array_length(scenes)-1);
        update everlasting_private.runs set position=step,frontier=greatest(frontier,step),
          checkpoint=greatest(checkpoint,step),revision=revision+1,
          solved_steps=case when scene->>'kind' in ('field','puzzle') and not r.position=any(solved_steps)
            then array_append(solved_steps,r.position) else solved_steps end, last_error=null,
          complete=complete or
          scenes->step->>'kind'='end',last_request=request_id,last_effect=null,hint_position=null,hint_level=0
          where owner=uid and mode=mode_name returning * into r;
      else
        reply := '{"correct":false}'::jsonb;
        update everlasting_private.runs set last_error='Reference mismatch' where owner=uid and mode=mode_name;
      end if;
    end if;
  end if;

  update everlasting_private.runs set seen_at=now(),
    elapsed_seconds=elapsed_seconds + case when c.sync and c.paused or r.complete then 0 else
      least(12,greatest(0,extract(epoch from now()-seen_at)::int)) end,
    quality=case when p_action in ('act','telemetry') and p_data->>'quality' in ('Low','Medium','High','Cinematic')
      then p_data->>'quality' else quality end
    where owner=uid and mode=mode_name;
  scene := scenes->r.position;
  return reply || jsonb_build_object('scene',everlasting_private.for_client(scene,difficulty,fragments,
      c.live_letter or mode_name='preview'),'position',r.position,'total',jsonb_array_length(scenes),
    'revision',r.revision,'difficulty',difficulty,'completed',r.complete,'checkpoint',r.checkpoint,
    'paused',c.sync and c.paused and mode_name='live','safe',c.safe,'sync',c.sync,
    'effect',case when c.sync then r.last_effect end,
    'hint',case when r.hint_position=r.position then
      coalesce(scene->'hints'->>(r.hint_level-1),scene->'hints'->>0)
      when difficulty=0 then scene->'hints'->>0 end,
    'fragments',(select coalesce(jsonb_agg(v->'fragment' order by n),'[]'::jsonb)
      from jsonb_array_elements(scenes) with ordinality a(v,n)
      where n-1=any(r.solved_steps) and v ? 'fragment'));
end
$$;
revoke all on function everlasting_private.call(text,jsonb) from public, anon;
grant execute on function everlasting_private.call(text,jsonb) to authenticated;
create function public.everlasting_call(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb
language sql volatile set search_path = '' as $$ select everlasting_private.call(p_action,p_data) $$;
revoke all on function public.everlasting_call(text,jsonb) from public, anon;
grant execute on function public.everlasting_call(text,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ohana-everlasting','ohana-everlasting',false,25000000,
  array['audio/mpeg','audio/mp4','audio/wav','audio/ogg','image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;

-- Signed assets are available only at their scene checkpoint. Keep the bucket private.
create function everlasting_private.media(p_path text,p_write boolean) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  role_name text;
  c everlasting_private.config;
  s jsonb;
  r everlasting_private.runs;
begin
  if auth.uid() is null or p_path !~ '^[A-Za-z0-9/_-]+[.](mp3|m4a|wav|ogg|jpg|jpeg|png|webp)$' then
    return false;
  end if;
  role_name := public.ohana_private_role();
  if role_name='admin' then return true; end if;
  if p_write or role_name is distinct from 'player' or not exists (
    select 1 from public.ohana_progress as progress where progress.uid=auth.uid() and vault_unlocked
      and solved_days @> array(select generate_series(1,20))
  ) then return false; end if;
  select * into c from everlasting_private.config where singleton;
  select * into r from everlasting_private.runs where owner=auth.uid() and mode='live';
  if not found or (not r.complete and (not c.armed or now()<c.premiere_at)) then return false; end if;
  select rel.scenes into s from everlasting_private.releases rel where id=r.release_id;
  return exists (
    select 1 from jsonb_array_elements(s) with ordinality a(v,n)
    where (n-1=r.position or r.complete)
      and (v->>'kind'<>'archive' or c.live_letter)
      and (v->>'audio'=p_path or v->>'art'=p_path or exists (select 1 from jsonb_array_elements(
        case when jsonb_typeof(v->'photos')='array' then v->'photos' else '[]'::jsonb end
      ) as photo where photo->>'path'=p_path))
  );
end
$$;
revoke all on function everlasting_private.media(text,boolean) from public, anon;
grant execute on function everlasting_private.media(text,boolean) to authenticated;
create policy everlasting_media_read on storage.objects for select to authenticated
  using (bucket_id='ohana-everlasting' and everlasting_private.media(name,false));
create policy everlasting_media_add on storage.objects for insert to authenticated
  with check (bucket_id='ohana-everlasting' and everlasting_private.media(name,true));
create policy everlasting_media_replace on storage.objects for update to authenticated
  using (bucket_id='ohana-everlasting' and everlasting_private.media(name,true))
  with check (bucket_id='ohana-everlasting' and everlasting_private.media(name,true));

commit;
