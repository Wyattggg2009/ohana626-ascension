// Expand only the authorized catalog already returned by the room service.
// Existing record IDs, order, titles, text and finale authorization remain unchanged.
const plans = {
 chronology: [
  ['Fossil scanner','fossil','Restore fossil specimen'],['Medieval forge','forge','Strike anvil'],['Modern delivery station','delivery','Dispatch parcel'],['Future fabricator','fabricator','Start fabrication'],['Temporal anomaly chamber','anomaly','Release anomaly']
 ],
 constellation: [
  ['Solar furnace','solar','Ignite furnace'],['Lunar observatory','lunar','Expose lunar plate'],['Star chart telescope','telescope','Capture star chart'],['Heart resonance chamber','heart','Transmit resonance'],['Bunny habitat','habitat','Open habitat']
 ],
 command: [
  ['Matter summoner','summoner','Summon object'],['Miniaturizer','miniature','Compress matter'],['Cloning chamber','clone','Duplicate object'],['Cryogenic cabinet','freeze','Freeze specimen'],['Translation terminal','translate','Translate signal'],['Royal coronation pedestal','crown','Lower crown'],['Teleport pad','teleport','Transport object'],['Animation workshop','animate','Bring to life'],['Reversal mirror','mirror','Reverse object'],['Celebration cannon','confetti','Fire celebration']
 ],
 portal: [
  ['Moon-base airlock','moon','Cycle airlock'],['Ocean station diving bell','ocean','Open diving bell'],['Castle drawbridge','castle','Lower bridge'],['Forest gateway','forest','Open forest gate'],['Arcade cabinet','arcade','Start attraction'],['Library secret bookshelf','library','Open hidden shelf'],['Kitchen service lift','kitchen','Send order'],['Spaceport shuttle','spaceport','Launch shuttle'],['Garden greenhouse','garden','Open greenhouse'],['Memory vault door','vault','Unlock memory door']
 ]
};
const choices=(group)=>Array.isArray(group?.options)?group.options:[];
export function expandEquipment(config) {
 if(!config || !Array.isArray(config.controls) || !Array.isArray(config.endings))return config;
 const mapping=new Map(), controls=[];
 for(const control of config.controls){
  const plan=plans[control.id],first=choices(control.groups?.[0]);
  // Fail closed to original equipment if an unfamiliar catalog schema appears.
  if(!plan || control.kind!=='selector' || first.length!==plan.length || control.groups.length<2){
   controls.push(control);continue;
  }
  const rows=new Map();
  first.forEach((fixed,i)=>{
   const [label,skin,submit]=plan[i],id=control.id+'-'+(i+1);
   const part={...control,id,label,skin,submit,equipmentFamily:control.id,sourcePanel:control.id,fixedOption:fixed,groups:control.groups.slice(1)};
   rows.set(fixed,part);controls.push(part);
  });
  mapping.set(control.id,rows);
 }
 const endings=config.endings.map(ending=>{
  const c=ending.condition;
  const part=c?.type==='panel'&&Array.isArray(c.value)?mapping.get(c.panel)?.get(c.value[0]):null;
  if(!part || ending.final)return ending;
  return {...ending,originalCondition:c,equipment:part.label,category:part.label,condition:{...c,panel:part.id,value:c.value.slice(1)}};
 });
 return {...config,controls,endings};
}
export const equipmentGlyph = (value='') => {
 const s=String(value).toLowerCase();
 if(s.includes('sun'))return '☀';if(s.includes('moon'))return '☾';if(s.includes('star'))return '✦';if(s.includes('heart'))return '♥';if(s.includes('bunny'))return '♧';
 if(s.includes('letter'))return '✉';if(s.includes('duck'))return '◇';if(s.includes('cake'))return '♨';if(s.includes('crown'))return '♛';if(s.includes('biscuit'))return '◉';
 if(s.includes('tiny'))return '↘';if(s.includes('glow'))return '☼';if(s.includes('talk'))return '◖';if(s.includes('home'))return '↶';if(s.includes('sing'))return '♫';
 if(s.includes('tea'))return '♨';if(s.includes('clock'))return '◷';if(s.includes('cloud'))return '☁';if(s.includes('robot'))return '▣';if(s.includes('narrator'))return '◖';if(s.includes('carrot'))return '▼';
 if(s.includes('birthday'))return '♨';if(s.includes('show')||s.includes('dance'))return '♫';if(s.includes('meeting'))return '☷';if(s.includes('museum'))return '▤';if(s.includes('movie'))return '▣';if(s.includes('picnic'))return '☀';if(s.includes('award'))return '♛';if(s.includes('parade'))return '⚑';
 return '◆';
};
