begin;

-- The rehearsal deployment already owns the release schema and legacy role contract.
-- This migration only extends the finale. It does not seed, arm or publish content.
alter table everlasting_private.runs
  add column share_progress boolean not null default false,
  add column standalone boolean not null default false,
  add column director_message text,
  add column music_override text,
  add column eggs text[] not null default '{}';

alter table everlasting_private.memories
  add column author uuid,
  add column shared boolean not null default false,
  add column asset_path text check (asset_path ~ '^collection/[A-Za-z0-9/_-]+[.](jpg|jpeg|png|webp)$');
create unique index everlasting_memories_author_title
  on everlasting_private.memories (owner,(coalesce(author,owner)),kind,title);
alter table everlasting_private.memories drop constraint memories_owner_kind_title_key;

-- Shared entries remain visible only to the associated player and the existing Director.
create function everlasting_private.entries(p_owner uuid,p_viewer uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'kind',kind,'title',title,'opens_at',opens_at,'shared',shared,
    'body',case when opens_at is null or opens_at <= (now() at time zone 'America/New_York')::date
      then body end,
    'asset_path',case when opens_at is null or opens_at <= (now() at time zone 'America/New_York')::date
      then asset_path end
  ) order by created_at desc,id desc),'[]'::jsonb)
  from everlasting_private.memories
  where owner=p_owner and (shared or coalesce(author,owner)=p_viewer)
$$;
revoke all on function everlasting_private.entries(uuid,uuid) from public, anon, authenticated;

create function everlasting_private.save_entry(p_owner uuid,p_author uuid,p_data jsonb,p_shared boolean)
returns void language plpgsql volatile set search_path = '' as $$
declare
  title_input text := btrim(p_data->>'title');
  kind_input text := p_data->>'kind';
  body_input text := btrim(p_data->>'body');
  asset_input text := nullif(btrim(p_data->>'asset_path'),'');
  due date;
begin
  if not everlasting_private.accept(p_author,'museum',10) then raise exception 'Wait before adding another entry.'; end if;
  if kind_input is null or kind_input not in ('memory','time capsule','guestbook','favorite')
    or coalesce(char_length(title_input),0) not between 1 and 120
    or coalesce(char_length(body_input),0) not between 1 and 3000 then raise exception 'Check the entry fields.'; end if;
  if asset_input is not null and (p_owner=p_author or not p_shared
    or asset_input !~ '^collection/[A-Za-z0-9/_-]+[.](jpg|jpeg|png|webp)$' or char_length(asset_input)>240
    or not exists (select 1 from storage.objects where bucket_id='ohana-everlasting' and name=asset_input)) then
    raise exception 'Upload a private collection photo before saving this entry.';
  end if;
  if kind_input='time capsule' then
    if coalesce(p_data->>'opens_at','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Choose an opening date.'; end if;
    due := (p_data->>'opens_at')::date;
  end if;
  -- Lock the run so repeat saves and the per-author limit stay consistent.
  perform 1 from everlasting_private.runs where owner=p_owner and mode='live' for update;
  if exists (
    select 1 from everlasting_private.memories where owner=p_owner and kind=kind_input and title=title_input
      and coalesce(author,owner)=p_author and body=body_input and shared=p_shared
      and opens_at is not distinct from due and asset_path is not distinct from asset_input
  ) then return; end if;
  if exists (
    select 1 from everlasting_private.memories where owner=p_owner and coalesce(author,owner)=p_author
      and kind=kind_input and title=title_input
  ) then raise exception 'You already used this title for an entry of this type.'; end if;
  if (select count(*) from everlasting_private.memories where owner=p_owner and coalesce(author,owner)=p_author) >= 200 then
    raise exception 'Each person can save up to 200 entries.';
  end if;
  insert into everlasting_private.memories(owner,author,kind,title,body,opens_at,shared,asset_path)
    values(p_owner,p_author,kind_input,title_input,body_input,due,p_shared,asset_input);
end
$$;
revoke all on function everlasting_private.save_entry(uuid,uuid,jsonb,boolean) from public, anon, authenticated;

create or replace function everlasting_private.for_client(scene jsonb, level int, fragments jsonb, show_letter boolean)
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
    'unlock',scene->'unlock','pace',scene->'pace','art',scene->'art','next_label',scene->'next_label',
    'visual',scene->'visual','choice',scene->'choice','egg',scene->'egg','objects',scene->'objects','achievement',scene->'achievement',
    'counter_since',scene->'counter_since','cue',scene->'cue','world',scene->'world');
  return jsonb_strip_nulls(safe_scene);
