import { calendar, downloadCertificate, sceneObjects } from './presentation.js';
import { html, stationHeader } from './ui.js';
import { downloadReport, noticePage } from './event.js?v=event-entry-fixes';

export function mountMuseum(host,{ request, asset, chapters }) {
  const stop = new AbortController();
  const { signal } = stop;
  let collection;
  let busy = false;
  let theme = 'moon';
  let bunnyKeys = [];
  let found = 0;
  let bunnyWon = false;
  let hiddenBunny;
  let pings = 0;
  try {
    const saved = localStorage.getItem('everlasting-museum-theme');
    if (['moon','forest','dawn'].includes(saved)) theme = saved;
    bunnyWon = localStorage.getItem('everlasting-bunny-game') === 'true';
  } catch {}
  function render() {
    const { timeline, archive, entries, scenes, evidence, home, collectibles, achievements, eggs } = collection;
    const lookout=scenes.find(scene=>scene.kind==='museum');
    const clock = calendar(collection.counter_since, Date.parse(collection.server_time) || Date.now());
    host.innerHTML = `<main class="ev ev-archive" data-museum-theme="${theme}">
      ${stationHeader('#/dashboard','Storybook',false)}
      <div class="ev-workspace"><div class="ev-small ev-purple">OHANA–626 / PRIVATE COLLECTION</div><h1>${html(home?.title ?? 'The Memory Archive')}</h1>${home?.caption ? '<p>'+html(home.caption)+'</p>' : ''}
      <div class="ev-actions">${home?.world?.points?.length && lookout
        ? `<a class="ev-button ev-primary" href="#/everlasting/replay/${Number(lookout.position)}">Visit the 3D lookout ↗</a>` : ''}
      <a class="ev-button ev-secondary" href="#/cases">All 20 investigation days ↗</a>
      <a class="ev-button ev-secondary" href="#/board">Recovered evidence ↗</a>
      <a class="ev-button ev-secondary" href="#/everlasting/original-film">Original film ↗</a>
      <button class="ev-button ev-secondary" type="button" data-report>Download investigation report</button></div>
      <p class="ev-command-result" role="status"></p>
      ${home?.objects ? sceneObjects(home.objects) : ''}
      <div class="ev-check"><label for="ev-museum-theme">Theme</label> <select id="ev-museum-theme">
        ${[['moon','Moonlight'],['forest','Aurora'],['dawn','Afterglow']].map(([key,label]) => `<option value="${key}" ${key === theme ? 'selected' : ''}>${label}</option>`).join('')}
      </select></div>
      <div class="ev-desk-grid">
        <section class="ev-desk-card"><h2>Replay the finale</h2><ul class="ev-replays">${scenes.filter((scene,i) => i===0 || scene.chapter!==scenes[i-1]?.chapter || ['credits','museum'].includes(scene.kind)).map(scene => `<li><a href="#/everlasting/replay/${scene.position}">${html(scene.title)} ↗</a></li>`).join('')}</ul></section>
        <section class="ev-desk-card"><h2>${html(archive?.title ?? 'Private letter')}</h2>
          ${archive?.letter ? '<p style="white-space:pre-line">' + html(archive.letter) + '</p>' : '<p>' + html(archive?.caption ?? 'Awaiting Director authorization.') + '</p>'}
          ${archive?.audio ? '<button class="ev-text-button" type="button" data-archive-audio>Play private recording ↗</button><audio controls hidden></audio>' : ''}
          ${(archive?.photos ?? []).map(photo => `<figure class="ev-letter"><img data-photo="${html(photo.path)}" alt="${html(photo.alt)}" loading="lazy"><figcaption>${html(photo.alt)}</figcaption></figure>`).join('')}
          ${archive?.unlock ? '<button class="ev-text-button" type="button" data-certificate>Download certificate ↗</button>' : ''}
          ${archive?.envelope ? '<p>' + html(archive.envelope) + '</p>' : ''}
        </section>
        <section class="ev-desk-card"><h2>Memory timeline</h2>
          <ol class="ev-timeline">${(timeline ?? []).map(item => `<li><b>${html(item.date)}</b> ${html(item.label)}</li>`).join('')}</ol>
          ${clock ? `<p class="ev-clock">${clock.elapsed} together · Anniversary in ${clock.until}</p>` : ''}
          ${collection.egg_total ? `<p>Hidden discoveries · ${eggs.length} / ${collection.egg_total}</p>
            ${eggs.length === collection.egg_total ? '<p>Constellation Complete earned.</p>' : ''}` : ''}
          ${achievements?.length ? '<ul>' + achievements.map(item => '<li>' + html(item) + '</li>').join('') + '</ul>' : ''}
          ${collectibles?.length ? '<p>Recovered fragments · ' + collectibles.map(html).join(' · ') + '</p>' : ''}
          <div class="ev-evidence">${Object.entries(evidence ?? {}).sort(([a],[b]) => Number(a.slice(1))-Number(b.slice(1))).map(([day,stamp]) => `<span>DAY ${html(day.slice(1))} <b>${html(stamp)}</b></span>`).join('')}</div>
        </section>
        <section class="ev-desk-card"><h2>Bunny's starlight trail</h2>
          <p>Watch the pawprints, then repeat their order across the sky.</p>
          <button class="ev-button ev-secondary" type="button" data-bunny-start>Start trail</button>
          <p role="status" data-bunny-status>${bunnyWon ? 'Professional Bunny earned.' : ''}</p>
          <div class="ev-bunny-grid">${Array.from({length:8},(_, index) => `<button type="button" data-bunny="${index}" class="ev-option" aria-label="Star ${index + 1}" disabled>✧</button>`).join('')}</div>
        </section>
        <section class="ev-desk-card"><h2>Find Bunny</h2>
          <p>Send a ping to a star. Follow the distance reports until you find Bunny.</p>
          <button class="ev-button ev-secondary" type="button" data-hunt-start>Start search</button>
          <p role="status" data-hunt-status></p>
          <div class="ev-bunny-grid ev-hunt-grid">${Array.from({length:9},(_, index) => `<button type="button" data-hunt="${index}"
            class="ev-option" aria-label="Row ${Math.floor(index/3)+1}, column ${index%3+1}" disabled>·</button>`).join('')}</div>
        </section>
        ${collection.scrapbook?.length ? `<section class="ev-desk-card"><h2>Scrapbook</h2>
          <div class="ev-archive-photos">${collection.scrapbook.map(photo => `<figure><img data-photo="${html(photo.path)}"
            alt="${html(photo.alt)}" loading="lazy"><figcaption>${html(photo.alt)}</figcaption></figure>`).join('')}</div></section>` : ''}
        <section class="ev-desk-card"><h2>Make more memories</h2>
          <form class="ev-form" data-memory>
            <label for="ev-mem-kind">Type of entry</label><select id="ev-mem-kind" name="kind">
              <option value="memory">Memory</option><option value="favorite">Favorite moment</option>
              <option value="time capsule">Time capsule</option><option value="guestbook">Guestbook</option>
            </select>
            <label for="ev-mem-title">Title</label><input id="ev-mem-title" name="title" maxlength="120" required>
            <label for="ev-mem-body">Message</label><textarea id="ev-mem-body" name="body" maxlength="3000" rows="4" required></textarea>
            <label for="ev-mem-date" hidden>Open on</label><input id="ev-mem-date" name="opens_at" type="date" hidden>
            ${collection.achievements ? '<label class="ev-check"><input type="checkbox" name="shared"> Share with the Director</label>' : ''}
            <button type="submit" class="ev-button ev-primary">Save entry</button>
          </form>
          ${entries.map(entry => `<article class="ev-entry"><small>${html(entry.kind)} ${entry.shared ? '· Shared' : ''} ${html(entry.opens_at ?? '')}</small>
            <h3>${html(entry.title)}</h3><p>${html(entry.body ?? 'Sealed until the selected date.')}</p>
            ${entry.asset_path ? `<figure class="ev-letter"><img data-photo="${html(entry.asset_path)}" alt="${html(entry.title)}" loading="lazy"></figure>` : ''}</article>`).join('')}
        </section>
      </div></div></main>`;
    for (const image of host.querySelectorAll('[data-photo]')) {
      asset(image.dataset.photo).then(url => { if (image.isConnected) image.src = url; }).catch(() => {
        if (image.isConnected) image.replaceWith(document.createTextNode(image.alt));
      });
    }
  }
  host.addEventListener('change',event => {
    if (event.target.id === 'ev-museum-theme') {
      theme = event.target.value;
      host.querySelector('.ev-archive').dataset.museumTheme = theme;
      try { localStorage.setItem('everlasting-museum-theme', theme); } catch {}
    }
    if (event.target.id !== 'ev-mem-kind') return;
    const show = event.target.value === 'time capsule';
    const date = host.querySelector('#ev-mem-date');
    date.hidden = !show;
    date.required = show;
    host.querySelector('label[for="ev-mem-date"]').hidden = !show;
  },{ signal });
  host.addEventListener('submit',async event => {
    if (!event.target.matches('[data-memory]')) return;
    event.preventDefault();
    if (busy) return;
    busy = true;
    try {
      const fields = new FormData(event.target);
      const result = await request(fields.has('shared') ? 'shared_entry' : 'remember',Object.fromEntries(fields));
      if (result.rate_limited) throw Error('Wait a moment before adding another entry.');
      if (!signal.aborted) {
        collection = result;
        render();
        host.querySelector('.ev-command-result').textContent = 'Entry saved.';
      }
    } catch (error) {
      if (!signal.aborted) host.querySelector('.ev-command-result').textContent = error.message;
    } finally { busy = false; }
  },{ signal });
  host.addEventListener('click', async event => {
    if (!collection) return;
    if (event.target.closest('[data-report]')) {
      const days = chapters.map((item,index) => (index+1) + ' · ' + item + ' · ' + (collection.evidence?.['d'+(index+1)] ?? ''));
      downloadReport('ohana-626-investigation-report.txt','OHANA-626\nINVESTIGATION COMPLETE\n\n' + days.join('\n') + '\n');
    }
    if (event.target.closest('[data-certificate]')) downloadCertificate(collection.archive.unlock);
    const object = event.target.closest('[data-object]');
    if (object) {
      const detail = host.querySelector('.ev-object-detail');
      if (detail) detail.textContent = collection.home.objects[Number(object.dataset.object)].body;
      host.querySelectorAll('[data-object]').forEach(button => button.setAttribute('aria-pressed',String(object === button)));
    }
    if (event.target.closest('[data-bunny-start]')) {
      bunnyKeys = Array.from({ length:4 }, () => Math.floor(Math.random()*8));
      found = 0;
      host.querySelector('[data-bunny-status]').textContent = 'Trail · ' + bunnyKeys.map(key => key+1).join(' → ');
      host.querySelectorAll('[data-bunny]').forEach(button => { button.disabled = false; button.textContent = '✧'; });
    }
    const star = event.target.closest('[data-bunny]');
    if (star) {
      const status = host.querySelector('[data-bunny-status]');
      if (Number(star.dataset.bunny) !== bunnyKeys[found]) {
        found = 0;
        status.textContent = 'Try this trail again · '+bunnyKeys.map(key => key+1).join(' → ');
        host.querySelectorAll('[data-bunny]').forEach(button => { button.textContent = '✧'; });
      } else {
        star.textContent = '✦';
        found++;
        status.textContent = found + ' / ' + bunnyKeys.length + ' pawprints';
        if (found === bunnyKeys.length) {
          bunnyWon = true;
          status.textContent = 'Professional Bunny earned.';
          try { localStorage.setItem('everlasting-bunny-game','true'); } catch {}
          host.querySelectorAll('[data-bunny]').forEach(button => { button.disabled = true; });
        }
      }
    }
    if (event.target.closest('[data-hunt-start]')) {
      hiddenBunny = Math.floor(Math.random()*9);
      pings = 0;
      host.querySelector('[data-hunt-status]').textContent = 'Choose a star to send your first ping.';
      host.querySelectorAll('[data-hunt]').forEach(button => { button.disabled = false; button.textContent = '·'; });
    }
    const ping = event.target.closest('[data-hunt]');
    if (ping && Number.isInteger(hiddenBunny)) {
      const position = Number(ping.dataset.hunt);
      const distance = Math.abs(position%3-hiddenBunny%3) + Math.abs(Math.floor(position/3)-Math.floor(hiddenBunny/3));
      const status = host.querySelector('[data-hunt-status]');
      pings++;
      ping.disabled = true;
      ping.textContent = distance || '✦';
      if (distance) status.textContent = 'Bunny is ' + distance + (distance === 1 ? ' move' : ' moves') + ' from this star.';
      else {
        status.textContent = 'You found Bunny in ' + pings + (pings === 1 ? ' ping.' : ' pings.');
        host.querySelectorAll('[data-hunt]').forEach(button => { button.disabled = true; });
      }
    }
    if (event.target.closest('[data-archive-audio]')) {
      const audio = host.querySelector('audio');
      try {
        audio.src = await asset(collection.archive.audio);
        if (signal.aborted) return;
        audio.hidden = false;
        await audio.play();
      } catch {
        if (!signal.aborted) host.querySelector('.ev-command-result').textContent = 'Audio playback is unavailable. Read the letter above.';
      }
    }
  },{ signal });
  noticePage(host,'Opening the archive','Checking your completion record.');
  const sealed = () => noticePage(host,'Archive sealed','Complete the final transmission to open the archive.',
    '<a class="ev-button ev-primary" href="#/everlasting/play">Return to the event ↗</a>');
  request('museum').then(value => {
    if (signal.aborted) return;
    if (value?.sealed) { sealed(); return; }
    if (!Array.isArray(value?.scenes)) throw Error('Archive data unavailable.');
    collection = value;
    render();
  }).catch(error => {
    if (signal.aborted) return;
    if (error.code === '42501') sealed();
    else noticePage(host,'Archive unavailable','Could not load the archive. Reopen it from the premiere station after reconnecting.',
      '<a class="ev-button ev-primary" href="#/everlasting">Return to the premiere station ↗</a>');
  });
  return () => { stop.abort(); host.querySelector('audio')?.pause(); };
}
