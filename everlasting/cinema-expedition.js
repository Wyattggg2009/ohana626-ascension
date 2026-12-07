import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, ConeGeometry,
  DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshPhongMaterial, Object3D,
  PlaneGeometry, Points, PointsMaterial, SphereGeometry, TorusGeometry
} from './vendor/three-0.187.js?v=locations';
import { addBackdrop, loadLocationTexture, locationPoints, projectMarkers } from './cinema-location.js?v=locations';
import { expeditionArt } from './expedition-media.js';

const settings = {
  grotto:{ hue:'#45e4dc', stone:'#389197', trim:'#28566a', floor:'slate' },
  observatory:{ hue:'#ffc985', stone:'#a985af', trim:'#534468', floor:'regolith' }
};

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
}

function luminous(geometry,color,opacity=1) {
  return new Mesh(geometry,new MeshBasicMaterial({
    color,opacity,transparent:opacity<1,depthWrite:opacity===1,blending:opacity<1?AdditiveBlending:undefined
  }));
}

function platform(group,theme,location,textureOptions) {
  const floor=new PlaneGeometry(28,44);
  floor.rotateX(-Math.PI/2);
  const stone=new MeshPhongMaterial({ color:theme.stone, shininess:location==='grotto'?28:8 });
  loadLocationTexture(stone,location,theme.floor,{...textureOptions,repeat:5});
  const deck=new Mesh(floor,stone);
  deck.position.set(0,-.1,-10);
  group.add(deck);
  const beam=new BoxGeometry(.18,.3,42);
  const trim=new MeshPhongMaterial({color:theme.trim,shininess:24});
  const edge=new BoxGeometry(.055,.035,40);
  for (const side of [-1,1]) {
    const rail=new Mesh(beam,trim);
    rail.position.set(side*6.8,.1,-10);
    const light=luminous(edge,theme.hue,.67);
    light.position.copy(rail.position).setY(.27);
    group.add(rail,light);
  }
}

function rockGarden(group,location,theme,low) {
  const random=randomSource(location==='grotto'?626:814);
  const transform=new Object3D();
  const count=low?60:120;
  const rocks=new InstancedMesh(new IcosahedronGeometry(1,0),new MeshPhongMaterial({
    color:theme.trim,flatShading:true,shininess:8
  }),count);
  const shapes=new InstancedMesh(new ConeGeometry(1,2,5),new MeshPhongMaterial({
    color:'#ded4ff',emissive:theme.hue,emissiveIntensity:.22,shininess:32,flatShading:true
  }),count);
  const tint=new Color();
  const colors=location==='grotto'?['#53e0d5','#ca87d6','#7d8dff']:['#6e6ca8','#8d72a6','#e7ab93'];
  for (let index=0;index<count;index++) {
    const side=index%2===0?-1:1;
    const x=side*(7.8+random()*5);
    const z=9-random()*44;
    const size=.3+random()*1.5;
    transform.position.set(x,.11,z);
    transform.scale.set(size,size*.65,size);
    transform.rotation.set(.1,random()*Math.PI,.23);
    transform.updateMatrix();
    rocks.setMatrixAt(index,transform.matrix);
    transform.position.set(x+side*.16,size*.78,z);
    transform.scale.set(size*.3,size*.75,size*.3);
    transform.rotation.set((random()-.5)*.8,random()*Math.PI,(random()-.5)*.85);
    transform.updateMatrix();
    shapes.setMatrixAt(index,transform.matrix);
    shapes.setColorAt(index,tint.set(colors[index%colors.length]));
  }
  group.add(rocks,shapes);
}

function drift(group,color,low) {
  const random=randomSource(734);
  const samples=[];
  for (let i=0;i<(low?80:240);i++) samples.push((random()-.5)*45,.7+random()*14,12-random()*65);
  const geometry=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(samples,3));
  const field=new Points(geometry,new PointsMaterial({color,size:low?.19:.13,transparent:true,
    opacity:.75,depthWrite:false,blending:AdditiveBlending}));
  group.add(field);
  return time=>{
    field.position.y=Math.sin(time*.12)*1.3;
    field.rotation.y=Math.sin(time*.068)*.1;
  };
}

function jellyfish(group,color,low) {
  const jelly=[];
  const hood=new SphereGeometry(.74,low?12:22,10,0,Math.PI*2,0,Math.PI*.57);
  const filament=new ConeGeometry(.038,1.6,4);
  for (let index=0;index<(low?4:7);index++) {
    const float=new Group();
    float.add(luminous(hood,color,.52));
    for (let thread=0;thread<6;thread++) {
      const cord=luminous(filament,thread%2?'#a7c6ff':'#ff9fdc',.52);
      const angle=thread*Math.PI/3;
      cord.position.set(Math.cos(angle)*.43,-.62,Math.sin(angle)*.43);
      cord.rotation.z=.1*Math.cos(angle);
      float.add(cord);
    }
    group.add(float);
    jelly.push(float);
  }
  return time=>jelly.forEach((float,index)=>{
    const side=index%2===0?-1:1;
    float.position.set(side*(6.6+index*.66)+Math.cos(time*.23+index)*.8,3.8+index*.52+Math.sin(time*.7+index)*.65,5-index*4.5);
    float.scale.setScalar(.83+.08*Math.sin(time*1.35+index));
  });
}

