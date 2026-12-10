import { finaleLetter } from '../everlasting/room/view.js';
import { nextFieldNote, fieldNoteSpeech } from '../everlasting/room/field-notes.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { buildRegistry, CONTACTS, emptySave, freshPuzzle, mergeSaves, OPTIONAL_ENDINGS, step, validateRegistry } from '../everlasting/room/engine.js';
import { lineFor, opening, roomNarratorLines } from '../everlasting/room/dialogue.js';
import { roomVoiceFiles } from '../everlasting/room/voice-ready.js';
import { offlineRoomConfig, RoomSave } from '../everlasting/room/connection.js';
import { sampleConfig } from './room-fixtures.mjs';
import { endingReport } from '../everlasting/room/ending-report.js';

const sample = sampleConfig(true);
const realConfig = process.env.OHANA_QA_CATALOG ? JSON.parse(await readFile(process.env.OHANA_QA_CATALOG, 'utf8')) : null;

test('each optional ending has its own George report and retains its discovery trigger', () => {
  const config = realConfig || sample;
  const profile = config.decoration?.relationshipStories;
  const endings = buildRegistry(config);
  const snapshot = JSON.stringify(endings);
  const reports = endings.map(ending => endingReport(ending, profile));
  assert.equal(reports.length, OPTIONAL_ENDINGS);
  assert.equal(new Set(reports.map(report => report.narration)).size, OPTIONAL_ENDINGS);
  assert(reports.every(report => report.inputs.length && report.reconstruction && report.response));
  if (profile) assert(reports.every(report => report.relationship?.scene && report.relationship.memory));
  assert.equal(JSON.stringify(endings), snapshot);
  const example = endingReport({ number: 8, title: 'Contact test', condition: { type:'sequence', value:['gold','blue','gold'] } });
  assert.deepEqual(example.inputs.map(input => input.value), ['gold', 'blue', 'gold']);
  assert.match(example.response, /first and last socket match/);
});

test('the private relationship scene uses the record ID and keeps the exact trigger available', () => {
  const profile = {
    version: 1, memories: { sample: ['The little chair', 'You sat beside me.'] },
    direct: { 'test-red': ['sample', 'A chair turns towards the other.', 'I have pulled the chair closer.'] }
  };
  const config = { ...sample, decoration: { ...sample.decoration, relationshipStories: profile } };
  const record = buildRegistry(config)[0];
  const patched = endingReport(record, config.decoration.relationshipStories);
  assert.equal(patched.relationship.scene, 'A chair turns towards the other.');
  assert.equal(patched.relationship.memory, 'You sat beside me.');
  assert.equal(patched.narration, 'Record 1. I have pulled the chair closer.');
  assert.deepEqual(patched.inputs, endingReport(record).inputs);
  assert.match(patched.reconstruction, /red actuator once/);
  const cache = offlineRoomConfig(config);
  assert.equal(cache.decoration.relationshipStories, undefined);
  assert.deepEqual(cache.decoration.notes, config.decoration.notes);
  assert.equal(config.decoration.relationshipStories, profile);
  assert.equal(cache.endings, config.endings);
});

function discover(target, config, registry) {
  let state = freshPuzzle(), result;
  const take = (type, value) => {
    result = step(state, { type, value }, config, registry, {});
    state = result.room;
  };
  const { condition: c } = target;
  take('drawer');
  take('screw');
  if (c.type === 'idle') take('idle', c.value);
  if (c.type === 'count') for (let i = 0; i < c.value; i++) take(c.id);
  if (c.type === 'code') {
    for (const digit of c.value) take('digit', digit);
    take('submit');
  }
  if (c.type === 'dial') { take('set-dial', c.value); take('tune'); }
  if (c.type === 'sequence') for (const wire of c.value) take('wire', wire);
  if (c.type === 'panel') {
    c.value.forEach((option, index) => take('select', { panel: c.panel, option, index }));
    take('commit:' + c.panel);
  }
  return result.ending;
}

for (const [label, config] of [['synthetic',sample], ['privately audited',realConfig]]) {
  test('every ' + label + ' optional condition is reachable via public gameplay actions', { skip: !config }, () => {
    const registry = buildRegistry(config);
    assert.equal(registry.length, OPTIONAL_ENDINGS);
    assert.deepEqual(validateRegistry(config), []);
    for (const e of registry) assert.equal(discover(e, config, registry)?.id, e.id, 'record ' + e.number);
  });
}

test('known endings do not intercept further input and require explicit replay', () => {
  const config = sampleConfig();
  const registry = buildRegistry(config);
  let state = freshPuzzle();
  const found = { 'test-red': '2026-12-15T00:02:00Z' };
  for (let i = 1; i <= 7; i++) {
    const next = step(state, { type: 'red' }, config, registry, found);
    assert.equal(next.ending?.id, i === 7 ? 'test-red-seven' : undefined);
    state = next.room;
  }
});

