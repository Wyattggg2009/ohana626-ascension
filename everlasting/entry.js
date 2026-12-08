import { easternTime } from './ui.js';

const directorPath = /^(?:\/everlasting\/(?:command|progress|anniversary-preview|anniversary-finale-preview|rehearse(?:\/\d{1,3})?)|\/finale-rehearsal|\/legacy-finale-rehearsal)$/;
const playerPath = /^\/everlasting\/(?:play|anniversary|archive|world|original-film|replay\/\d{1,3})$/;

export function eventRole(path) {
  if (directorPath.test(path)) return 'admin';
  if (playerPath.test(path)) return 'player';
  return null;
}

export function eventSignIn(path) {
  return eventRole(path) ? '#/login?next=' + encodeURIComponent(path) : '#/login';
}

export function eventSignInTarget(path) {
  if (!path.startsWith('/login?')) return null;
  const next=new URLSearchParams(path.slice(7)).get('next');
  return next && eventRole(next) ? next : null;
}

export function premiereAccess(signal) {
  const opens = Date.parse(signal?.premiere_at);
  const server = Date.parse(signal?.server_time);
  if (Number.isFinite(opens) && Number.isFinite(server) && server < opens) {
    return { title:'Premiere starts soon', copy:'The live event is scheduled for ' + easternTime(opens) + '.' };
  }
  if (signal?.on_air === false) {
    return { title:'Premiere on standby', copy:'The Director has not opened the live event yet.' };
  }
  return { title:'Transmission sealed', copy:'Complete Day 20 and unseal the final Storybook to enter when the premiere is open.' };
}
