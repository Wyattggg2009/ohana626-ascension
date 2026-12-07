const directorPath = /^(?:\/everlasting\/(?:command|rehearse(?:\/\d{1,3})?)|\/finale-rehearsal|\/legacy-finale-rehearsal)$/;
const playerPath = /^\/everlasting\/(?:play|archive|world|original-film|replay\/\d{1,3})$/;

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