function taperedTube(top,bottom,height,segments) {
  const vertices=[];
  for (let index=0;index<segments;index++) {
    const a=index*Math.PI*2/segments;
    const b=(index+1)*Math.PI*2/segments;
    const highA=[top*Math.cos(a),height/2,top*Math.sin(a)];
    const lowA=[bottom*Math.cos(a),-height/2,bottom*Math.sin(a)];
    const highB=[top*Math.cos(b),height/2,top*Math.sin(b)];
    const lowB=[bottom*Math.cos(b),-height/2,bottom*Math.sin(b)];
    vertices.push(...lowA,...highA,...highB,...lowA,...highB,...lowB);
  }
  const surface=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(vertices,3));
  surface.computeVertexNormals();
  return surface;
}

function telescope(group,theme) {
  const pedestal=new Mesh(taperedTube(1.2,2,2.3,9),new MeshPhongMaterial({color:'#685b7b',shininess:28}));
  pedestal.position.set(.95,1,-11);
  group.add(pedestal);
  const body=new Group();
  body.position.set(.95,3.2,-11);
  const barrel=new Mesh(taperedTube(.75,1,4.4,16),new MeshPhongMaterial({
    color:'#c9b5d6',side:DoubleSide,shininess:62
  }));
  barrel.rotation.x=Math.PI/2;
  body.add(barrel);
  const lens=luminous(new SphereGeometry(.7,18,10),'#b6a8fa',.54);
  lens.scale.z=.23;
  lens.position.z=-2.2;
  const rim=luminous(new TorusGeometry(.77,.1,8,36),theme.hue);
  rim.position.copy(lens.position);
  const eyepiece=luminous(new TorusGeometry(.92,.11,8,36),'#967fce');
  eyepiece.position.z=2.16;
  const rear=luminous(new SphereGeometry(.86,18,10),'#342959');
  rear.position.z=2.14;
  rear.scale.z=.23;
  body.add(lens,rim,eyepiece,rear);
  group.add(body);
  const dish=[];
  for (let index=0;index<3;index++) {
    const ring=luminous(new TorusGeometry(2+index*.38,.027,6,64),index%2?'#afe5ff':theme.hue,.57);
    ring.position.copy(body.position);
    group.add(ring);
    dish.push(ring);
  }
  return (time,point,reduced)=>{
    const pitch=point?.look==='high'?-.39:point?.look==='low'?-.06:-.22;
    const yaw=point?MathUtils.clamp(point.x*.11,-.63,.63):.12;
    body.rotation.x=reduced?pitch:MathUtils.lerp(body.rotation.x,pitch,.11);
    body.rotation.y=reduced?yaw:MathUtils.lerp(body.rotation.y,yaw,.11);
    lens.material.color.set(point?.color??'#b6a8fa');
    dish.forEach((ring,index)=>ring.rotation.set(index*.62+time*.12,index*.53-time*(.10+index*.025),.43));
  };
}

export const isExpeditionLocation = location => typeof location==='string' && Object.hasOwn(settings,location);

export function buildExpedition(scene,spec,{quality,redraw,markers}) {
  const { location }=spec;
  const theme=settings[location];
  const low=quality==='Low';
  const group=new Group();
  scene.add(group);
  const textures={low,redraw};
  const updateSky=addBackdrop(group,location,expeditionArt[location].image,{...textures,opacity:.97,crop:.45});
  platform(group,theme,location,textures);
  rockGarden(group,location,theme,low);
  const animateDrift=drift(group,theme.hue,low);
  const animateFeature=location==='grotto'?jellyfish(group,theme.hue,low):telescope(group,theme);
  const points=locationPoints(spec);
  const anchors=new Map();
  const stations=[];
  const baseGeometry=taperedTube(.48,.69,1.25,8);
  const cageGeometry=new TorusGeometry(.52,.046,6,24);
  const beaconGeometry=new IcosahedronGeometry(.35,1);
  const material=new MeshPhongMaterial({color:theme.trim,shininess:32});
  for (const [id,point] of points) {
    const anchor=new Object3D();
    anchor.position.set(point.x,point.y+.58,point.z);
    group.add(anchor);
    anchors.set(id,anchor);
    const base=new Mesh(baseGeometry,material);
    base.position.set(point.x,.58,point.z);
    const crystal=luminous(beaconGeometry,point.color,.68);
    crystal.position.set(point.x,point.y-.13,point.z);
    const cage=luminous(cageGeometry,point.color,.62);
    cage.position.copy(crystal.position);
    group.add(base,crystal,cage);
    stations.push({id,crystal,cage});
  }
  if (!stations.length) {
    baseGeometry.dispose();
    cageGeometry.dispose();
    beaconGeometry.dispose();
    material.dispose();
  }
  const update= (active,time,reduced,selected) => {
    const clock=reduced?0:time;
    animateDrift(clock);
    animateFeature(clock,points.get(active),reduced);
    for (const {id,crystal,cage} of stations) {
      const lit=active===id||selected.includes(id);
      crystal.scale.setScalar(lit?1.28:.86);
      crystal.material.opacity=lit?1:.43;
      cage.rotation.set(.85,clock*(lit?1.1:.29),.18);
      cage.material.opacity=lit?.87:.39;
    }
  };
  return { group, points, updateSky, update, updateMarkers:projectMarkers(markers,anchors) };
}
