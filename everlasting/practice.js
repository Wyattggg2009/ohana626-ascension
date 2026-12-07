const relays = [
  { id:'amber', label:'Amber relay', x:-2.8, z:6, color:'#ffd78f', note:'The first rail lights up.' },
  { id:'mint', label:'Mint relay', x:2.8, z:1, color:'#79f9e4', note:'Power reaches the middle of the bridge.' },
  { id:'violet', label:'Violet relay', x:-2.8, z:-5, color:'#b9a0ff', note:'The portal is ready.' }
];

const chimes = [
  { id:'deep', label:'Deep chime', note:'A low note rolls through the cavern.', tone:220, x:-3.4,y:2.15,z:-3, color:'#8d90ff' },
  { id:'middle', label:'Middle chime', note:'Jellyfish drift toward the warm middle note.', tone:330, x:0,y:2.35,z:-8, color:'#f2a1de' },
  { id:'high', label:'High chime', note:'A bright note catches the light in the water.', tone:495, x:3.4,y:2.15,z:-4, color:'#6bf7db' }
];
const skyTargets = [
  { id:'0',label:'The rings',body:'Icy fragments circle the planet. The telescope tracks them as they cross its lens.',
    x:3.6,y:2.15,z:-4,color:'#ffc595',look:'middle' },
  { id:'1',label:'The nebula',body:'Dust and gas glow violet where young stars light the cloud from within.',
    x:-3.8,y:2.15,z:-4,color:'#c2a4ff',look:'high' },
  { id:'2',label:'The moonrise',body:'A tiny moon slips above the ridge. From here, it looks close enough to touch.',
    x:-.5,y:2.65,z:-7,color:'#9ee4ff',look:'low' }
];

const bridge = { location:'bridge', detail:'cinematic', ambience:'bridge' };
export const sceneryPresets = {
  'Bridge':{ ...bridge, mode:'gate' },
  'Portal crossing':{ ...bridge, mode:'crossing' },
  'Valley lookout':{ mode:'horizon', location:'valley', detail:'cinematic', ambience:'valley', light:true },
  'Courtyard':{ mode:'courtyard', detail:'cinematic', ambience:'courtyard' },
  'Tideglass Grotto':{ mode:'courtyard', location:'grotto', detail:'cinematic', ambience:'grotto' },
  'Farline Observatory':{ mode:'courtyard', location:'observatory', detail:'cinematic', ambience:'observatory' }
};

export const practiceScenes = [
  {
    kind:'puzzle', mechanic:'gesture', id:'bridge', title:'Light the bridge', chapter:1, theme:'indigo',
    caption:'Wake the three relays. Use the markers on the bridge or the buttons below.',
    options:relays, world:{ ...sceneryPresets.Bridge, relays }, next_label:'Cross the bridge'
  },
  {
    kind:'story', id:'portal', title:'Through the portal', chapter:2, theme:'cyan', cue:'portal',
    caption:'The gate is open. Start the camera and watch the bridge give way to the valley.',
    beats:['The lookout is just ahead.'], world:sceneryPresets['Portal crossing'], next_label:'Visit the lookout'
  },
  {
    kind:'story', id:'lookout', title:'Send a light', chapter:3, theme:'aurora', cue:'dawn',
    caption:'At the lookout, send a light into the valley and follow it to the sky.',
    world:sceneryPresets['Valley lookout'],
    next_label:'Visit the courtyard'
  },
  {
    kind:'story', id:'courtyard', title:'Explore the courtyard', chapter:4, theme:'amber', cue:'room',
    caption:'Step closer to the lantern or use the button below to inspect it.',
    objects:[{ label:'Lantern', body:'A tiny tide mark on the lantern points to the grotto under the courtyard.' }],
    world:{ ...sceneryPresets.Courtyard, points:[
      { id:'0', x:-1.5, y:2, z:-4, color:'#ffd78f', look:'lamp' }
    ] }, next_label:'Descend to the grotto'
  },
  ...expeditionScenes().map((scene,index)=>({ ...scene, id:index===0?'grotto':'observatory' })),
  {
    kind:'end', title:'Practice complete',
    beats:['Take home the artwork from your last two stops.']
  }
];

export function expeditionScenes(chapter) {
  return [
    {
      kind:'puzzle', mechanic:'sequence', size:3, chapter:chapter ?? 5, theme:'cyan', cue:'room',
      title:'Tideglass Grotto', objective:'Tune the tide chimes',
      caption:'Play the notes that open the path to the observatory.',
      clue:'Start where the tide is deepest, then rise to the surface, and settle halfway down.',
      hints:['Try Deep, then High, then Middle. The labels give you the same clue as the sound.'],
      options:chimes.map(({id,label,note})=>({id,label,note})),
      world:{ ...sceneryPresets['Tideglass Grotto'], points:chimes },
      solution:['deep','high','middle']
    },
    {
      kind:'story', chapter:chapter ?? 6, theme:'indigo', cue:'piano', title:'Farline Observatory',
      caption:'Choose a target and watch the telescope swing into position.',
      objects:skyTargets.map(({label,body})=>({label,body})),
      world:{ ...sceneryPresets['Farline Observatory'], points:skyTargets },
      next_label:chapter === undefined ? 'Finish practice' : 'Return from the observatory'
    }
  ];
}

export function appendExpeditionScenes(scenes) {
  const ending=scenes.at(-1);
  if (ending?.kind!=='end' || !/^([1-9]|10)$/.test(ending.chapter)) {
    throw Error('Load a draft with a valid ending before adding the expedition.');
  }
  if (scenes.some(scene=>scene.section==='Bonus expedition')) {
    throw Error('This draft already has the bonus expedition.');
  }
  const bonus=expeditionScenes(Number(ending.chapter)).map(scene=>({ ...scene, section:'Bonus expedition' }));
  const next=[...scenes.slice(0,-1),...bonus,ending];
  if (next.length>100 || new TextEncoder().encode(JSON.stringify(next)).length>400000) {
    throw Error('The expedition would exceed the draft limit of 100 scenes or 400 KB.');
  }
  return next;
}

export function practiceStartAt(path) {
  if (!path) return 0;
  const id = path === 'expedition' ? 'grotto' : path;
  return practiceScenes.findIndex(scene=>scene.id === id);
}
