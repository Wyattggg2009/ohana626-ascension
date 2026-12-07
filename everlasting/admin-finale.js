// Keep the new finale as the sole signed-in admin workspace.
export function adminFinaleRoute(path,role){
 if(role!=='admin')return path;
 if(path==='/'||path==='/admin'||path==='/dashboard'||path==='/legacy-finale-rehearsal'||/^\/(?:world-editor|director)(?:\/|$)/.test(path))return '/everlasting/command';
 return path;
}