test('local mechanics need tools and power, including contact input', () => {
  const config = sampleConfig();
  const registry = buildRegistry(config);
  const start = freshPuzzle();
  assert.equal(step(start, { type: 'screw' }, config, registry).reaction, 'locked');
  assert.equal(step(start, { type: 'wire', value: CONTACTS[0] }, config, registry).reaction, 'locked');
  assert.equal(step({ ...start, open: true, power: false }, { type: 'submit' }, config, registry).reaction, 'unpowered');
});

test('conflict merge retains discoveries, earliest dates, latest room and narrator history', () => {
  const registry = buildRegistry(sample);
  const cloud = { ...emptySave(), revision: 4, updatedAt: '2026-12-15T01:00:00Z', room: { ...freshPuzzle(), tool: true },
    found: { 'test-red': '2026-12-15T00:50:00Z' }, history: { red: 4 } };
  const local = { ...emptySave(), updatedAt: '2026-12-15T01:05:00Z', room: { ...freshPuzzle(), tool: true, open: true },
    found: { 'test-red': '2026-12-15T00:55:00Z', 'test-idle': '2026-12-15T00:59:00Z' }, history: { red: 2, clock: 1 } };
  const merged = mergeSaves(local, cloud, registry);
  assert.equal(merged.revision, 4);
  assert.equal(merged.room.open, true);
  assert.deepEqual(merged.found, { 'test-red': cloud.found['test-red'], 'test-idle': local.found['test-idle'] });
  assert.deepEqual(merged.history, { red: 4, clock: 1 });
});

test('save retries reconcile a conflicting revision and keep changes made during a request', async () => {
  const registry = buildRegistry(sample);
  const calls = [];
  const saver = new RoomSave({
    key: 'test', catalog: registry, initial: { save: emptySave() }, report() {},
    call: async (_action, payload) => {
      calls.push(payload.expected);
      if (calls.length === 1) return { conflict: true, save: { ...emptySave(), revision: 2,
        found: { 'test-idle': '2026-12-15T00:00:01Z' } } };
      if (calls.length === 2) saver.update({ room: { ...freshPuzzle(), tool: true, open: true } });
      return { save: { ...payload.save, revision: payload.expected + 1 } };
    },
  });
  saver.update({ found: { 'test-red': '2026-12-15T00:00:02Z' } });
  assert.equal(await saver.flush(), true);
  assert.deepEqual(calls, [0,2,3]);
  assert.deepEqual(Object.keys(saver.value.found).sort(), ['test-idle','test-red']);
  assert.equal(saver.value.room.open, true);
  saver.close();
});

test('narration evolves using interaction memory and respects the completed finale state', () => {
  assert.equal(opening.length, 10);
  assert.notEqual(lineFor('red', 0, 0, false), lineFor('red', 1, 0, false));
  assert.notEqual(lineFor('resume', 0, 200, false), lineFor('resume', 0, 200, true));
});


test('every authored room line has a prerecorded George clip', async () => {
  assert.deepEqual(Object.keys(roomVoiceFiles).sort(), [...new Set(roomNarratorLines)].sort());
  for (const filename of Object.values(roomVoiceFiles)) {
    assert.match(filename, /^room-[a-f0-9]{20}\.mp3$/);
    const bytes = await readFile(new URL('../everlasting/world-assets/narration/' + filename, import.meta.url));
    assert.ok(bytes.length > 1024, filename + ' is empty or incomplete');
  }
});

test('all 626 monitor scenes are distinct and deterministically render without relying on text labels', async () => {
  const { monitorRecipe, paintEndingMonitor } = await import('../everlasting/room/ending-monitor.js');
  const registry = buildRegistry(sample);
  const records = [...registry, { final:true, number:626, title:'Synthetic final record' }];
  const signatures = new Set(), frames = new Set();
  for (const record of records) {
    const recipe = monitorRecipe(record, record.number);
    signatures.add(recipe.signature);
    const ops = [];
    const ctx = { createLinearGradient() { return { addColorStop() {} }; } };
    for (const method of ['save','restore','translate','scale','rotate','fillRect','strokeRect','beginPath','arc','fill','stroke','moveTo','lineTo','closePath','bezierCurveTo']) {
      ctx[method] = (...args) => ops.push([method,...args.map(a=>typeof a==='number'?Number(a.toFixed(3)):a)]);
    }
    // Ignore all labels and colors: each record must still have different actual drawing geometry.
    ctx.fillText = () => {};
    const actual = paintEndingMonitor(ctx,320,180,record,record.number,0);
    assert.equal(actual.signature,recipe.signature);
    assert.ok(ops.length > 40, 'Record '+record.number+' has no substantial animation scene');
    frames.add(JSON.stringify(ops));
  }
  assert.equal(signatures.size,626);
  assert.equal(frames.size,626);
  assert.throws(()=>monitorRecipe({number:626},626));
});

