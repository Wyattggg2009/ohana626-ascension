import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, sep, extname } from 'node:path';

import { opening } from '../everlasting/room/dialogue.js';
import { georgeOuttake } from '../everlasting/room/keepsake.js';
import { roomVoiceFiles } from '../everlasting/room/voice-ready.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.OHANA_PLAYWRIGHT || 'playwright');
const root = resolve(process.cwd());
const previewOnly = process.argv.includes('--serve');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const harness = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Facility 626 rehearsal fixture</title><style>body{margin:0}</style><link rel="stylesheet" href="/everlasting/room/room.css"></head><body><div id="app"></div><script type="module">
import { mountRoom } from '/everlasting/room/room.js';
import { directorAudioBucket } from '/everlasting/director-audio.js';
import { georgeBucket, georgeRecordingPath, studioRecordingPath, studioReadyText } from '/everlasting/room/george-recordings.js';
import { endingReport } from '/everlasting/room/ending-report.js';
import { sampleConfig, fixtureBackend, sampleGift } from '/scripts/room-fixtures.mjs';
const mode = new URLSearchParams(location.search).get('mode');
const extended = new URLSearchParams(location.search).has('extended');
const wing = new URLSearchParams(location.search).has('wing');
const reportMode = new URLSearchParams(location.search).has('report');
const storyMode = new URLSearchParams(location.search).has('story');
const live = mode === 'sealed' || mode === 'riddles' || mode === 'offline' || mode === 'completed';
const roomConfig = sampleConfig(true);
if (new URLSearchParams(location.search).has('archive-sets')) {
  roomConfig.controls.push(...[['chronology',5],['constellation',5],['command',10],['portal',10]].map(([id,n])=>({
     id, label:id, kind:'selector',
     groups:[{label:'Room',options:Array.from({length:n},(_,i)=>'Room '+(i+1))},
       {label:'Setting',options:['First','Second']}]
  })), {id:'switchbank',label:'Reality switchboard',kind:'selector',groups:[{label:'A switch',options:['Off','On']}]});
}

