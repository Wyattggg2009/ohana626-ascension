import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { sampleConfig, sampleGift } from './room-fixtures.mjs';

const require = createRequire(import.meta.url);
const { PGlite } = require(process.env.OHANA_PGLITE || '@electric-sql/pglite');
const player = '00000000-0000-4000-a000-000000000101';
const director = '00000000-0000-4000-a000-000000000102';
const outsider = '00000000-0000-4000-a000-000000000103';
const support = `
create role anon; create role authenticated;
create schema auth; create schema storage; create schema everlasting_private;
grant usage on schema auth, storage, everlasting_private to authenticated;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create function public.ohana_private_role() returns text language sql stable as $$
  select nullif(current_setting('test.ohana.role',true),'')
$$;
create table everlasting_private.test_limits (owner uuid, bucket text, requests int, primary key(owner,bucket));
create function everlasting_private.accept(p_owner uuid,p_bucket text,p_max integer) returns boolean
language sql as $$
  insert into everlasting_private.test_limits as t values(p_owner,p_bucket,1) on conflict(owner,bucket)
    do update set requests=t.requests+1 returning requests<=p_max
$$;
create table public.ohana_progress (uid uuid primary key, solved_days int[]);
create table public.ohana_anniversary_secret (viewer uuid primary key, unlock_at timestamptz not null, story jsonb not null);
create table public.ohana_console_finale (viewer uuid primary key, content jsonb);
create table public.ohana_console_discoveries (viewer uuid, ending_id text, discovered_at timestamptz default now(), primary key(viewer,ending_id));
create table storage.objects (bucket_id text, name text);
alter table public.ohana_anniversary_secret enable row level security;
alter table public.ohana_console_finale enable row level security;
alter table storage.objects enable row level security;
grant select on public.ohana_anniversary_secret, public.ohana_console_finale, storage.objects to authenticated;
create policy anniversary_read on public.ohana_anniversary_secret for select to authenticated using (auth.uid()=viewer and now()>=unlock_at);
create policy old_finale on public.ohana_console_finale for select to authenticated using (auth.uid()=viewer and exists
 (select 1 from public.ohana_anniversary_secret s where s.viewer=auth.uid()) and
 (select count(*) from public.ohana_console_discoveries d where d.viewer=auth.uid())=625);
grant select on public.ohana_console_discoveries to authenticated;
alter table public.ohana_console_discoveries enable row level security;
create policy existing_archive_read on public.ohana_console_discoveries for select to authenticated using(auth.uid()=viewer);
create policy old_audio on storage.objects for select to authenticated using (name='final.mp3' and exists
 (select 1 from public.ohana_console_finale f where f.viewer=auth.uid()));
`;