test('split laboratory preserves record IDs, original order and every puzzle trigger', async () => {
  const { expandEquipment } = await import('../everlasting/room/equipment.js');
  const { storyDirection } = await import('../everlasting/room/directed-scenes.js');
  const definitions = [
    ['chronology',5,5,5], ['constellation',5,5,5], ['command',10,10], ['portal',10,10]
  ];
  const controls=definitions.map(([id,...sizes])=>({id,kind:'selector',label:id,groups:sizes.map((size,i)=>({label:'Group '+i,options:Array.from({length:size},(_,j)=>'Option '+j)}))}));
  const endings=[];
  for(const control of controls){
    const combinations=control.groups.reduce((acc,g)=>acc.flatMap(v=>g.options.map(o=>[...v,o])),[[]]);
    for(const value of combinations) endings.push({id:'exp-'+endings.length,title:'Experiment '+endings.length,text:'Result '+endings.length,condition:{type:'panel',panel:control.id,value}});
  }
  const source={controls,endings};
  const expanded=expandEquipment(source);
  assert.equal(expanded.controls.length,30);
  assert.equal(expanded.endings.length,450);
  assert.deepEqual(expanded.endings.map(e=>e.id),source.endings.map(e=>e.id));
  assert.deepEqual(expandEquipment(expanded),expanded);
  const registry=buildRegistry(expanded);
  for (const entry of registry){
    const original=source.endings[entry.number-1];
    assert.deepEqual(entry.originalCondition,original.condition);
    assert.deepEqual(storyDirection(entry),storyDirection(original));
    assert.equal(discover(entry,expanded,registry)?.id,entry.id);
  }
  if (realConfig){
    const expandedReal=expandEquipment(realConfig);
    assert.deepEqual(validateRegistry(expandedReal),[]);
    const realRegistry=buildRegistry(expandedReal);
    assert.deepEqual(realRegistry.map(e=>e.id),buildRegistry(realConfig).map(e=>e.id));
    for(const entry of realRegistry) assert.equal(discover(entry,expandedReal,realRegistry)?.id,entry.id);
  }
});

test('next ending notes prefer reachable related undiscovered records and never disclose record 626',()=>{
 const registry=buildRegistry(sample);
 const first=registry[0];
 const found={[first.id]:'2026-12-09T12:00:00Z'};
 const next=nextFieldNote(registry,found,first,freshPuzzle(),sample.controls);
 assert.equal(next.number,2);
 assert.match(next.hint,/red actuator/);
 assert.equal(next.destination,'');
 const all=Object.fromEntries(registry.map(e=>[e.id,'2026-12-09T12:00:00Z']));
 assert.equal(nextFieldNote([...registry,{id:'final',number:626,final:true}],all,first,freshPuzzle(),sample.controls),null);
 const remaining=registry.find(e=>e.condition.type==='panel');
 delete all[remaining.id];
 const locked=nextFieldNote(registry,all,first,freshPuzzle(),sample.controls);
 assert.match(locked.hint,/maintenance drawer/);
 assert.equal(locked.destination,'');
 const open=nextFieldNote(registry,all,first,{...freshPuzzle(),open:true},sample.controls);
 assert.equal(open.destination,remaining.condition.panel);
 assert.match(open.hint,/First to Beta/);
});

test('field note speech includes the written clue and distinct chamber humour',()=>{
 const base={number:42,kind:'panel',hint:'Try the first lever.'};
 const forge=fieldNoteSpeech({...base,skin:'forge'}),moon=fieldNoteSpeech({...base,skin:'moon'});
 assert.match(forge,/eyebrows/);assert.match(moon,/airlock/);
 assert.match(forge,/Try the first lever\./);assert.notEqual(forge,moon);
 assert.doesNotMatch(fieldNoteSpeech(null),/626/);
});

test('the finale celebrates reaching the transmission without claiming every optional ending', () => {
  const text = 'The machine has one more message. You made it through them all, Bunny. Keep the rest of this note.';
  const updated = 'The machine has one more message. You found your way to the final transmission, Bunny. Keep the rest of this note.';
  assert.equal(finaleLetter(text), updated);
  assert.equal(finaleLetter(updated), updated);
  assert.equal(finaleLetter('An older description of all 625 records.'), 'An older description of all 625 records.');
  assert.equal(finaleLetter(null), '');
});

