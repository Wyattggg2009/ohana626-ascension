-- Repair policy access without granting public execution on the internal role function.
create function everlasting_private.george_director_allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and coalesce(public.ohana_private_role() = 'admin', false)
$$;
revoke all on function everlasting_private.george_director_allowed() from public, anon, authenticated;
grant execute on function everlasting_private.george_director_allowed() to authenticated;
alter policy "george room read" on storage.objects using (
  bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}[.]mp3$' and
  ((select everlasting_private.george_director_allowed()) or
   (name like 'ending/%' and (select everlasting_private.room_audio_allowed('welcome.mp3'))) or
   (name like 'final/%' and (select everlasting_private.room_audio_allowed('final.mp3'))))
);
alter policy "george director upload" on storage.objects with check (
  bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}[.]mp3$' and
  (select everlasting_private.george_director_allowed())
);
alter policy "george director replace" on storage.objects using (
  bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}[.]mp3$' and
  (select everlasting_private.george_director_allowed())
) with check (
  bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}[.]mp3$' and
  (select everlasting_private.george_director_allowed())
);