test('room migration preserves release, server path, original data, save revisions and role boundaries', async () => {
  const db = new PGlite();
  try {
    await db.exec(support);
    const config = sampleConfig(true);
    config.endings.push({ id: 'old-final-626', title: 'Private record', text: 'Private test metadata', final: true, condition: { type: 'key' } });
    const story = { console: config, scenes: sampleGift.scenes, start: 'letter' };
    await db.query("insert into public.ohana_anniversary_secret values ($1,now()+interval '2 hours',$3),($2,now()-interval '1 hour',$3)", [player,director,story]);
    await db.query('insert into public.ohana_console_finale values($1,$3),($2,$3)', [player,director,sampleGift.content]);
    await db.query("insert into storage.objects values ('ohana-director-audio','final.mp3'),('ohana-director-audio','welcome.mp3')");
    await db.query("insert into public.ohana_console_discoveries(viewer,ending_id) values ($1,'test-red')", [player]);
    await db.exec(await readFile(new URL('../supabase/migrations/20261214000200_control_room.sql',import.meta.url),'utf8'));

    await db.exec(await readFile(new URL('../supabase/migrations/20261214000300_room_chapters.sql',import.meta.url),'utf8'));
    await db.query('insert into public.ohana_progress values ($1,array(select generate_series(1,20)))',[player]);

    async function as(user, authority) {
      await db.exec('reset role; set role authenticated');
      await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('test.ohana.role',$2,false)",[user, authority]);
    }
    async function rpc(mode,action,data={}) {
      const reply = await db.query('select public.ohana_room($1,$2,$3) info',[mode,action,data]);
      return reply.rows[0].info;
    }
    async function ownerMarks(user,mode,stage) {
      await db.exec('reset role');
      const result = await db.query('select everlasting_private.room_marks(seed,$3) m from everlasting_private.room_runs where owner=$1 and mode=$2',[user,mode,stage]);
      return result.rows[0].m;
    }
    async function storage(name) {
      return (await db.query('select count(*)::int c from storage.objects where name=$1',[name])).rows[0].c;
    }
    await db.exec('set role anon');
    await assert.rejects(rpc('live','load'),/permission denied/);
    await as(player,'player');
    assert.deepEqual(await rpc('live','entry'), { enabled: false });
    assert.equal((await rpc('live','load')).sealed,true);
    assert.equal((await rpc('preview','load')).sealed,true);
    assert.equal((await rpc('preview','director-release',{value:'open'})).sealed,true);
    assert.equal(await storage('final.mp3'),0);
    await as(director,'admin');
    const preview = await rpc('preview','load');
    assert.equal(preview.config.endings.length,625);
    assert.equal(preview.config.endings.some(x=>x.final),false);
    assert.equal(preview.gift,undefined);
    assert.equal((await rpc('preview','director')).release.enabled,false);
    assert.deepEqual((await rpc('preview','director-final-preview')).gift.content,sampleGift.content);
    assert.equal((await rpc('preview','state')).path.stage,0);
    assert.equal((await rpc('preview','director-release',{value:'open'})).ok,true);
    await as(player,'player');
    const sealed = await rpc('live','load');
    assert.equal(sealed.sealed,true);
    assert.equal(sealed.gift,undefined);
    assert.equal(await storage('welcome.mp3'),0);
    await as(outsider,'player');
    assert.equal((await rpc('live','load')).sealed,true);
    await db.exec('reset role');
    await db.query("update public.ohana_anniversary_secret set unlock_at=now()-interval '1 minute' where viewer=$1",[player]);
    for (const extra of [[], [19]]) {
      await db.query('update public.ohana_progress set solved_days=array(select generate_series(1,19)) || $1::int[] where uid=$2',[extra,player]);
      await as(player,'player');
      for (const action of ['load','state','save','relay','transmit','replay']) {
        assert.deepEqual(await rpc('live',action),{sealed:true,requiresRiddles:true});
      }
      assert.equal(await storage('welcome.mp3'),0);
      await assert.rejects(db.query("select everlasting_private.room_call_after_chapters('live','load','{}')"), /permission denied/);
      await db.exec('reset role');
      assert.equal((await db.query("select count(*)::int c from everlasting_private.room_runs where mode='live'")).rows[0].c,0);
    }
    await db.query('update public.ohana_progress set solved_days=array(select generate_series(1,20)) where uid=$1',[player]);
    await as(player,'player');
    const first = await rpc('live','load');
    assert.equal(first.path.stage,0);
    assert.equal(first.config.endings.length,625);
    assert.equal(first.legacy[0].id,'test-red');
    assert.equal(first.gift,undefined);
    assert.equal(first.path.clues.note,undefined);
    assert.equal(await storage('welcome.mp3'),1);
    assert.equal(await storage('final.mp3'),0);
    assert.equal((await db.query('select count(*)::int as count from public.ohana_anniversary_secret')).rows[0].count,0);
    assert.equal((await rpc('live','transmit')).gift,undefined);
    assert.equal((await rpc('live','replay')).gift,undefined);
    assert.equal((await rpc('live','director-final-preview')).sealed,true);
    assert.equal((await rpc('live','relay',{stage:0,input:'wrong'})).wrong,true);

    const payload = { schema:1, room:{ tool:true,open:true }, history:{red:2}, found:{'test-idle':'2026-12-16T00:00:00Z','old-final-626':'2026-12-16T00:00:00Z'}, updatedAt:'2026-12-16T00:00:00Z' };
    const save = await rpc('live','save',{expected:0,save:payload});
    assert.deepEqual(Object.keys(save.save.found).sort(),['test-idle','test-red']);
    assert.equal(save.save.revision,1);
    const conflict = await rpc('live','save',{expected:0,save:payload});
    assert.equal(conflict.conflict,true);
    assert.equal(conflict.save.revision,1);
    for (let stage=0;stage<3;stage++) {
      const { expected } = await ownerMarks(player,'live',stage);
      await as(player,'player');
      const output = await rpc('live','relay',{ stage,input:expected });
      assert.equal(output.path.stage,stage+1);
      assert.equal(output.gift,undefined);
      assert.equal((await rpc('live','relay',{ stage,input:expected })).path.stage,stage+1);
      assert.equal(await storage('final.mp3'),0);
    }
    const final = await rpc('live','transmit');
    assert.equal(final.path.complete,true);
    assert.deepEqual(final.gift.content,sampleGift.content);
    assert.deepEqual(final.gift.scenes,sampleGift.scenes);
    assert.equal(await storage('final.mp3'),1);
    assert.equal((await rpc('live','replay')).path.complete,true);
    await as(director,'admin');
    assert.equal((await rpc('preview','state')).path.stage,0);
    assert.equal((await rpc('preview','replay')).gift,undefined);
    const stats = await rpc('preview','director');
    assert.equal(stats.sessions.find(s=>s.mode==='live').complete,true);
    assert.equal(stats.sessions.find(s=>s.mode==='preview').discoveries,0);
    assert.equal((await rpc('preview','director-release',{value:'hold'})).ok,true);
    await as(player,'player');
    assert.equal((await rpc('live','load')).disabled,true);
    assert.equal((await db.query('select count(*)::int as count from public.ohana_anniversary_secret')).rows[0].count,1);
  } finally { await db.close(); }
});
