import { easternTime, launchDefault } from './ui.js?v=premiere-night2-riddles';

export function countdownMarkup() {
  return `<section class="ev-countdown" data-premiere-countdown aria-label="Premiere countdown">
          <div class="ev-count-heading"><span class="ev-light"></span><span data-count-state>Premiere countdown</span><span class="ev-count-line"></span></div>
          <div class="ev-digits" role="timer">${['Days', 'Hours', 'Minutes', 'Seconds'].map((label,index) => `<div><strong data-remaining="${index}">––</strong><small>${label}</small></div>`).join('')}</div>
          <div class="ev-count-sweep" aria-hidden="true"></div>
          <p class="ev-launch-time"><time data-launch-time></time><span data-count-source></span></p>
        </section>`;
}

export function mountCountdown(panel,getStatus,onSignal) {
  const countdown = [...panel.querySelectorAll('[data-remaining]')];
  const launchTime = panel.querySelector('[data-launch-time]');
  const countState = panel.querySelector('[data-count-state]');
  const countSource = panel.querySelector('[data-count-source]');
  let target = Date.parse(launchDefault);
  let offset = Date.now() - performance.now();
  let onAir = false;
  let live = true;
  let syncing = false;
  const setLaunch = () => {
    launchTime.dateTime = new Date(target).toISOString();
    launchTime.textContent = easternTime(target);
  };
  const tick = () => {
    const remaining = Math.max(0,target - performance.now() - offset);
    const seconds = Math.ceil(remaining/1000);
    const units = [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
    countdown.forEach((cell,index)=>{
      const digits = String(units[index]).padStart(2,'0');
      if (cell.textContent !== digits) cell.textContent = digits;
    });
    const phase = onAir ? 'live' : seconds ? 'counting' : 'standby';
    if (panel.dataset.phase !== phase) {
      panel.dataset.phase = phase;
      countState.textContent = onAir ? 'Transmission live' : seconds ? 'Premiere countdown' : 'Awaiting premiere authorization';
    }
    panel.style.setProperty('--count-progress',remaining ? (1-remaining%60000/60000) : 1);
  };
  async function sync() {
    if (syncing) return;
    syncing = true;
    try {
      const requestedAt = performance.now();
      const state = await getStatus();
      if (!live) return;
      const server = Date.parse(state.server_time);
      const scheduled = Date.parse(state.premiere_at);
      if (!Number.isFinite(server) || !Number.isFinite(scheduled)) throw Error('Invalid premiere signal');
      offset = server - (requestedAt + performance.now())/2;
      target = scheduled;
      onAir = state.on_air === true;
      setLaunch();
      countSource.textContent = 'Server time synced';
      onSignal?.(onAir);
      tick();
    } catch {
      if (live) {
        countSource.textContent = 'Premiere signal unavailable';
        onSignal?.(null);
      }
    } finally {
      syncing = false;
    }
  }
  setLaunch();
  tick();
  sync();
  const clock = setInterval(tick,250);
  const timer = setInterval(sync,30000);
  return () => {
    live = false;
    clearInterval(clock);
    clearInterval(timer);
  };
}

 // The new anniversary vault has a fixed release time, independent of retired live-event controls.
 export async function anniversarySignal(getStatus){
   const state=await getStatus();
   const now=Date.parse(state?.server_time);
   if(!Number.isFinite(now))throw Error('Server time unavailable');
   return {server_time:new Date(now).toISOString(),premiere_at:launchDefault,on_air:now>=Date.parse(launchDefault)};
 }