test('the memory passport counts only visited rooms and never locks the envelope', async () => {
  const { wingMarkup, wingRoomMarkup } = await import('../everlasting/room/keepsake-rooms.js');
  const room = { title: 'Rehearsal desk', objects: [] };
  const chapter = { roomIntro: { title: 'Rehearsal' }, rooms: { hello: room, studio: room, envelope: room } };
  const html = wingMarkup(chapter, ['hello','studio','envelope'], new Set(['hello','missing']));
  assert.match(html, /1 of 3 rooms stamped/);
  assert.match(html, /data-stamp="hello" data-ink="true"/);
  assert.match(html, /data-stamp="envelope" data-ink="false"/);
  assert.match(html, /data-value="room-envelope"/);
  assert.doesNotMatch(wingRoomMarkup('envelope', room), /FOR BUNNY ONLY/);
  assert.doesNotMatch(wingRoomMarkup('hello', room, -1, { handoff:true }), /FOR BUNNY ONLY/);
  assert.match(wingRoomMarkup('envelope', room, -1, { handoff:true }), /ITEM FOUND \/ OUTSIDE THE STORYBOOK/);
  assert.match(wingRoomMarkup('envelope', room, -1, { handoff:true, preview:true }), /DIRECTOR REHEARSAL/);
});

test('all fifteen scene props have distinct artwork and unknown slots are safe', async () => {
  const { propPlateArt } = await import('../everlasting/room/scene-props.js');
  const plates = Object.entries({ hello: 3, line: 3, studio: 3, baskets: 2, office: 3, envelope: 1 })
    .flatMap(([id, length]) => Array.from({ length }, (_, i) => propPlateArt(id, i)));
  assert.equal(plates.length, 15);
  assert.equal(new Set(plates).size, 15);
  assert(plates.every(art => art.startsWith('<svg data-prop-art=') && art.includes('aria-hidden="true"')));
  assert.equal(propPlateArt('unknown', 0), '');
  assert.equal(propPlateArt('envelope', 1), '');
});

test('George’s optional page voices stay distinct from the original recording and escape text', async () => {
  const { keepsakePageCue, keepsakePageVoice } = await import('../everlasting/room/keepsake.js');
  const chapter = { pageNarration: { letter: 'George <reads> a cue.', next: 'Next cue' } };
  assert.equal(keepsakePageCue(chapter, 'letter'), 'George <reads> a cue.');
  assert.equal(keepsakePageCue(chapter, 'room-office'), '');
  assert.match(keepsakePageVoice(chapter, 'letter'), /George &lt;reads&gt; a cue./);
  assert.match(keepsakePageVoice(chapter, 'letter'), /data-er="keepsake-page-voice"/);
  assert.doesNotMatch(keepsakePageVoice(chapter, 'letter'), /data-er="final-audio-retry"/);
  assert.equal(keepsakePageVoice(chapter, 'note'), '');
});

test('chamber themes follow expanded record controls and never include the story or code', async () => {
  const { chamberAnchors } = await import('../everlasting/room/chamber-anchors.js');
  const profile = { version: 1, memories: { m: ['A paper keepsake', 'Private story.'] },
    direct: { x: ['m', 'Private scene', 'Private audio'] } };
  const records = [{ id:'x', condition:{ type:'panel', panel:'portal-2', value:['EXAMPLE'] },
    originalCondition:{ type:'panel', panel:'portal', value:['Ocean station','EXAMPLE'] } }];
  assert.deepEqual(chamberAnchors([...records, { id:'idle', condition:{type:'idle'} }], profile).get('portal-2'), ['A paper keepsake']);
  assert.equal(chamberAnchors(records, profile).has('portal'), false);
  assert.equal(chamberAnchors(records).size, 0);
});

test('31 original room controls each have a distinct decorative scenic set', async () => {
  const { expandEquipment } = await import('../everlasting/room/equipment.js');
  const { archiveSet, archiveSetIds } = await import('../everlasting/room/archive-sets.js');
  const controls = Object.entries({ chronology:5, constellation:5, command:10, portal:10 })
    .map(([id,n])=>({ id, kind:'selector', groups:[{options:Array.from({length:n},(_,i)=>String(i))},{options:['x']}] }));
  const ids = [...expandEquipment({controls,endings:[]}).controls.map(c=>c.skin),'switchboard'];
  assert.equal(ids.length,31);
  assert.deepEqual([...archiveSetIds].sort(), [...ids].sort());
  const geometry = ids.map(skin => archiveSet(skin).split('</defs>')[1]
    .replace(/roomset-[a-z]+-inside/g,'the-set').replace(/#[0-9a-f]{6}/g,'#colour')
    .replace(/<g fill="#colour" opacity=".48">[\s\S]+?<\/g>/,''));
  assert.equal(new Set(geometry).size,31);
  for (const skin of ids) {
    assert.match(archiveSet(skin), /aria-hidden="true"/);
    assert.doesNotMatch(archiveSet(skin), /(?:NaN|undefined|<text|https?:)/);
  }
  assert.equal(archiveSet('unknown'), '');
});
