const assetTypes = {
  mp3:'audio/mpeg', m4a:'audio/mp4', wav:'audio/wav', ogg:'audio/ogg',
  jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp'
};
const validPath = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*[.](mp3|m4a|wav|ogg|jpg|jpeg|png|webp)$/;
const validFolder = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;
const maxFileSize = 25_000_000;
export const acceptedMedia = Object.values(assetTypes).join(',');

export function uploadPlan(files, destination) {
  destination = destination.trim();
  if (!files.length) throw Error('Choose at least one audio or image file.');
  const exact = files.length === 1 && validPath.test(destination);
  const folder = destination.replace(/\/$/,'');
  if (!exact && !validFolder.test(folder)) {
    throw Error('Enter a folder such as narration/ or the full path for a single file.');
  }
  const paths = new Set();
  return files.map(file => {
    const filename = file.name.replace(/^(.+)\.(\w+)$/, (_, stem, extension) =>
      stem.replace(/[^a-z0-9_-]/gi,'-') + '.' + extension.toLowerCase());
    const path = exact ? destination : folder + '/' + filename;
    if (!validPath.test(path) || path.length > 240) throw Error('Use a supported audio or image path for ' + file.name + '.');
    if (!file.size || file.size > maxFileSize) throw Error(file.name + ' must be between 1 byte and 25 MB.');
    if (paths.has(path)) throw Error('More than one file maps to ' + path + '. Rename a file before uploading.');
    paths.add(path);
    return { path, file, type:assetTypes[path.split('.').at(-1)] };
  });
}

export function draftMedia(scenes) {
  const references = new Map();
  for (const [index,scene] of scenes.entries()) {
    const photos = Array.isArray(scene?.photos) ? scene.photos.map(photo => photo?.path) : [];
    for (const path of [scene?.art,scene?.audio,...photos]) {
      if (typeof path !== 'string' || !path) continue;
      if (!references.has(path)) references.set(path,new Set());
      references.get(path).add(index+1);
    }
  }
  return Array.from(references,([path,positions])=>({ path, positions:[...positions] }));
}

export async function checkPrivateMedia(bucket, paths, request, signal) {
  const results = new Map();
  for (let i = 0; i < paths.length && !signal.aborted; i += 25) {
    const batch = paths.slice(i,i+25);
    const { data,error } = await bucket.createSignedUrls(batch,60);
    if (error || !Array.isArray(data)) {
      batch.forEach(path => results.set(path,'Could not verify'));
      continue;
    }
    const signed = new Map(data.map(item => [item.path,item.signedUrl]));
    for (const path of batch) {
      if (signal.aborted) break;
      let status = signed.get(path) ? 'Available' : 'Unavailable';
      // Existing releases may have WebP artwork saved in the database instead of Storage.
      if (status === 'Unavailable' && path.endsWith('.webp')) {
        try {
          const artwork = await request('artwork',{ path });
          if (artwork?.content) status = 'Available';
          else if (artwork?.rate_limited) status = 'Could not verify';
        } catch {
          status = 'Could not verify';
        }
      }
      results.set(path,status);
    }
  }
  return results;
}
