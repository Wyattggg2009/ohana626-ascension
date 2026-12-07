export const expeditionArt = {
  grotto:{ name:'Tideglass Grotto', image:'reef', alt:'Blue light rays stream through a cavern framed by glowing coral.' },
  observatory:{ name:'Farline Observatory', image:'rings', alt:'A ringed planet rises above misty mountains under a violet sky.' }
};

export function expeditionImage(location, low) {
  if (typeof location !== 'string' || !Object.hasOwn(expeditionArt,location)) return null;
  const name = expeditionArt[location].image + (low ? '-low' : '') + '.webp';
  return new URL('./world-assets/' + location + '/' + name,import.meta.url).href;
}
