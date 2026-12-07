const relays = [
  { id:'amber', label:'Amber relay', x:-2.8, z:6, color:'#ffd78f', note:'The first rail lights up.' },
  { id:'mint', label:'Mint relay', x:2.8, z:1, color:'#79f9e4', note:'Power reaches the middle of the bridge.' },
  { id:'violet', label:'Violet relay', x:-2.8, z:-5, color:'#b9a0ff', note:'The portal is ready.' }
];

const bridge = { location:'bridge', detail:'cinematic', ambience:'bridge' };
export const sceneryPresets = {
  'Bridge':{ ...bridge, mode:'gate' },
  'Portal crossing':{ ...bridge, mode:'crossing' },
  'Valley lookout':{ mode:'horizon', location:'valley', detail:'cinematic', ambience:'valley', light:true },
  'Courtyard':{ mode:'courtyard', detail:'cinematic', ambience:'courtyard' }
};

export const practiceScenes = [
  {
    kind:'puzzle', mechanic:'gesture', title:'Light the bridge', chapter:1, theme:'indigo',
    caption:'Wake the three relays. Use the markers on the bridge or the buttons below.',
    options:relays, world:{ ...sceneryPresets.Bridge, relays }, next_label:'Cross the bridge'
  },
  {
    kind:'story', title:'Through the portal', chapter:2, theme:'cyan', cue:'portal',
    caption:'The gate is open. Start the camera and watch the bridge give way to the valley.',
    beats:['The lookout is just ahead.'], world:sceneryPresets['Portal crossing'], next_label:'Visit the lookout'
  },
  {
    kind:'story', title:'Send a light', chapter:3, theme:'aurora', cue:'dawn',
    caption:'At the lookout, send a light into the valley and follow it to the sky.',
    world:sceneryPresets['Valley lookout'],
    next_label:'Visit the courtyard'
  },
  {
    kind:'story', title:'Explore the courtyard', chapter:4, theme:'amber', cue:'room',
    caption:'Step closer to the lantern or use the button below to inspect it.',
    objects:[{ label:'Lantern', body:'This lantern marks the end of the practice route.' }],
    world:{ ...sceneryPresets.Courtyard, points:[
      { id:'0', x:-1.5, y:2, z:-4, color:'#ffd78f', look:'lamp' }
    ] }, next_label:'Finish practice'
  },
  {
    kind:'end', title:'Practice complete',
    beats:['Your event progress is saved separately. You can run this device check again from the premiere station.']
  }
];