if (storyMode) roomConfig.decoration.relationshipStories = {
  version: 1,
  memories: { hello: ['The first test hello', 'I remember the chair beside you.'] },
  direct: { 'test-red': ['hello', 'A little paper memory appears beside the red button.', 'Wyatt remembers the first hello. I have left the spare chair.'], 'test-selector': ['hello', 'The test panel makes room for a paper memory.', 'A private chamber test.'] }
};
const backend = fixtureBackend(roomConfig, { sealed: mode === 'sealed' });
const keepsakeGift = {
  ...sampleGift, start: 'letter', content: { ...sampleGift.content, roomKeepsake: {
    version: 1, title: 'Test keepsake', dedication: 'For our rehearsal.',
    letter: 'Test salutation.\x5cn\x5cnThis letter is part of the fixture.',
    memories: [{ title: 'A test memory', motif: 'planet', text: 'A detail inside the memory card.' }],
    envelope: { title: 'Test green envelope', text: 'The physical gift goes here.' },
    next: { title: 'Test next chapter', text: 'A new memory, whenever you like.',
      ideas: extended ? [{ title: 'Paint a test planet', text: 'Choose two colors.' }] : [] },
    closing: 'End of rehearsal.',
    ...(extended ? { version: 2,
      introduction: 'The test relay is ready.',
      timeline: [{ label: 'September', title: 'The first event', text: 'This entry belongs to the test.' }],
      outtake: { title: 'Test incident log', text: 'The narrator returns for a short outtake.' },
      envelope: { title: 'Test green envelope', text: 'The physical gift goes here.', message: 'A little digital note.' },
      note: { title: 'A test page', text: 'Write one line if you want.' }
    } : {}),
    ...(wing ? {
      version: 3,
      pageNarration: { letter: 'Test George before Wyatt’s letter.', next: 'Test George on the next page.' },
      roomIntro: { title: 'Test Memory Wing', text: 'Choose a test room.', narration: 'Test wing welcome.' },
      roomAfterword: { title: 'Test final transmission', text: 'The relays carried the test signal.', narration: 'Test George afterword.',
        beats: [{ title: 'A memory for the test', text: 'The fixture holds a little paper note.' }] },
      rooms: Object.fromEntries(['hello', 'line', 'studio', 'baskets', 'office', 'envelope'].map(id => [
        id, { title: 'Test room ' + id, description: 'Test room description.',
          narration: 'Test George in ' + id + '.',
          objects: [
            { label: 'Inspect the first object', title: 'Test first object', text: 'First result.' },
            { label: 'Inspect the second object', title: 'Test second object', text: 'Second result.',
              narration: id === 'office' ? 'Test George office reply.' : null }
          ]}
      ]))
    } : {})
  } }
};
async function call(action, payload) {
  if (window.testOffline) throw Error('offline');
  if (mode === 'riddles' && action === 'load') return { sealed: true, requiresRiddles: true };
  if (mode === 'completed' && action === 'load') {
    return { ...await backend(action,payload), path: { stage:3, complete:true, clues:{} } };
  }
  if (mode === 'completed' && action === 'replay') {
    window.replayCalls = (window.replayCalls || 0) + 1;
    return new URLSearchParams(location.search).has('deny-replay') ? { sealed: true } : { gift: keepsakeGift };
  }
  if (action === 'director-final-preview') return { gift: mode === 'keepsake' ? keepsakeGift : sampleGift };
  return backend(action, payload);
}
const studioMode = new URLSearchParams(location.search).get('studio');
const marker = (studioMode || wing) && await studioRecordingPath(studioReadyText);
const wingClips = new Map();
window.wingSigned = [];
if (wing) {
  wingClips.set(await studioRecordingPath('Test wing welcome.', 'final'), 'wing');
  wingClips.set(await studioRecordingPath('Test George office reply.', 'final'), 'office-reply');
  wingClips.set(await studioRecordingPath('Test George afterword.', 'final'), 'afterword');
  wingClips.set(await studioRecordingPath('Test George on the next page.', 'final'), 'next-page');
  wingClips.set(await studioRecordingPath('Test George before Wyatt’s letter.', 'final'), 'letter-page');
  for (const [id, room] of Object.entries(keepsakeGift.content.roomKeepsake.rooms)) {
    wingClips.set(await studioRecordingPath(room.narration, 'final'), id);
  }
}
const personalRetry = new URLSearchParams(location.search).has('personal-retry');
let personalAttempts = 0;
const reportPath = reportMode && await georgeRecordingPath(
  endingReport({ ...roomConfig.endings[0], number: 1 }, roomConfig.decoration.relationshipStories).narration
);
const client = { storage: { from(bucket) { return { async createSignedUrl(path) {
  if (bucket === georgeBucket && reportMode) {
    if (path !== reportPath) return { data: null };
    return { data: { signedUrl: location.origin + '/everlasting/world-assets/narration/reaction-2576db07667c00991ec1.mp3?case-report' } };
  }
  if (bucket === georgeBucket && wing) {
    const cue = path === marker ? 'marker' : wingClips.get(path);
    if (!cue) return { data: null };
    window.wingSigned.push(cue);
    return { data: { signedUrl: location.origin + '/everlasting/world-assets/narration/reaction-2576db07667c00991ec1.mp3?cue=' + cue } };
  }
  if (bucket === georgeBucket && studioMode) {
    const signedUrl = path === marker || studioMode === 'missing-media'
      ? location.origin + '/everlasting/world-assets/narration/synthetic-unavailable-fixture.mp3' : null;
    return { data: signedUrl ? { signedUrl } : null };
  }
  if (bucket !== directorAudioBucket) return { data: null };
  if (mode === 'keepsake') await new Promise(resolve => setTimeout(resolve, 600));
  if (personalRetry && ++personalAttempts === 1) return { data: null };
  if (personalRetry && personalAttempts === 2) return { data: { signedUrl: location.origin + '/everlasting/world-assets/narration/synthetic-personal-error.mp3' } };
  return { data: { signedUrl: location.origin + '/everlasting/world-assets/narration/reaction-2576db07667c00991ec1.mp3' } };
} }; } } };
let unmount;
window.remount = () => {
  unmount?.();
  unmount = mountRoom(document.querySelector('#app'), {
    mode: live ? 'live' : 'preview', finalePreview: mode === 'finale' || mode === 'keepsake', viewer: 'test-fixture', call, client,
  });
};
window.remount();
</script></body></html>`;

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    if (path === '/__room-rehearsal' || path === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(harness);
    }
    const entryAsset = !previewOnly && (path === '/__room-site' || /^\/[a-z0-9-]+\.(js|css|svg)$/.test(path));
    if (!entryAsset && !path.startsWith('/everlasting/') && path !== '/scripts/room-fixtures.mjs') throw Error('Unknown fixture asset.');
    const file = resolve(root, path === '/__room-site' ? 'index.html' : '.' + decodeURIComponent(path));
    if (!entryAsset && !file.startsWith(resolve(root,'everlasting') + sep) && file !== resolve(root,'scripts/room-fixtures.mjs')) throw Error('Invalid path.');
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(bytes);
  } catch { res.writeHead(404); res.end(); }
});

await new Promise(r => server.listen(process.env.OHANA_ROOM_PORT || 0, process.env.OHANA_ROOM_BIND || '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/__room-rehearsal';
if (previewOnly) {
  console.log(base);
  await new Promise(resolve => process.once('SIGTERM',resolve));
  await new Promise(resolve => server.close(resolve));
} else {
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.OHANA_CHROMIUM, args: ['--no-sandbox','--disable-dev-shm-usage'] });
    if (!process.argv.includes('--routes-only')) {
      for (const [name, width, height, touch, liveFixture] of [
        ['Chromebook viewport',1366,768,false,false], ['Phone portrait',390,844,true,false],
        ['Compact phone',320,568,true,true], ['Compact phone landscape',568,320,true,true],
        ['Phone landscape',844,390,true,false],
      ]) {
        const context = await browser.newContext({ viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce' });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.addInitScript(() => {
          const voices = { getVoices: () => [], cancel() {}, speak() {} };
          Object.defineProperty(window, 'speechSynthesis', { value: voices, configurable:true });
        });
        await page.goto(liveFixture ? base + '?mode=offline' : base);
        const room = page.getByRole('main', { name:'Project Everlasting control room' });
        await room.waitFor();
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
        if (liveFixture) assert.match(await page.locator('[data-er-readout]').textContent(), /ONE ITEM NOT RECOVERED/);
        assert.equal(await page.locator('[data-er-final-handoff]').count(), 0);
        const layout = await page.evaluate(() => {
          const screen = document.querySelector('.er-screen').getBoundingClientRect();
          const red = document.querySelector('.er-red').getBoundingClientRect();
          return { height:document.documentElement.scrollHeight, viewport:innerHeight, gap:red.left-screen.right, sameRow:red.top<screen.bottom };
        });
        assert(layout.sameRow && layout.gap < 70, JSON.stringify(layout));
        if (!liveFixture) {
          assert(layout.height <= layout.viewport + 2, name + ' room exceeds viewport: ' + JSON.stringify(layout));
        }
        const by = name => page.getByRole('button', { name, exact:true });
        await by('Settings').click();
        await page.getByLabel('Master volume').focus();
        await page.getByLabel('Master volume').press('Home');
        await page.getByLabel('Enable narration').uncheck();
        await page.getByLabel('Subtitle size').selectOption('large');
        await page.getByLabel('Reduced motion').selectOption('reduce');
        await by('Close panel').click();
        assert.equal(await room.getAttribute('data-motion'),'reduce');
        if (process.env.OHANA_ROOM_CAPTURE) await page.screenshot({ path:process.env.OHANA_ROOM_CAPTURE + '/' + width + '.png' });
        await by('Press the red button').click();
        await page.getByText('Test red outcome', { exact:true }).waitFor();
        await page.locator('[data-er-ending-monitor="001"]').waitFor();
        const note=page.getByRole('complementary',{name:'Next ending field note'});
        await note.waitFor();
        assert.match(await note.textContent(),/Record 002/);
        const hear=note.getByRole('button',{name:'Hear George’s clue'});
        await hear.click();
        assert.match(await note.locator('[data-er-note-status]').textContent(),/muted/);
        assert(await hear.evaluate(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth+1;}),'Narration replay button must fit the viewport');
        assert(await note.evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&n.scrollWidth<=n.clientWidth+2;}),'Field note must fit the viewport');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Ending scene must not scroll horizontally');

        await by('Return to the room').click();
        await page.locator('[data-er-screen][data-record="001"] canvas').waitFor();
        assert(await page.locator('[data-er-monitor]').evaluate(canvas=>canvas.getContext('2d').getImageData(80,80,1,1).data[3]===255));
        await by('Record archive').click();
        assert.equal(await page.locator('.er-grid li').count(),625);
        assert.equal(await page.locator('.er-grid li[data-found]').count(),1);
        assert.equal(await page.getByText('CLASSIFIED',{exact:true}).count(),1);
        assert.equal(await page.getByText('Test private gift',{exact:true}).count(),0);
        await by('001 · Test red outcome').click();
        await page.getByText('Test red outcome',{exact:true}).waitFor();
        await page.keyboard.press('Escape');
        await by('Settings').click();
        await by('Restart current puzzle').click();
        await by('Record archive').click();
        assert.equal(await page.locator('.er-grid li[data-found]').count(),1);
        await by('Close panel').click();
        await by('Maintenance drawer').click();
        await page.locator('.er-drawer-tray .er-tool').waitFor();
        assert(await page.locator('.er-scenery').isVisible(), 'Keep the main console visible behind the drawer insert');
        assert(await page.locator('.er-scenery').evaluate(node=>node.inert), 'Background controls must not receive focus');
        assert(await page.locator('.er-console-insert').evaluate(node=>{
          const box=node.getBoundingClientRect();
          return box.top>=0&&box.bottom<=innerHeight+1&&box.right<=innerWidth+1&&box.left>=0;
        }), 'Console insert fits the viewport');
        assert(await page.evaluate(() => !document.querySelector('.er-scene-page').matches(':modal')), 'Close-ups must not be modal');
        await by('Examine the service fastener').click();
        await page.locator('.er-service-board .er-hardware-grid').first().waitFor();
        await by('Keypad').click();
        await page.locator('.er-device--keypad .er-keypad').waitFor();
        await by('Return to hatch').click();
        await by('Receiver').click();
        await page.getByLabel('Receiver tuning dial').fill('314');
        assert.equal(await page.getByLabel('Frequency').inputValue(), '314');
        await by('Return to hatch').click();
        await by('Test selector').click();
        await by('Turn First clockwise').click();
        assert.equal(await page.locator('[data-er-option="0"]').textContent(),'Beta');
        await by('Return to hatch').click();
        await by('Signal relay').click();
        const relaySubmit = page.locator('[data-er-relay-form] button[type="submit"]');
        await relaySubmit.scrollIntoViewIfNeeded();
        assert(await relaySubmit.evaluate(el => {
          const r = el.getBoundingClientRect();
          return [.2,.5,.8].every(y => el.contains(document.elementFromPoint(r.left + r.width/2, r.top + r.height*y)));
        }), name + ' relay submit must be clear of floating controls');
        await by('4').click(); await by('4').click(); await by('4').click();
        assert.equal(await page.getByLabel('Relay code').inputValue(),'444');
        await by('Test relay').click();
        await page.getByText('The relay did not recognize that pattern.').waitFor();
        await page.getByLabel('Relay code').fill('732');
        await by('Test relay').click();
        await page.getByRole('heading',{name:'Contact relay'}).waitFor();
        { const socket = by('Contact 1: cycle wire'); for(let i=0;i<4 && await socket.getAttribute('data-contact')!=='blue';i++) await socket.click(); assert.equal(await socket.getAttribute('data-contact'),'blue'); }
        { const socket = by('Contact 2: cycle wire'); for(let i=0;i<4 && await socket.getAttribute('data-contact')!=='green';i++) await socket.click(); assert.equal(await socket.getAttribute('data-contact'),'green'); }
        { const socket = by('Contact 3: cycle wire'); for(let i=0;i<4 && await socket.getAttribute('data-contact')!=='gold';i++) await socket.click(); assert.equal(await socket.getAttribute('data-contact'),'gold'); }
        await by('Test relay').click();
        await page.getByLabel('Memory date').fill('0516');
        await by('Test relay').click();
        await by('Connect final transmission').click();
        await page.getByRole('heading',{name:'Final transmission available'}).waitFor();
        await page.locator('[data-er-final-monitor]').waitFor();
        assert.equal(await page.locator('[data-er-final-handoff]').count(), 0, 'Handoff stays hidden until the authorized gift is opened');
        const open = by('Open Wyatt’s transmission');
        if (touch) {
          assert(await open.evaluate(button => {
            const rect = button.getBoundingClientRect();
            return rect.height >= 44 && rect.bottom <= innerHeight &&
              button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
          }), name + ' should show a tappable Open button without scrolling');
        }
        if (touch) await open.tap();
        else await open.click();
        await page.getByRole('heading',{name:'Test private gift'}).waitFor();
        assert.match(await page.locator('.er-finale-letter').textContent(), /You found your way to the final transmission, Bunny\./);
        assert.doesNotMatch(await page.locator('.er-finale-letter').textContent(), /made it through them all/i);
        const handoff = page.locator('[data-er-final-handoff]');
        assert.equal(await handoff.count(), Number(liveFixture), 'Handoff is visible only for the live, completed room');
        if (liveFixture) assert(await handoff.evaluate(node => {
          const bounds = node.getBoundingClientRect();
          return bounds.height > 0 && bounds.left >= 0 && bounds.right <= innerWidth;
        }), name + ' handoff must fit the viewport');
        const recording = page.getByLabel('Wyatt’s original recording');
        await recording.waitFor();
        if (touch) {
          assert(await recording.evaluate(audio => {
            const rect = audio.getBoundingClientRect();
            return rect.left >= 0 && rect.right <= innerWidth && rect.height >= 44 && rect.bottom <= innerHeight;
          }), name + ' should fit the recording controls in the viewport');
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), name + ' gift must not scroll horizontally');
        }
        const clip = await page.evaluate(async () => {
          const locator = document.querySelector('audio[aria-label]');
          const audio = new AudioContext();
          try { return (await audio.decodeAudioData(await (await fetch(locator.src)).arrayBuffer())).duration; }
          finally { await audio.close(); }
        });
        assert(clip > .2);
        await by('Return to the archive').click();
        await by('Replay final transmission').click();
        await page.getByRole('heading',{name:'Test private gift'}).waitFor();
        assert.equal(await handoff.count(), Number(liveFixture), 'Replay preserves the same live-only handoff');
        assert.match(await page.locator('.er-finale-letter').textContent(), /You found your way to the final transmission, Bunny\./);
        assert.doesNotMatch(await page.locator('.er-finale-letter').textContent(), /made it through them all/i);
        await by('Close panel').click();
        await page.waitForTimeout(950);
        await page.evaluate(() => window.remount());
        await by('Record archive').click();
        await by('Replay final transmission').waitFor();
        assert.equal(await page.locator('.er-grid li[data-found]').count(),1);
        assert.deepEqual(errors,[]);
        console.log(name + ' passed');
        await context.close();
      }
      const voicePage = await browser.newPage({ reducedMotion: 'reduce' });
      await voicePage.addInitScript(() => {
        window.georgeRequests = [];
        window.georgeAudio = [];
        window.systemVoiceCalls = 0;
        Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
          getVoices: () => [{ lang: 'en-GB', name: 'A different voice', localService: true }],
          cancel() {},
          speak() { window.systemVoiceCalls++; },
        } });
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function() {
          const src = this.src;
          if (src.includes('/narration/room-') || src.startsWith('blob:')) {
            this.addEventListener('playing', () => window.georgeAudio.push(src), { once: true });
          }
          return play.call(this);
        };
        window.Worker = class {
          postMessage(request) {
            if (request.type !== 'speak') return;
            window.georgeRequests.push(request.text);
            if (!request.text.startsWith('Test red outcome')) {
              queueMicrotask(() => this.onmessage({ data: { type: 'error', id: request.id } }));
              return;
            }
            fetch('/everlasting/world-assets/narration/reaction-2576db07667c00991ec1.mp3')
              .then(response => response.blob())
              .then(wav => this.onmessage({ data: { type: 'audio', id: request.id, wav } }));
          }
          terminate() {}
        };
      });
      const firstGeorge = roomVoiceFiles[opening[0]];
      await voicePage.goto(base);
      await voicePage.getByRole('button', { name: 'Inspect the speaker', exact: true }).click();
      await voicePage.getByRole('button', { name: 'Play George’s introduction', exact: true }).click();
      await voicePage.waitForFunction(filename => window.georgeAudio.some(url => url.endsWith(filename)), firstGeorge);
      assert.deepEqual(await voicePage.evaluate(() => window.georgeRequests), []);
      await voicePage.getByRole('button', { name: 'Close panel', exact: true }).click();
      await voicePage.getByRole('button', { name: 'Press the red button', exact: true }).click();
      await voicePage.waitForFunction(() => window.georgeAudio.some(url => url.startsWith('blob:')));
      assert.equal(await voicePage.evaluate(() => window.systemVoiceCalls), 0);
      assert.match(await voicePage.evaluate(() => window.georgeRequests[0]), /^Test red outcome/);
      // Revisiting the room and viewing an archive record must not replay the ending.
      await voicePage.getByRole('button', { name: 'Return to the room', exact: true }).click();
      await voicePage.evaluate(() => window.remount());
      await voicePage.getByRole('button', { name: 'Record archive', exact: true }).waitFor();
      const requestsBeforeArchive = await voicePage.evaluate(() => window.georgeRequests.filter(text => text.startsWith('Test red outcome')).length);
      assert.equal(requestsBeforeArchive, 1);
      await voicePage.getByRole('button', { name: 'Record archive', exact: true }).click();
      await voicePage.getByRole('button', { name: '001 · Test red outcome', exact: true }).click();
      await voicePage.getByRole('button', { name: 'Read ending aloud', exact: true }).waitFor();
      await voicePage.waitForTimeout(400);
      assert.equal(await voicePage.evaluate(() => window.georgeRequests.filter(text => text.startsWith('Test red outcome')).length), 1);
      await voicePage.getByRole('button', { name: 'Read ending aloud', exact: true }).click();
      await voicePage.waitForFunction(() => window.georgeRequests.filter(text => text.startsWith('Test red outcome')).length === 2);
      await voicePage.close();
      console.log('George’s recorded introduction, ending narration, silent revisits and manual playback passed');
      for (const studioMode of ['missing-url', 'missing-media']) {
        const fallbackPage = await browser.newPage({ reducedMotion: 'reduce' });
        try {
          const requests = [];
          fallbackPage.on('response', response => {
            if (response.url().includes('synthetic-unavailable-fixture.mp3')) requests.push(response.status());
          });
          await fallbackPage.addInitScript(() => {
            window.bundledGeorgePlayed = [];
            const play = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function() {
              const src = this.src;
              this.addEventListener('playing', () => window.bundledGeorgePlayed.push(src), { once: true });
              return play.call(this);
            };
          });
          await fallbackPage.goto(base + '?studio=' + studioMode);
          await fallbackPage.getByRole('button', { name: 'Inspect the speaker', exact: true }).click();
          await fallbackPage.getByRole('button', { name: 'Play George’s introduction', exact: true }).click();
          await fallbackPage.waitForFunction(filename => window.bundledGeorgePlayed.some(url => url.endsWith(filename)), firstGeorge, { timeout: 5000 });
          if (studioMode === 'missing-media') assert(requests.length && requests.every(code => code === 404));
          else assert.deepEqual(requests, []);
          console.log('Active Studio falls back to bundled George: ' + studioMode + ' passed');
        } finally { await fallbackPage.close(); }
      }


      const retryContext = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      try {
        const retryPage = await retryContext.newPage();
        await retryPage.goto(base + '?mode=finale&personal-retry');
        await retryPage.getByRole('button', { name: 'Open Wyatt’s transmission', exact: true }).tap();
        const retry = retryPage.getByRole('button', { name: 'Retry original recording' });
        await retryPage.getByRole('status').filter({ hasText: 'could not be authorized' }).waitFor();
        await retry.tap();
        await retryPage.getByRole('status').filter({ hasText: 'Playback could not start' }).waitFor();
        await retry.tap();
        const media = retryPage.getByLabel('Wyatt’s original recording');
        await media.waitFor();
        await retryPage.waitForFunction(() => document.querySelector('[data-er-audio] audio')?.readyState >= 2);
        assert(await media.evaluate(el => Number.isFinite(el.duration) && el.duration > .2));
        console.log('Finale recording retries authorization and missing media without leaving the scene');
      } finally { await retryContext.close(); }

      const keepsake = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
      try {
        const errors = [];
        keepsake.on('pageerror', error => errors.push(error.message));
        const button = name => keepsake.getByRole('button', { name, exact: true });
        await keepsake.goto(base + '?mode=keepsake');
        await button('Open Wyatt’s transmission').tap();
        await keepsake.getByRole('heading', { name: 'Test keepsake' }).waitFor();
        assert.equal(await keepsake.locator('.er-keepsake-letter p').count(), 2);
        assert.equal(await keepsake.locator('[data-er-audio] audio').count(), 0);
        await button('Play Wyatt’s original recording').tap();
        await button('Open the memory cards').tap();
        await keepsake.locator('.er-keepsake-cards summary').filter({ hasText: 'A test memory' }).tap();
        await keepsake.getByText('A detail inside the memory card.').waitFor();
        await button('Find the green envelope').tap();
        await keepsake.getByRole('heading', { name: 'Test green envelope' }).waitFor();
        await button('One more page').tap();
        await keepsake.getByRole('heading', { name: 'Test next chapter' }).waitFor();
        assert.equal(await keepsake.locator('audio[aria-label]').count(), 0);
        assert(await keepsake.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await button('Back to the envelope').tap();
        await button('Back to the memories').tap();
        await button('Back to Wyatt’s letter').tap();
        await button('Play Wyatt’s original recording').tap();
        const audio = keepsake.getByLabel('Wyatt’s original recording');
        await audio.waitFor();
        await keepsake.waitForFunction(() => document.querySelector('[data-er-audio] audio')?.readyState >= 2);
        await button('Original story scenes').tap();
        await keepsake.getByRole('heading', { name: 'Test letter' }).waitFor();
        assert.equal(await audio.count(), 0);
        assert.deepEqual(errors, []);
        console.log('Keepsake memory cards, envelope, classic scenes and delayed recording handoff passed');
      } finally { await keepsake.close(); }

      const extended = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      try {
        const errors = [];
        extended.on('pageerror', error => errors.push(error.message));
        await extended.addInitScript(() => {
          window.outtakeClips = [];
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function() {
            const source = this.src;
            this.addEventListener('playing', () => window.outtakeClips.push(source), { once: true });
            return play.call(this);
          };
        });
        const button = name => extended.getByRole('button', { name, exact: true });
        await extended.goto(base + '?mode=keepsake&extended');
        await extended.getByText('The test relay is ready.').waitFor();
        await button('Open Wyatt’s transmission').tap();
        await button('Look back at our timeline').tap();
        await extended.getByRole('heading', { name: 'The first event' }).waitFor();
        await button('Open the memory cards').tap();
        const star = extended.locator('.er-memory-map button');
        await star.tap();
        await extended.getByText('A detail inside the memory card.').waitFor();
        await extended.getByText('1 of 1 memories opened').waitFor();
        await button('Read George’s incident log').tap();
        assert.equal(await extended.locator('.er-keepsake-transcript').getAttribute('open'), '');
        await extended.getByText(georgeOuttake[0], { exact: true }).waitFor();
        await button('Play George’s outtake').tap();
        await extended.waitForFunction(clip => window.outtakeClips.some(source => source.endsWith(clip)), roomVoiceFiles[georgeOuttake[0]]);
        await button('Back to the memories').tap();
        assert.equal(await star.getAttribute('data-seen'), 'true');
        await button('Find the green envelope').tap();
        await extended.locator('.er-keepsake-envelope-fold summary').tap();
        await extended.getByText('A little digital note.').waitFor();
        await button('One more page').tap();
        await extended.locator('.er-date-ideas summary').tap();
        await extended.getByText('Choose two colors.').waitFor();
        const keepsakeDownload = extended.waitForEvent('download');
        await button('Download the keepsake').tap();
        const keepsakeFile = await keepsakeDownload;
        assert.equal(keepsakeFile.suggestedFilename(), 'OHANA-626-keepsake.txt');
        assert.match(await readFile(await keepsakeFile.path(), 'utf8'), /A little digital note/);
        await button('Add my own page').tap();
        const note = extended.getByRole('textbox', { name: 'Your page' });
        const save = button('Download my page');
        assert(await save.isDisabled());
        await note.fill('A note written only on this device.');
        await button('Back to the next chapter').tap();
        await button('Add my own page').tap();
        assert.equal(await note.inputValue(), 'A note written only on this device.');
        const download = extended.waitForEvent('download');
        await save.tap();
        const file = await download;
        assert.equal(file.suggestedFilename(), 'OHANA-626-my-page.txt');
        assert.match(await readFile(await file.path(), 'utf8'), /A note written only on this device/);
        assert(await extended.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await button('Close panel').tap();
        assert.equal(await extended.locator('[data-er-keepsake-note]').inputValue(), '');
        assert.deepEqual(errors, []);
        console.log('Expanded finale timeline, memory map, George outtake, digital envelope and private downloads passed');
      } finally { await extended.close(); }

      const report = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      try {
        await report.addInitScript(() => {
          window.archiveAudio = null;
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function() {
            if (this.src.includes('?case-report')) this.addEventListener('playing', () => { window.archiveAudio = this; }, { once: true });
            return play.call(this);
          };
        });
        const button = name => report.getByRole('button', { name, exact: true });
        await report.goto(base + '?report');
        await button('Press the red button').tap();
        await report.locator('[data-er-ending-monitor="001"]').waitFor();
        assert(await report.locator('[data-er-postcard]').isHidden());
        await report.getByRole('heading', { name: 'What the equipment logged' }).waitFor();
        assert(await report.getByText('Postcard ready.', { exact:true }).isVisible());
        assert.equal(await report.locator('.er-postmark b').textContent(), '001');
        await report.getByText('See the exact trigger', { exact: true }).tap();
        await report.locator('.er-case-inputs').getByText('red actuator', { exact: true }).waitFor();
        await report.getByText('Read George’s transcript', { exact: true }).tap();
        assert.match(await report.locator('.er-case-report-voice details p').textContent(), /Record 1\. Test red outcome\. You operated the red actuator once/);
        await button('Play George’s report').tap();
        await report.waitForFunction(() => window.archiveAudio && !window.archiveAudio.paused);
        await button('Return to the room').tap();
        await report.waitForFunction(() => window.archiveAudio.paused && !window.archiveAudio.getAttribute('src'));
        await button('Record archive').tap();
        await button('001 · Test red outcome').tap();
        await button('Play George’s report').tap();
        await report.waitForFunction(() => window.archiveAudio && !window.archiveAudio.paused);
        await button('Stop George').tap();
        await report.waitForFunction(() => window.archiveAudio.paused);
        assert(await report.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        console.log('Detailed case report, private recording, replay and audio stop passed');
      } finally { await report.close(); }

      const personal = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      try {
        await personal.addInitScript(() => {
          window.personalReportStarts = 0;
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function() {
            if (this.src.includes('?case-report')) this.addEventListener('playing', () => window.personalReportStarts++, { once: true });
            return play.call(this);
          };
        });
        const button = name => personal.getByRole('button', { name, exact: true });
        await personal.goto(base + '?mode=offline&report&story');
        await button('Press the red button').tap();
        assert(await personal.locator('[data-er-postcard]').isHidden());
        await personal.waitForTimeout(550);
        assert.equal(await personal.evaluate(()=>window.personalReportStarts),0,'George must not talk over the monitor');
        await personal.getByRole('heading', { name: 'The first test hello' }).waitFor();
        await personal.waitForFunction(()=>window.personalReportStarts===1);
        await button('Go to postcard').tap();
        assert.equal(await personal.evaluate(()=>window.personalReportStarts),1,'Jumping to the visible card must not replay it');
        assert.equal(await personal.locator('[data-er-postcard] h3').evaluate(el=>document.activeElement===el),true);
        await personal.getByText('I remember the chair beside you.', { exact: true }).waitFor();
        assert(await personal.locator('.er-relationship-scene img').evaluate(img => img.decode().then(() => img.naturalWidth === 512)));
        await personal.waitForFunction(() => window.personalReportStarts >= 1);
        const original = personal.locator('.er-case-original');
        assert.equal(await original.getAttribute('open'), null);
        await original.locator('summary').tap();
        await original.getByText(/This text belongs to a synthetic test fixture/).waitFor();
        assert.equal(await personal.evaluate(() => {
          const key = Object.keys(localStorage).find(key => key.endsWith(':accessible'));
          return Boolean(JSON.parse(localStorage.getItem(key)).config.decoration.relationshipStories);
        }), false);
        await button('Return to the room').tap();
        await button('Record archive').tap();
        await button('001 · Test red outcome').tap();
        const previousStarts = await personal.evaluate(() => window.personalReportStarts);
        await button('Hear George tell this story').tap();
        await personal.waitForFunction(previous => window.personalReportStarts > previous, previousStarts);
        await button('Return to the room').tap();
        await button('Maintenance drawer').tap();
        await button('Examine the service fastener').tap();
        const chamber = button('Test selector');
        await chamber.locator('.er-chamber-signature').getByText('The first test hello', { exact:false }).waitFor();
        assert.equal(await chamber.getAttribute('aria-description'), 'Memory theme: The first test hello');
        await chamber.tap();
        await personal.getByLabel('Personal theme').getByText('The first test hello', { exact:true }).waitFor();
        assert.equal(await personal.getByText('The test panel makes room for a paper memory.', { exact:true }).count(), 0);
        console.log('The personalized story leads the outcome and plays its matching private recording');
      } finally { await personal.close(); }

      const blockedPost = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      try {
        await blockedPost.addInitScript(()=>{
          window.postAttempts=0;
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            if (this.src.includes('?case-report') && ++window.postAttempts===1)
              return Promise.reject(new DOMException('Needs tap', 'NotAllowedError'));
            return play.call(this);
          };
        });
        const by=name=>blockedPost.getByRole('button',{name,exact:true});
        await blockedPost.goto(base+'?mode=offline&report&story');
        await by('Press the red button').tap();
        assert.equal(await blockedPost.evaluate(()=>window.postAttempts),0);
        await by('Show postcard now').tap();
        await blockedPost.waitForFunction(()=>window.postAttempts===1);
        await blockedPost.getByText('Tap Hear George tell this story to start playback.',{exact:true}).waitFor();
        await by('Hear George tell this story').tap();
        await blockedPost.waitForFunction(()=>window.postAttempts===2);
        console.log('Bunny can resume the postcard narration if the browser blocks autoplay.');
      } finally {await blockedPost.close();}

      const wing = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      try {
        const errors = [];
        wing.on('pageerror', error => errors.push(error.message));
        await wing.addInitScript(() => {
          window.wingPlayed = [];
          let helloBlocked = false;
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function() {
            const cue = new URL(this.src || location.href).searchParams.get('cue');
            if (cue === 'hello' && !helloBlocked) {
              helloBlocked = true;
              return Promise.reject(new DOMException('A tap is required', 'NotAllowedError'));
            }
            if (cue) this.addEventListener('playing', () => window.wingPlayed.push(cue), { once: true });
            return play.call(this);
          };
        });
        const button = name => wing.getByRole('button', { name, exact: true });
        await wing.goto(base + '?mode=keepsake&extended&wing');
        assert.equal(await button('Test room hello').count(), 0);
        await button('Open Wyatt’s transmission').tap();
        await wing.getByRole('heading', { name: 'Test Memory Wing' }).waitFor();
        assert.equal(await wing.locator('.er-wing-door').count(), 6);
        assert.equal(await wing.locator('[data-stamp]').count(), 6);
        assert.equal(await wing.locator('[data-stamp][data-ink="true"]').count(), 0);
        assert.equal(await wing.locator('[data-er-final-handoff]').count(), 0);
        await wing.getByText('0 of 6 rooms stamped', { exact:true }).waitFor();
        await wing.waitForFunction(() => window.wingPlayed.includes('wing'));
        await button('Test room hello').tap();
        await wing.getByRole('heading', { name: 'Test room hello' }).waitFor();
        await wing.waitForFunction(() => document.querySelector('.er-wing-photo img')?.naturalWidth === 512);
        await wing.getByText('Tap Play George to start playback.').waitFor();
        await button('Play George').tap();
        await wing.waitForFunction(() => window.wingPlayed.includes('hello'));
        assert.equal(await wing.evaluate(() => window.wingSigned.filter(cue => cue === 'hello').length), 1);
        assert(await wing.locator('[data-er-prop-plate]').isHidden());
        await button('Inspect the first object').tap();
        await wing.locator('[data-prop-art="chair"]').waitFor();
        await wing.getByRole('heading', { name: 'Test first object' }).waitFor();
        await button('All memory rooms').tap();
        assert.match(await button('Test room hello').innerText(), /Visited/);
        assert.equal(await wing.locator('[data-stamp="hello"]').getAttribute('data-ink'), 'true');
        await wing.getByText('1 of 6 rooms stamped', { exact:true }).waitFor();
        await button('Test room hello').tap();
        await wing.getByRole('heading', { name: 'Test first object' }).waitFor();
        await wing.locator('[data-prop-art="chair"]').waitFor();
        await button('Next memory room').tap();
        await wing.getByRole('heading', { name: 'Test room line' }).waitFor();
        await button('Inspect the second object').tap();
        await wing.locator('[data-prop-art="wave"]').waitFor();
        await button('Next memory room').tap();
        await button('Inspect the second object').tap();
        assert.equal(await wing.locator('[data-er-wing-room]').getAttribute('data-choice'), '1');
        assert.equal(await button('Inspect the second object').getAttribute('aria-pressed'), 'true');
        await wing.locator('[data-prop-art="blue"]').waitFor();
        await button('Next memory room').tap();
        await wing.getByRole('heading', { name: 'Test room baskets' }).waitFor();
        await button('Inspect the second object').tap();
        await wing.locator('[data-prop-art="bunny"]').waitFor();
        await button('All memory rooms').tap();
        await button('Test room office').tap();
        await button('Inspect the second object').tap();
        await wing.locator('[data-prop-art="fileB"]').waitFor();
        await wing.locator('[data-er-wing-reveal] blockquote').getByText('Test George office reply.', { exact: true }).waitFor();
        await wing.waitForFunction(() => window.wingPlayed.includes('office-reply'));
        const previousReplies = await wing.evaluate(() => window.wingPlayed.filter(cue => cue === 'office-reply').length);
        await button('Replay George’s prop line').tap();
        await wing.waitForFunction(n => window.wingPlayed.filter(cue => cue === 'office-reply').length > n, previousReplies);
        await button('All memory rooms').tap();
        await wing.emulateMedia({ reducedMotion:'reduce' });
        await button('Test room envelope').tap();
        const paper = wing.locator('[data-er-final-handoff]');
        await paper.getByRole('heading', { name:'Open the envelope marked FOR BUNNY ONLY.' }).waitFor();
        await paper.getByText('DIRECTOR REHEARSAL / PAPER ENVELOPE CUE', { exact:true }).waitFor();
        assert.equal(await paper.evaluate(el => getComputedStyle(el).animationName), 'none');
        assert(await wing.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await button('Inspect the first object').tap();
        const seal = wing.locator('[data-prop-art="seal"]');
        await seal.waitFor();
        assert.equal(await seal.evaluate(el => getComputedStyle(el).animationName), 'none');
        assert.equal(await button('Next memory room').count(), 0);
        await button('See the next chapter').tap();
        await wing.getByRole('heading', { name: 'Test next chapter' }).waitFor();
        await wing.waitForFunction(() => window.wingPlayed.includes('next-page'));
        assert.equal(await wing.locator('.er-wing-page-voice details').getAttribute('open'), null);
        await wing.getByText('Read George’s commentary', { exact:true }).tap();
        await wing.getByText('Test George on the next page.', { exact:true }).last().waitFor();
        const previousPages = await wing.evaluate(() => window.wingPlayed.filter(cue => cue === 'next-page').length);
        await button('Play George on this page').tap();
        await wing.waitForFunction(n => window.wingPlayed.filter(cue => cue === 'next-page').length > n, previousPages);
        await button('George’s final transmission').tap();
        await wing.getByRole('heading', { name: 'Test final transmission' }).waitFor();
        await wing.getByText('A memory for the test', { exact: true }).tap();
        await wing.getByText('The fixture holds a little paper note.', { exact: true }).waitFor();
        await button('Play George’s final transmission').tap();
        await wing.waitForFunction(() => window.wingPlayed.includes('afterword'));
        await button('All memory rooms').tap();
        await button('Read Wyatt’s letter').tap();
        await wing.waitForFunction(() => window.wingPlayed.includes('letter-page'));
        await button('Play Wyatt’s original recording').tap();
        const original = wing.getByLabel('Wyatt’s original recording');
        await original.waitFor();
        await wing.waitForFunction(() => document.querySelector('[data-er-audio] audio')?.readyState >= 2);
        const originalURL = await original.getAttribute('src');
        await button('Play George on this page').tap();
        assert.equal(await original.getAttribute('src'), originalURL);
        assert.equal(await original.evaluate(media => media.paused), true);
        assert(await wing.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.deepEqual(errors, []);
        console.log('Six independent finale rooms, distinct audio cues, tap recovery and object states passed');
      } finally { await wing.close(); }

      const checkpoint = await browser.newPage({ viewport: { width:320,height:568 }, hasTouch:true, isMobile:true, reducedMotion:'reduce' });
      try {
        await checkpoint.addInitScript(() => {
          window.failedMedia = 0;
          HTMLMediaElement.prototype.play = function () { window.failedMedia++; return Promise.reject(new DOMException('Fixture media failure','NotSupportedError')); };
          Object.defineProperty(window,'Worker',{ value: undefined });
        });
        const pageUrl = base + '?mode=completed&extended&wing';
        const button = name => checkpoint.getByRole('button',{ name,exact:true });
        const paper = checkpoint.locator('[data-er-final-handoff]');
        await checkpoint.goto(pageUrl);
        await button('Record archive').tap();
        await button('Replay final transmission').tap();
        await button('Open Wyatt’s transmission').tap();
        await button('Test room office').tap();
        await button('Inspect the second object').tap();
        await checkpoint.getByText('Test George office reply.',{exact:true}).last().waitFor();
        await checkpoint.reload();
        await checkpoint.getByRole('heading',{name:'Test room office',exact:true}).waitFor();
        await checkpoint.getByText('Picked up where you left off.',{exact:true}).waitFor();
        await checkpoint.getByRole('heading',{name:'Test second object',exact:true}).waitFor();
        assert.equal(await checkpoint.evaluate(() => window.replayCalls),1);
        assert.equal(await checkpoint.evaluate(() => window.failedMedia),0,'Resume should not surprise the player with narration after refresh');
        assert.equal(await checkpoint.locator('.er-wing-transcript').getAttribute('open'),null);
        await checkpoint.getByText('Read George’s narration',{exact:true}).tap();
        await checkpoint.locator('.er-wing-transcript').getByText('Test George in office.',{exact:true}).waitFor();
        await button('Replay George’s prop line').tap();
        await checkpoint.waitForFunction(() => window.failedMedia > 0);
        await button('All memory rooms').tap();
        await checkpoint.getByText('1 of 6 rooms stamped',{exact:true}).waitFor();
        await button('Test room envelope').tap();
        await paper.getByRole('heading',{name:'Open the envelope marked FOR BUNNY ONLY.'}).waitFor();
        await checkpoint.getByText('George’s audio is unavailable. You can still read the captions.',{exact:true}).waitFor();
        await paper.getByRole('heading',{name:'Open the envelope marked FOR BUNNY ONLY.'}).waitFor();
        assert(await checkpoint.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await checkpoint.reload();
        await paper.getByRole('heading',{name:'Open the envelope marked FOR BUNNY ONLY.'}).waitFor();
        const saved = await checkpoint.evaluate(() => localStorage.getItem('ohana-everlasting-room-v1:live:test-fixture:finale-checkpoint-v1'));
        assert.doesNotMatch(saved,/Test George|FOR BUNNY|Test salutation/);
        await checkpoint.goto(pageUrl + '&deny-replay');
        await checkpoint.getByText('Reconnect to replay the final transmission',{exact:true}).waitFor();
        assert.equal(await paper.count(),0);
        await checkpoint.goto(base + '?mode=sealed&extended&wing');
        await checkpoint.getByRole('heading',{name:'Release sealed',exact:true}).waitFor();
        assert.equal(await paper.count(),0);
        assert.equal(await checkpoint.evaluate(() => window.replayCalls),undefined);
        console.log('320px live fixture: room and prop resume, quiet reload, spoken or readable replay, envelope despite failed media, replay authorization and premiere lock passed.');
      } finally { await checkpoint.close(); }


      const redesign = await browser.newPage({viewport:{width:320,height:568}, hasTouch:true, isMobile:true, reducedMotion:'reduce'});
      try {
        const errors=[];
        redesign.on('pageerror', error=>errors.push(error.message));
        const button=name=>redesign.getByRole('button',{name,exact:true});
        await redesign.goto(base+'?archive-sets');
        await button('Maintenance drawer').tap();
        await button('Examine the service fastener').tap();
        const cards=redesign.locator('.er-chamber-card:has([data-archive-set])');
        await cards.first().waitFor();
        assert.equal(await cards.count(),31);
        const ids=await cards.evaluateAll(items=>items.map(el=>el.querySelector('[data-archive-set]').dataset.archiveSet));
        assert.equal(new Set(ids).size,31);
        for(const id of ids) {
          await cards.filter({has:redesign.locator('[data-archive-set="'+id+'"]')}).tap();
          const scene=redesign.locator('.er-world-stage > [data-archive-set="'+id+'"]');
          await scene.waitFor();
          const widthOK=await scene.evaluate(el=>{const b=el.getBoundingClientRect();return b.x>=-1 && b.right<=innerWidth+1 && b.height>0});
          assert(widthOK,'Scene must fit compact phone: '+id);
          await redesign.locator('.er-world-console .er-world-actuator').waitFor();
          assert(await redesign.locator('.er-world-console [data-er-mechanism-status]').isVisible());
          assert(await redesign.locator('.er-world-console').getByRole('button',{name:'Record archive',exact:true}).isVisible());
          assert.equal(await scene.locator('.er-depth-hero').evaluate(el=>getComputedStyle(el).transform),'none');
          await button('← Return to corridor').tap();
        }
        assert.deepEqual(errors,[]);
        console.log('Opened all 31 rebuilt archive rooms and checked their controls at 320px.');
      } finally { await redesign.close(); }

      const depth = await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
      try {
        const by=name=>depth.getByRole('button',{name,exact:true});
        await depth.goto(base+'?archive-sets');
        await by('Maintenance drawer').click();
        await by('Examine the service fastener').click();
        await depth.locator('.er-chamber-card:has([data-archive-set="library"])').click();
        const stage=depth.locator('.er-world-stage');
        const b=await stage.boundingBox();
        await depth.mouse.move(b.x+30,b.y+35);
        await depth.waitForFunction(()=>document.querySelector('.er-world-stage')?.style.getPropertyValue('--er-look-x'));
        const layers=await stage.evaluate(el=>['far','near'].map(i=>getComputedStyle(el.querySelector('.er-depth-'+i)).transform));
        assert.notEqual(layers[0],layers[1]);
        await depth.getByLabel('Chamber channel').selectOption({label:'Spaceport shuttle'});
        await by('Tune chamber').click();
        await stage.locator('[data-archive-set="spaceport"]').waitFor();
        await depth.emulateMedia({reducedMotion:'reduce'});
        assert.equal(await stage.locator('.er-depth-near').evaluate(el=>getComputedStyle(el).transform),'none');
      } finally {await depth.close();}

      const sealed = await browser.newPage();
      await sealed.goto(base + '?mode=sealed');
      await sealed.getByRole('heading',{name:'Release sealed'}).waitFor();
      assert.equal(await sealed.getByText('Test private gift',{exact:true}).count(),0);
      assert.equal(await sealed.locator('[data-er-final-handoff], .er-signal-map').count(), 0);
      const offline = await browser.newPage({ reducedMotion:'reduce' });
      await offline.goto(base + '?mode=offline');
      await offline.getByRole('button',{name:'Press the red button'}).click();
      await offline.getByRole('button',{name:'Return to the room'}).click();
      await offline.evaluate(() => { window.testOffline = true; window.remount(); });
      await offline.getByRole('button',{name:'Record archive',exact:true}).click();
      await offline.getByRole('button',{name:'001 · Test red outcome'}).waitFor();
      console.log('Server seal and offline local recovery passed');
    }
    const entry = new URL('/__room-site',base);
    for (const role of ['public','player','admin']) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(8000);
      const appErrors = [];
      page.on('pageerror', error => appErrors.push(error.message));
      await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({
        contentType: 'text/javascript',
        body: `window.supabase={createClient(){let backend,configured;const role=${JSON.stringify(role)};
          return {auth:{getSession:async()=>({data:{session:role==='public'?null:{user:{id:'app-fixture-'+role}}}})},
            storage:{from(){return {createSignedUrl:async()=>({data:{signedUrl:location.origin+'/everlasting/world-assets/narration/reaction-2576db07667c00991ec1.mp3'}})}}},
            async rpc(name,{p_action,p_data}={}){
              if(name==='ohana_state') {
                const params=new URLSearchParams(location.search);
                const done=params.has('fixture-vault') || Boolean(window.fixtureVaultUnsealed);
                const allDays=done || params.has('fixture-bridge');
                const catchup=params.has('fixture-catchup');
                return {data:{role,season_version:20,server_time:catchup?'2026-12-12T03:48:30Z':'2026-12-14T23:59:30Z',storybook_catchup:catchup,storybook_notes:Array(20).fill('Synthetic personal chapter note.'),storybook_seal_titles:Array(20).fill(['Synthetic first label','Synthetic second label','Synthetic third label']),profile:{solved_days:allDays?Array.from({length:20},(_,i)=>i+1):[],vault_unlocked:done}}};
              }
              if(name==='ohana_vault'&&new URLSearchParams(location.search).has('fixture-bridge')) {
                window.fixtureVaultUnsealed=true;
                return {data:{ok:true,content:{heading:'Test Storybook letter',letter:'Synthetic fixture only.'}}};
              }
              if(name==='everlasting_signal') return {data:{server_time:window.fixturePremiereOpen?'2026-12-12T03:50:01Z':'2026-12-12T03:49:30Z'}};
              if(name==='ohana_room'&&new URLSearchParams(location.search).has('fixture-bridge')&&!window.fixturePremiereOpen)
                return {data:{sealed:true,opensAt:'2026-12-15T00:00:00Z'}};
              if(name==='ohana_room'&&new URLSearchParams(location.search).has('fixture-catchup')&&p_action==='load') return {data:{sealed:true,requiresRiddles:true}};
              if(name!=='ohana_room') return {data:{}};
              const fixture=await import(location.origin+'/scripts/room-fixtures.mjs');
              configured??=fixture.sampleConfig(true);backend??=fixture.fixtureBackend(configured);
              if(p_action==='entry') return {data:{enabled:true}};
              if(p_action==='director'||p_action==='director-state') return {data:{config:configured,release:{enabled:false,opensAt:'2026-12-15T00:00:00Z',serverTime:'2026-12-08T17:00:00Z'},sessions:[]}};
              if(p_action==='director-final-preview') return {data:{gift:fixture.sampleGift}};
              return {data:await backend(p_action,p_data)};
            }
          };
        }};`,
      }));
      if (role==='public') {
        await page.goto(entry.href + '#/everlasting');
        await page.getByText('One very special surprise is waiting for you.',{exact:true}).waitFor();
        assert.equal(await page.locator('[data-oh-handoff], [data-er-final-handoff]').count(),0);
        assert.match(await page.locator('#ev-entry').getAttribute('href'), /^#\/login\?/);
      } else if (role==='admin') {
        await page.goto(entry.href + '#/everlasting/command');
        await page.getByRole('heading',{name:'Everlasting command'}).waitFor();
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'Director command must fit on a phone');
        await page.getByRole('searchbox',{name:'Search'}).fill('Test red outcome');
        await page.getByRole('button',{name:'Preview',exact:true}).click();
        await page.getByRole('dialog',{name:'Director ending preview'}).waitFor();
        await page.getByRole('heading',{name:'What the equipment logged'}).waitFor();
        await page.getByRole('button',{name:'Play George’s report'}).tap();
        await page.locator('[data-director-caption]').getByText(/Test red outcome.*red actuator once/).waitFor();
        await page.getByRole('button',{name:'Close',exact:true}).click();
        await page.getByRole('link',{name:'Preview final transmission'}).click();
        await page.getByRole('heading',{name:'Final transmission available'}).waitFor();
        await page.getByRole('button',{name:'Open Wyatt’s transmission'}).tap();
        await page.getByLabel('Wyatt’s original recording').waitFor();
        assert.equal(await page.locator('[data-er-final-handoff]').count(), 0, 'Director rehearsal never shows the real handoff');
      } else {
        await page.goto(entry.href + '#/everlasting');
        await page.getByText('Server time synced',{exact:true}).waitFor();
        await page.getByText('One very special surprise is waiting for you.',{exact:true}).waitFor();
        assert.equal(await page.locator('[data-oh-handoff], [data-er-final-handoff]').count(),0);
        await page.goto(entry.href + '#/vault');
        await page.getByRole('heading',{name:'Your anniversary surprise'}).waitFor();
        assert.equal(await page.locator('[data-oh-case-closed]').count(), 0);
        await page.setViewportSize({width:320,height:568});
        await page.goto(entry.href + '?fixture-catchup=1#/cases');
        await page.getByText('OPEN CHAPTER',{exact:false}).last().waitFor();
        assert.equal(await page.locator('a.case:not(.locked)').count(),20,'All twenty riddles can be visited without completed days');
        await page.locator('a.case[href="#/case/20"]').tap();
        await page.getByText('Synthetic personal chapter note.',{exact:true}).waitFor();
        await page.getByRole('heading',{name:'Synthetic first label'}).waitFor();
        await page.getByRole('button',{name:'Play Wyatt’s narration',exact:false}).tap();
        await page.getByRole('button',{name:'Pause Wyatt’s narration',exact:false}).waitFor();
        await page.goto(entry.href + '?fixture-catchup=1#/everlasting/anniversary');
        await page.getByRole('heading',{name:'Finish the Storybook riddles'}).waitFor();
        await page.getByRole('link',{name:'Open the Storybook chapters'}).waitFor();
        assert.equal(await page.locator('[data-er-final-handoff]').count(),0);
        await page.goto(entry.href + '?fixture-bridge=1#/case/20');
        await page.getByText('The last spark is accounted for.',{exact:false}).waitFor();
        await page.getByRole('link',{name:'GO TO THE FINAL STORYBOOK'}).tap();
        await page.getByPlaceholder('Twenty-letter memory phrase').fill('fictional fixture phrase');
        await page.getByRole('button',{name:'UNSEAL THE FINAL VAULT',exact:false}).tap();
        const report=page.locator('[data-oh-handoff="626"]');
        await report.getByRole('heading',{name:'One item not recovered'}).waitFor();
        assert.equal(await report.getByRole('heading').evaluate(el=>el===document.activeElement),true,'Unsealing focuses the next story beat');
        await page.locator('[data-oh-case-closed] [data-premiere-countdown]').waitFor();
        await page.getByRole('link',{name:'Follow File 626 to the premiere',exact:false}).tap();
        await report.getByText('STORYBOOK TRANSFER', {exact:false}).waitFor();
        await page.getByText('Server time synced',{exact:true}).waitFor();
        assert.equal(await page.locator('[data-launch-time]').getAttribute('datetime'),'2026-12-12T03:50:00.000Z');
        assert.equal(await page.locator('#ev-entry').isHidden(),true);
        assert.equal(await page.locator('[data-er-final-handoff]').count(),0);
        assert.doesNotMatch(await page.locator('main').innerText(),/FOR BUNNY ONLY|green envelope/i);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),'Handoff must fit on a 320px phone');
        await page.evaluate(() => {location.hash='#/everlasting/anniversary';});
        await page.getByRole('heading',{name:'Release sealed',exact:true}).waitFor();
        assert.equal(await page.locator('[data-er-final-handoff]').count(),0);
        await page.evaluate(() => {window.fixturePremiereOpen=true;});
        await page.getByRole('link',{name:'Back to the premiere countdown',exact:true}).tap();
        await page.getByRole('link',{name:'Continue to the control room',exact:false}).tap();
        await page.getByRole('main',{name:'Project Everlasting control room'}).waitFor().catch(async error => {
          throw new Error('Page: ' + (await page.locator('body').innerText()).slice(0,500) + '\nScript errors: ' + appErrors.join(', '), { cause: error });

        });
        await page.getByText('FILE 626 / ARCHIVE TRANSFER RECEIVED',{exact:true}).waitFor();
        await page.getByText('ONE ITEM NOT RECOVERED',{exact:true}).waitFor();
        assert.equal(await page.locator('[data-er-final-handoff]').count(),0);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.getByRole('button',{name:'Maintenance drawer'}).click();
        await page.getByRole('button',{name:'Examine the service fastener'}).click();
        await page.getByRole('button',{name:'Signal relay'}).click();
        await page.getByLabel('Relay code').fill('732');
        await page.getByRole('button',{name:'Test relay'}).click();
        await page.getByRole('heading',{name:'Contact relay'}).waitFor();
        await page.goto(entry.href + '#/everlasting/anniversary-finale-preview');
        await page.getByRole('heading',{name:'Access sealed'}).waitFor();
      }
      assert.deepEqual(appErrors,[]);
      await page.close();
    }
    console.log('Normal Pages routes passed for player and Director roles');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}
