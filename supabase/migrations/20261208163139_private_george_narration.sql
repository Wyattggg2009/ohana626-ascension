-- Private George library. A clip name contains only a hash of its text.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('ohana-george-voice','ohana-george-voice',false,8388608,array['audio/mpeg']) on conflict (id) do nothing;
create policy "george room read" on storage.objects for select to authenticated using (
 bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}\.mp3$' and
 ((select public.ohana_private_role())='admin' or
  (name like 'ending/%' and everlasting_private.room_audio_allowed('welcome.mp3')) or
  (name like 'final/%' and everlasting_private.room_audio_allowed('final.mp3')))
);
create policy "george director upload" on storage.objects for insert to authenticated with check (
 bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}\.mp3$' and (select public.ohana_private_role())='admin'
);
create policy "george director replace" on storage.objects for update to authenticated using (
 bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}\.mp3$' and (select public.ohana_private_role())='admin'
) with check (
 bucket_id='ohana-george-voice' and name ~ '^(ending|final)/[a-f0-9]{64}\.mp3$' and (select public.ohana_private_role())='admin'
);