end
$$;

create or replace function everlasting_private.validate(p_scenes jsonb) returns void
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
      or coalesce(node->>'cue','none') not in ('none','quiet','01','02','03','04','comic','piano','portal','dawn','room')
      or kind is null or kind not in ('story','field','puzzle','response','archive','credits','museum','end')
      or (kind = 'end') <> (step = jsonb_array_length(p_scenes)-1)
      or coalesce(node->>'chapter','') !~ '^([1-9]|10)$' then
      raise exception 'Invalid scene at position %.', step + 1;
    end if;
    if exists(select 1 from jsonb_each(node) kv where key in
        ('beats','nodes','objects','windows','hints','options','options_by_level','photos','timeline','credits','evidence_days','evidence_order','solutions')
        and jsonb_typeof(value) <> 'array') then
      raise exception 'Scene % has an invalid list field.', step + 1;
    end if;
    if kind in ('field','puzzle') and not (node ?| array['solution','solutions','evidence_order']) then
      raise exception 'Missing validation for scene %.', step + 1;
    end if;
    if node ? 'egg' and (jsonb_typeof(node->'egg') <> 'object'
      or coalesce(node->'egg'->>'id','') !~ '^[a-z0-9_-]{1,30}$') then
      raise exception 'Scene % has an invalid collectible.', step + 1;
    end if;
    if node ? 'counter_since' and coalesce(node->>'counter_since','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      raise exception 'Scene % needs an ISO calendar date.', step + 1;
    end if;
    if node ? 'objects' and (jsonb_array_length(node->'objects') > 8 or exists (
      select 1 from jsonb_array_elements(node->'objects') entry
      where jsonb_typeof(entry) <> 'object' or coalesce(char_length(entry->>'label'),0) not between 1 and 100
      or coalesce(char_length(entry->>'body'),0) not between 1 and 5000)) then
      raise exception 'Scene % has invalid interactive objects.', step + 1;
    end if;
    if node ? 'world' and (jsonb_typeof(node->'world') is distinct from 'object'
      or coalesce(node->'world'->>'mode','') not in ('gate','crossing','horizon','afterglow','courtyard')
      or octet_length((node->'world')::text) > 22000) then
      raise exception 'Scene % has an invalid 3D world.', step + 1;
    end if;
    step := step + 1;
  end loop;
end
$$;

create or replace function everlasting_private.call(p_action text,p_data jsonb) returns jsonb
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
  controlled boolean := false;
  message text;
  archive_owner uuid;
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
        from everlasting_private.runs where mode = 'live' and share_progress order by seen_at desc limit 20
      ) x;
      select coalesce(jsonb_agg(jsonb_build_object('position',n-1,'title',v->>'title','chapter',v->>'chapter',
        'objective',v->>'objective','kind',v->>'kind') order by n), '[]'::jsonb) into reply
        from everlasting_private.releases rel, jsonb_array_elements(rel.scenes) with ordinality as a(v,n)
        where rel.id = c.release_id;
      return jsonb_build_object('settings',to_jsonb(c),'sessions',data,'scenes',reply,
        'server_time',now(),
        'modern',true,'archive_ready',exists(select 1 from everlasting_private.runs where mode='live' and complete),
        'history',(select coalesce(jsonb_agg(revision order by revision desc),'[]'::jsonb)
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
          array['release_id','revision','draft','singleton','updated_at','armed','paused']);
      end if;
      if next_config is null or jsonb_typeof(next_config) <> 'object' then raise exception 'Invalid settings.'; end if;
      if p_action='configure' and next_config->>'premiere_at' is distinct from to_jsonb(c)->>'premiere_at' then
        if (next_config->>'premiere_at')::timestamptz is distinct from c.premiere_at then
          if c.armed then raise exception 'Close live access before rescheduling.'; end if;
          if ((next_config->>'premiere_at')::timestamptz at time zone 'America/New_York')::date <> date '2026-12-14' then
            raise exception 'The premiere must be December 14 in New York.';
          end if;
        end if;
      end if;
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
      if effect='start' then
        if c.release_id is null then raise exception 'Prepare a private release first.'; end if;
        if p_data->>'approval' is distinct from 'ARM PREMIERE' then raise exception 'Explicit premiere approval is required.'; end if;
        if (c.premiere_at at time zone 'America/New_York')::date <> date '2026-12-14' then
          raise exception 'The premiere must be December 14 in New York.';
        end if;
      end if;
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
    if r.complete or not r.share_progress or r.standalone then
      raise exception 'A participating live session is required.' using errcode='42501';
    end if;
    select releases.scenes into scenes from everlasting_private.releases where id=r.release_id;
    step := r.position;
    if effect in ('message','music','narration','player_hint') then
      message := btrim(p_data->>'message');
      if effect in ('message','player_hint') and coalesce(char_length(message),0) not between 1 and 400 then
        raise exception 'Enter a message between 1 and 400 characters.';
      end if;
      if effect='music' and coalesce(message,'') not in ('default','quiet','01','02','03','04','comic','piano','portal','dawn','room') then
        raise exception 'Choose an approved music cue.';
      end if;
      update everlasting_private.runs set revision=revision+1,last_request=null,last_effect=effect,
        director_message=case when effect in ('message','player_hint') then message else director_message end,
        music_override=case when effect='music' then nullif(message,'default') else music_override end
      where owner=target and mode='live';
      return '{"ok":true}';
    end if;
    if effect = 'jump' then step := (p_data->>'position')::int;
    elsif effect = 'advance' then
      select min(n)-1 into step from jsonb_array_elements(scenes) with ordinality a(v,n)
        where n-1>r.position and v->>'kind'<>'end' and v->>'chapter'<>scenes->r.position->>'chapter';
    elsif effect = 'restart_scene' then step := r.position;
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
      director_message=case when step<>r.position then null else director_message end,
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

  if role_name='admin' and p_action in ('shared_archive','shared_entry') then
    select owner into archive_owner from everlasting_private.runs where mode='live' and complete
      order by started_at limit 1;
    if archive_owner is null then raise exception 'The player archive has not opened.'; end if;
    if p_action='shared_entry' then
      perform everlasting_private.save_entry(archive_owner,uid,p_data,true);
    end if;
    return jsonb_build_object('entries',everlasting_private.entries(archive_owner,uid));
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
    if p_action is null or p_action not in ('read','replay','replay_check','museum','remember','shared_entry','collect','keepsake','capsule') or not exists (
      select 1 from everlasting_private.runs where owner=uid and mode='live' and complete
    ) then return '{"sealed":true}'; end if;
  end if;
  if c.release_id is null and not exists (select 1 from everlasting_private.runs where owner=uid and mode=mode_name) then
    return '{"unconfigured":true}';
  end if;
  if p_action is null or p_action not in ('read','act','hint','telemetry','preview_jump','replay','replay_check','museum','remember','participation','collect','shared_entry','keepsake','capsule') then
    raise exception 'Unknown operation.';
  end if;

  if not everlasting_private.accept(uid,'run-'||mode_name,120) then return '{"rate_limited":true}'; end if;
  insert into everlasting_private.runs(owner,mode,release_id)
    select uid,mode_name,c.release_id where c.release_id is not null
    on conflict(owner,mode) do nothing;
  select * into strict r from everlasting_private.runs where owner=uid and mode=mode_name for update;
  select releases.scenes into strict scenes from everlasting_private.releases where id=r.release_id;
  scene := scenes->r.position;
  if p_action='participation' then
    if mode_name <> 'live' then raise exception 'Participation applies to live play only.'; end if;
    update everlasting_private.runs set
      share_progress=coalesce((p_data->>'share')::boolean,share_progress),
      standalone=coalesce((p_data->>'standalone')::boolean,standalone),
      last_effect=null,revision=revision+1
      where owner=uid and mode='live' returning * into r;
  end if;
  controlled := c.sync and mode_name='live' and not r.standalone;
  if p_action='collect' then
    if p_data ? 'position' then
      step := (p_data->>'position')::int;
      if not r.complete or step is null or step not between 0 and jsonb_array_length(scenes)-1 then
        raise exception 'Signal fragment unavailable.';
      end if;
      scene := scenes->step;
    end if;
    if scene->'egg'->>'id' is null or p_data->>'egg' is distinct from scene->'egg'->>'id' then
      raise exception 'Signal fragment unavailable.';
    end if;
    if not (p_data->>'egg')=any(r.eggs) then
      update everlasting_private.runs set eggs=array_append(eggs,p_data->>'egg')
        where owner=uid and mode=mode_name returning * into r;
    end if;
  end if;
  if p_action in ('keepsake','capsule') then
    if p_data ? 'position' and r.complete then
      scene := scenes->((p_data->>'position')::int);
    end if;
    if scene->>'choice' is distinct from 'true' then
      raise exception 'The keepsake room is unavailable.' using errcode='42501';
    end if;
    if p_action='capsule' then
      if mode_name<>'live' then return '{"preview":true}'; end if;
      if coalesce(p_data->>'kind','') <> 'time capsule' then raise exception 'Choose a time capsule.'; end if;
      perform everlasting_private.save_entry(uid,uid,p_data,coalesce((p_data->>'shared')::boolean,false));
      return '{"ok":true}';
    end if;
    select everlasting_private.for_client(v,c.difficulty,'{}',c.live_letter or mode_name='preview') into data
    from jsonb_array_elements(scenes) with ordinality a(v,n)
    where v->>'kind'='archive' and n-1<=r.position order by n limit 1;
    return jsonb_build_object('keepsake',data);
  end if;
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
      'scene',everlasting_private.for_client(current_scene,difficulty,fragments,c.live_letter or mode_name='preview'),
      'eggs',r.eggs,'server_time',now());
  elsif p_action in ('museum','remember','shared_entry') then
    if not r.complete then raise exception 'The archive is sealed.' using errcode = '42501'; end if;
    if p_action in ('remember','shared_entry') then
      if mode_name <> 'live' then raise exception 'Rehearsal is read only.'; end if;
      perform everlasting_private.save_entry(uid,uid,p_data,p_action='shared_entry');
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
      'entries',everlasting_private.entries(uid,uid),
      'scrapbook',(select coalesce(jsonb_agg(photo),'[]'::jsonb)
        from jsonb_array_elements(scenes) a(v) cross join lateral
          jsonb_array_elements(coalesce(v->'photos','[]'::jsonb)) as photo
        where v->>'kind'<>'archive' or c.live_letter or mode_name='preview'),
      'eggs',r.eggs,
      'egg_total',(select count(distinct v->'egg'->>'id') from jsonb_array_elements(scenes) a(v)),
      'achievements',(select coalesce(jsonb_agg(v->>'achievement' order by n),'[]'::jsonb)
        from jsonb_array_elements(scenes) with ordinality a(v,n) where v ? 'achievement'),
      'counter_since',(select v->>'counter_since' from jsonb_array_elements(scenes) a(v) where v ? 'counter_since' limit 1),
      'server_time',now(),
      'evidence',fragments);
  elsif p_action = 'hint' then
    if controlled and c.paused then return '{"paused":true}'; end if;
    if (p_data->>'revision')::bigint is distinct from r.revision then return '{"conflict":true}'; end if;
    if not everlasting_private.accept(uid,'hint-'||mode_name,10) then return '{"rate_limited":true}'; end if;
    if r.hint_level < (case when difficulty<3 then 2 else 1 end) then
      update everlasting_private.runs set hint_count=hint_count+1,hint_level=hint_level+1,
        hint_position=r.position where owner=uid and mode=mode_name returning * into r;
    end if;
  elsif p_action = 'act' then
    if controlled and c.paused then return '{"paused":true}'; end if;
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
          scenes->step->>'kind'='end',director_message=null,last_request=request_id,last_effect=null,hint_position=null,hint_level=0
          where owner=uid and mode=mode_name returning * into r;
      else
        reply := '{"correct":false}'::jsonb;
        update everlasting_private.runs set last_error='Reference mismatch' where owner=uid and mode=mode_name;
      end if;
    end if;
  end if;

  update everlasting_private.runs set seen_at=now(),
    elapsed_seconds=elapsed_seconds + case when (controlled and c.paused) or r.complete then 0 else
      least(12,greatest(0,extract(epoch from now()-seen_at)::int)) end,
    quality=case when p_action in ('act','telemetry') and p_data->>'quality' in ('Low','Medium','High','Cinematic')
      then p_data->>'quality' else quality end
    where owner=uid and mode=mode_name;
  scene := scenes->r.position;
  return reply || jsonb_build_object('scene',everlasting_private.for_client(scene,difficulty,fragments,
      c.live_letter or mode_name='preview'),'position',r.position,'total',jsonb_array_length(scenes),
    'revision',r.revision,'difficulty',difficulty,'completed',r.complete,'checkpoint',r.checkpoint,
    'paused',controlled and c.paused,'safe',c.safe,'sync',controlled,
    'share',r.share_progress,'standalone',r.standalone,'modern',true,'server_time',now(),
    'effect',case when controlled and r.share_progress then r.last_effect end,
    'message',case when controlled and r.share_progress then r.director_message end,
    'music',case when controlled and r.share_progress then r.music_override end,
    'eggs',r.eggs,
    'achievements',(select coalesce(jsonb_agg(v->>'achievement' order by n),'[]'::jsonb)
      from jsonb_array_elements(scenes) with ordinality a(v,n) where n-1<=r.checkpoint and v ? 'achievement'),
    'hint',case when r.hint_position=r.position then
      coalesce(scene->'hints'->>(r.hint_level-1),scene->'hints'->>0)
      when difficulty=0 then scene->'hints'->>0 end,
    'fragments',(select coalesce(jsonb_agg(v->'fragment' order by n),'[]'::jsonb)
      from jsonb_array_elements(scenes) with ordinality a(v,n)
      where n-1=any(r.solved_steps) and v ? 'fragment'));
end
$$;

create or replace function everlasting_private.media(p_path text,p_write boolean) returns boolean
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
  if r.complete and p_path like 'collection/%' and exists (
    select 1 from everlasting_private.memories where owner=r.owner and shared and asset_path=p_path
      and (opens_at is null or opens_at <= (now() at time zone 'America/New_York')::date)
  ) then return true; end if;
  select rel.scenes into s from everlasting_private.releases rel where id=r.release_id;
  return exists (
    select 1 from jsonb_array_elements(s) with ordinality a(v,n)
    where (n-1=r.position or r.complete or
      (v->>'kind'='archive' and n-1<r.position and s->r.position->>'choice'='true' and c.live_letter))
      and (v->>'kind'<>'archive' or c.live_letter)
      and (v->>'audio'=p_path or v->>'art'=p_path or exists (select 1 from jsonb_array_elements(
        case when jsonb_typeof(v->'photos')='array' then v->'photos' else '[]'::jsonb end
      ) as photo where photo->>'path'=p_path))
  );
end
$$;

commit;
