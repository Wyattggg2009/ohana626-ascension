import { html, stationHeader } from './ui.js';
import { downloadReport, noticePage } from './event.js';

export function mountMuseum(host,{ request, asset, chapters }) {
  const stop = new AbortController();
  const { signal } = stop;
  let collection;
  let busy = false;
  function render() {
    const { timeline, archive, entries, scenes, evidence, home, collectibles } = collection;
    const date = new Date();
    const year = Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric'}).format(date));
    const until = new Date(Date.UTC(year,8,14,4));
    if (until < date) until.setUTCFullYear(year+1);
    const daysAway = Math.ceil((until-date)/86400000);
    host.innerHTML = `<main class="ev ev-archive">
      ${stationHeader('#/dashboard','Storybook',false)}
      <div class="ev-workspace"><div class="ev-small ev-purple">OHANA–626 / PRIVATE COLLECTION</div><h1>The Memory Archive</h1>${home?.caption ? '<p>'+html(home.caption)+'</p>' : ''}
      <div class="ev-actions"><a class="ev-button ev-primary" href="#/cases">All 20 investigation days ↗</a>
      <a class="ev-button ev-secondary" href="#/board">Recovered evidence ↗</a>
      <a class="ev-button ev-secondary" href="#/final-transmission">Original film ↗</a>
      <button class="ev-button ev-secondary" type="button" data-report>Download investigation report</button></div>
      <p class="ev-command-result" role="status"></p>
      <div class="ev-desk-grid">
        <section class="ev-desk-card"><h2>Replay the finale</h2><ul class="ev-replays">${scenes.filter((scene,i) => i===0 || scene.chapter!==scenes[i-1]?.chapter || ['credits','museum'].includes(scene.kind)).map(scene => `<li><a href="#/everlasting/replay/${scene.position}">${html(scene.title)} ↗</a></li>`).join('')}</ul></section>
        <section class="ev-desk-card"><h2>File 1214</h2>
          ${archive?.letter ? '<p style="white-space:pre-line">' + html(archive.letter) + '</p>' : '<p>' + html(archive?.caption ?? 'Awaiting Director authorization.') + '</p>'}
          ${archive?.audio ? '<button class="ev-text-button" type="button" data-archive-audio>Play private recording ↗</button><audio controls hidden></audio>' : ''}
          ${(archive?.photos ?? []).map(photo => `<figure class="ev-letter"><img data-photo="${html(photo.path)}" alt="${html(photo.alt)}" loading="lazy"><figcaption>${html(photo.alt)}</figcaption></figure>`).join('')}
          ${archive?.unlock ? '<button class="ev-text-button" type="button" data-certificate>Download certificate ↗</button>' : ''}
          ${archive?.envelope ? '<p>' + html(archive.envelope) + '</p>' : ''}
        </section>
        <section class="ev-desk-card"><h2>Memory timeline</h2>
          <ol class="ev-timeline">${(timeline ?? []).map(item => `<li><b>${html(item.date)}</b> ${html(item.label)}</li>`).join('')}</ol>
          <p>Next September 14 · ${daysAway} days</p>
          ${collectibles?.length ? '<p>Recovered fragments · ' + collectibles.map(html).join(' · ') + '</p>' : ''}
          <div class="ev-evidence">${Object.entries(evidence ?? {}).sort(([a],[b]) => Number(a.slice(1))-Number(b.slice(1))).map(([day,stamp]) => `<span>DAY ${html(day.slice(1))} <b>${html(stamp)}</b></span>`).join('')}</div>
        </section>
        <section class="ev-desk-card"><h2>Make more memories</h2>
          <form class="ev-form" data-memory>
            <label for="ev-mem-kind">Type of entry</label><select id="ev-mem-kind" name="kind">
              <option value="memory">Memory</option><option value="favorite">Favorite moment</option>
              <option value="time capsule">Time capsule</option><option value="guestbook">Guestbook</option>
            </select>
            <label for="ev-mem-title">Title</label><input id="ev-mem-title" name="title" maxlength="120" required>
            <label for="ev-mem-body">Message</label><textarea id="ev-mem-body" name="body" maxlength="3000" rows="4" required></textarea>
            <label for="ev-mem-date" hidden>Open on</label><input id="ev-mem-date" name="opens_at" type="date" hidden>
            <button type="submit" class="ev-button ev-primary">Save entry</button>
          </form>
          ${entries.map(entry => `<article class="ev-entry"><small>${html(entry.kind)} ${html(entry.opens_at ?? '')}</small><h3>${html(entry.title)}</h3><p>${html(entry.body ?? 'Sealed until the selected date.')}</p></article>`).join('')}
        </section>
      </div></div></main>`;
    for (const image of host.querySelectorAll('[data-photo]')) {
      asset(image.dataset.photo).then(url => { if (image.isConnected) image.src = url; }).catch(() => {
        if (image.isConnected) image.replaceWith(document.createTextNode(image.alt));
      });
    }
  }
  host.addEventListener('change',event => {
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
      const result = await request('remember',Object.fromEntries(new FormData(event.target)));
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
    if (event.target.closest('[data-certificate]')) downloadReport('ohana-626-certificate.txt',collection.archive.unlock);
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
  request('museum').then(value => {
    if (signal.aborted) return;
    if (!value.scenes) throw Error('Archive sealed.');
    collection = value;
    render();
  }).catch(() => {
    if (!signal.aborted) noticePage(host,'Archive sealed','Complete the final transmission to open the archive.',
      '<a class="ev-button ev-primary" href="#/everlasting/play">Return to the event ↗</a>');
  });
  return () => { stop.abort(); host.querySelector('audio')?.pause(); };
}
