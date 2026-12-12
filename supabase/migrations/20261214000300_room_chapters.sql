begin;

-- Catch-up opens chapters for play. Only the saved set clears the room.
create function everlasting_private.room_chapters_complete() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.ohana_progress p
    where p.uid = auth.uid()
      and p.solved_days @> array(select generate_series(1,20))
  )
$$;
revoke all on function everlasting_private.room_chapters_complete() from public, anon, authenticated;
grant execute on function everlasting_private.room_chapters_complete() to authenticated;

-- Keep the original release, role and per-player clock checks behind this gate.
alter function everlasting_private.room_call(text,text,jsonb) rename to room_call_after_chapters;
revoke all on function everlasting_private.room_call_after_chapters(text,text,jsonb) from public, anon, authenticated;

create function everlasting_private.room_call(p_mode text,p_action text,p_data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_mode = 'live' and p_action is distinct from 'entry'
     and public.ohana_private_role() = 'player'
     and not everlasting_private.room_chapters_complete() then
    return '{"sealed":true,"requiresRiddles":true}';
  end if;
  return everlasting_private.room_call_after_chapters(p_mode,p_action,p_data);
end
$$;
revoke all on function everlasting_private.room_call(text,text,jsonb) from public, anon, authenticated;
grant execute on function everlasting_private.room_call(text,text,jsonb) to authenticated;

alter policy room_private_audio on storage.objects
  using (bucket_id='ohana-director-audio' and (select everlasting_private.room_chapters_complete())
         and everlasting_private.room_audio_allowed(name));

commit;
