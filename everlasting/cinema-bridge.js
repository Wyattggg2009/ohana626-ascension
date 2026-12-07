import {
  BoxGeometry, Color, ConeGeometry, Group, IcosahedronGeometry, InstancedMesh,
  MathUtils, Mesh, MeshBasicMaterial, MeshPhongMaterial, Object3D, PlaneGeometry, TorusGeometry
} from './vendor/three-0.187.js?v=locations';
import { addBackdrop, loadLocationTexture, projectMarkers } from './cinema-location.js?v=locations';

function buildDeck(parent,quality,redraw) {
  const count=19;
  const block=new BoxGeometry(1,1,1);
  const frame=new InstancedMesh(block,new MeshPhongMaterial({color:'#202939',shininess:33}),count*5);
  const trim=new InstancedMesh(block,new MeshPhongMaterial({color:'#687489',shininess:29}),count*6);
  const deckMaterial=new MeshPhongMaterial({color:'#a6b8cb',shininess:25});
  const deckSurface=new PlaneGeometry(8.65,2.7);
  deckSurface.rotateX(-Math.PI/2);
  const tiles=new InstancedMesh(deckSurface,deckMaterial,count);
  const markers=new InstancedMesh(block,new MeshBasicMaterial({color:'#ffffff'}),count*4);
  const transform=new Object3D();
  const set=(mesh,index,x,y,z,w,h,d,pitch=0,roll=0)=>{
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(pitch,0,roll);
    transform.updateMatrix();
    mesh.setMatrixAt(index,transform.matrix);
  };
  const lighting=[];
  for(let i=0;i<count;i++){
    const z=18-i*2.85;
    set(tiles,i,0,.071,z,1,1,1);
    set(frame,i*5,0,-.154,z,9,.44,2.77);
    for (const [j,side] of [-1,1].entries()) {
      set(frame,i*5+1+j,side*3.57,-.69,z,1.12,.58,2.32,0,side*.26);
      set(frame,i*5+3+j,side*3.21,-.81,z,1.35,.34,.45,0,-side*.48);
      set(trim,i*6+j*3,side*4.37,.21,z,.16,.48,.19);
      set(trim,i*6+j*3+1,side*4.36,.44,z,.14,.13,2.64);
      set(trim,i*6+j*3+2,side*4.21,.053,z,.14,.095,2.56);
      set(markers,i*4+j*2,side*4.18,.126,z,.077,.036,1.64);
      set(markers,i*4+j*2+1,side*3.78,.095,z+.88,.25,.03,.075);
      lighting.push(i,i);
    }
  }
  parent.add(frame,tiles,trim,markers);
  const assets={low:quality==='Low',redraw};
  loadLocationTexture(deckMaterial,'bridge','deck',assets);
  const updateSky=addBackdrop(parent,'bridge','nebula',assets);
  const amber=new Color('#ffc579'),mint=new Color('#9ffff0'), off=new Color('#344258'), paint=new Color();
  let previous=-1;
  const railLights=(power,seconds,idle)=>{
    const level=MathUtils.clamp(power,0,1);
    if (idle && previous===level) return;
    previous=level;
    for (const [i,segment] of lighting.entries()) {
      const end=segment/count*.84;
      const lit=MathUtils.smoothstep(level-end,0,.16);
      const ripple=idle ? .76 : .76+.24*Math.sin(segment*.77-seconds*3.1);
      paint.copy(off).lerp(i%4===0?mint:amber,lit*ripple);
      markers.setColorAt(i,paint);
    }
    markers.instanceColor.needsUpdate=true;
  };
  return {railLights,updateSky};
}

function relay(parent,spec) {
  const station=new Group();
  station.position.set(spec.x,.06,spec.z);
  const shell=new MeshPhongMaterial({color:'#35465d',shininess:52,flatShading:true});
  const plate=new Mesh(new BoxGeometry(1.16,.2,1.23),shell);
  const pillar=new Mesh(new ConeGeometry(.44,1,6),shell);
  pillar.position.y=.62;
  const collar=new Mesh(new TorusGeometry(.34,.063,7,28),shell);
  collar.position.y=1.03;
  collar.rotation.x=Math.PI/2;
  const tint = new Color(spec.color);
  const inactive=new Color('#52678a');
  const light=new MeshBasicMaterial({color:inactive});
  const ring=new Mesh(new TorusGeometry(.30,.045,6,28),light);
  ring.position.y=1.07;
  ring.rotation.x=Math.PI/2;
  const core=new Mesh(new IcosahedronGeometry(.23,1),new MeshBasicMaterial({color:inactive}));
  core.position.y=1.38;
  const anchor=new Object3D();
  anchor.position.y=2.05;
  station.add(plate,pillar,collar,ring,core,anchor);
  parent.add(station);
  return {
    id:spec.id,
    z:spec.z,
    anchor,
    update(active,time,reduced) {
      light.color.copy(active?tint:inactive);
      core.material.color.copy(active?tint:inactive);
      const hover=active&&!reduced?.085*Math.sin(time*2.75+spec.z):0;
      core.position.y=(active?1.55:1.31)+hover;
      core.scale.setScalar(active?1.37:.73);
      core.rotation.y=reduced?.28:time*.96;
    }
  };
}

export function buildBridgeLocation(parent,spec,quality,markers,redraw) {
  const deck=buildDeck(parent,quality,redraw);
  const relays=new Map();
  for (const record of (Array.isArray(spec.relays)?spec.relays:[]).slice(0,6)) {
    if (typeof record?.id!=='string' || !Number.isFinite(record.x) || !Number.isFinite(record.z)
      || typeof record.color!=='string' || !/^#[\da-f]{6}$/i.test(record.color)) continue;
    const data={id:record.id,color:record.color,x:MathUtils.clamp(record.x,-4,4),z:MathUtils.clamp(record.z,-20,10)};
    relays.set(data.id,relay(parent,data));
  }
  const anchors=new Map([...relays].map(([id,record])=>[id,record.anchor]));
  return {...deck,relays,updateMarkers:projectMarkers(markers,anchors)};
}
