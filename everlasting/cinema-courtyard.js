import {
  BoxGeometry, Color, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhongMaterial,
  Object3D, PlaneGeometry, SphereGeometry
} from './vendor/three-0.187.js?v=locations';
import { addBackdrop, loadLocationTexture, locationPoints, projectMarkers } from './cinema-location.js?v=locations';

const concrete='#4c4b62';
const brass='#d0a77e';
const darkMetal='#343642';
const paint='#d5b676';
const nightGlass='#243248';

function block(group, x,y,z, width,height,depth, material) {
  const surface=new Mesh(new BoxGeometry(width,height,depth),material);
  surface.position.set(x,y,z);
  group.add(surface);
  return surface;
}

function markedLot(group) {
  const road=new MeshPhongMaterial({color:'#37384b',flatShading:true,shininess:4});
  const stone=new MeshPhongMaterial({color:concrete,shininess:10});
  const yellow = new MeshBasicMaterial({color:paint});
  block(group,0,-.16,1,47,.3,46,road);
  block(group,-2,.07,-8.85,27,.16,1.2,stone);
  block(group,0,.02,8.2,23,.025,.16,yellow);
  for (let i=0;i<7;i++){
    block(group,-11+i*3.35,.024,10.3,.095,.026,4.35,yellow);
  }
  block(group,-11.4,.03,2,.15,.027,15,yellow);
  block(group,12,.03,2,.15,.027,15,yellow);
  const bollard=new MeshPhongMaterial({color:'#c7a067',shininess:24});
  for (const x of [-8,-5.5,3.6,6.1]) {
    block(group,x,.51,-7.75,.23,.97,.23,bollard);
    block(group,x,.66,-7.75,.252,.11,.252,stone);
  }
}

function building(group,assets) {
  const wall=new MeshPhongMaterial({color:'#bfb2c8',shininess:8});
  loadLocationTexture(wall,'courtyard','masonry',{...assets,repeat:3});
  const steel=new MeshPhongMaterial({color:darkMetal,shininess:23});
  const glass=new MeshPhongMaterial({color:nightGlass,shininess:35});
  block(group,-1,2.5,-13,20,5.0,7.0,wall);
  block(group,-1,5.05,-13,20.35,.29,7.26,steel);
  block(group,-1,4.52,-9.42,20.25,.18,.20,steel);
  block(group,-5.2,1.37,-9.44,1.68,2.75,.12,steel);
  block(group,-5.2,2.05,-9.36,1.38,.54,.046,glass);
  block(group,-4.55,1.26,-9.32,.11,.06,.13,new MeshBasicMaterial({color:brass}));
  block(group,1.8,1.9,-9.45,4.7,2.65,.095,steel);
  for(let i=0;i<9;i++)block(group,1.8,.7+i*.27,-9.38,4.5,.034,.063,glass);
  for (const x of [-8.3,5.8]) {
    block(group,x,3.1,-9.37,1.3,.67,.15,steel);
    block(group,x,3.1,-9.27,1.12,.51,.05,glass);
  }
  for (const x of [-6.2,2.0,7.3]) {
    block(group,x,3.83,-9.38,.32,.23,.61,steel);
    const lamp=block(group,x,3.77,-9.05,.35,.075,.28,new MeshBasicMaterial({color:'#ffe3a1'}));
    lamp.rotation.x=-.15;
  }
}

function container(group) {
  const body=new Group();
  body.position.set(-2.3,0,-4.55);
  body.rotation.y=-.18;
  const green=new MeshPhongMaterial({color:'#4c6757',shininess:23});
  const edge=new MeshPhongMaterial({color:'#677c64',shininess:31});
  const lidMaterial=new MeshPhongMaterial({color:'#202939',shininess:21});
  block(body,0,.77,0,3.15,1.3,1.5,green);
  block(body,0,1.31,0,3.23,.16,1.6,edge);
  block(body,0,.32,.806,2.92,.115,.06,edge);
  for(const x of [-1.19,-.6,0,.6,1.19])block(body,x,.78,.776,.08,.82,.08,edge);
  for(const x of [-1.25,1.25]) {
    block(body,x,.17,-.54,.25,.32,.29,lidMaterial);
    block(body,x,.17,.52,.25,.32,.29,lidMaterial);
  }
  const hinge=new Group();
  hinge.position.set(0,1.42,-.80);
  block(hinge,0,0,.82,3.16,.12,1.63,lidMaterial);
  for(const x of [-.9,0,.9])block(hinge,x,.081,.83,.12,.047,1.44,edge);
  body.add(hinge);
  group.add(body);
  return hinge;
}

function details(group) {
  const steel=new MeshPhongMaterial({color:darkMetal,shininess:18});
  const wood=new MeshPhongMaterial({color:'#7b625b',shininess:7});
  const plaque=new MeshPhongMaterial({color:brass,shininess:27});
  for(const [x,z,stack] of [[-8.4,-6.2,1],[7.15,-6.9,2],[8.27,-6.8,1]]) {
    for(let i=0;i<stack;i++) {
      block(group,x,.34+i*.64,z,.86,.58,.8,wood);
      block(group,x,.34+i*.64,z+.42,.71,.14,.055,steel);
    }
  }
  block(group,3.4,.46,1.2,.14,.92,.14,steel);
  const plate=block(group,3.4,.99,1.2,1.12,.08,.81,plaque);
  plate.rotation.x=.32;
  block(group,3.4,1.055,1.39,.45,.033,.08,steel);
  const beamMaterial=new MeshBasicMaterial({color:'#ffc781',transparent:true,opacity:.05,depthWrite:false,side:DoubleSide});
  const beam=new Mesh(new ConeGeometry(2.1,3.6,22,1,true),beamMaterial);
  beam.position.set(-5.7,1.95,-7.45);
  group.add(beam);
  return beam;
}

export function buildCourtyard(parent,spec,{quality,redraw,markers}) {
  const group=new Group();
  parent.add(group);
  const assets={low:quality==='Low',redraw};
  const updateSky=addBackdrop(group,'courtyard','dusk',{...assets,opacity:.88,crop:.24});
  markedLot(group);
  building(group,assets);
  const lid=container(group);
  const beam=details(group);
  const warm=new Color('#ffbe82'),cool=new Color('#8b9dca');
  const halo=new Mesh(new SphereGeometry(.19,8,6),new MeshBasicMaterial({color:warm,transparent:true,opacity:0}));
  group.add(halo);
  const anchors=new Map();
  const points=locationPoints(spec);
  for(const [id,point] of points) {
    const anchor=new Object3D();
    anchor.position.set(point.x,point.y,point.z);
    group.add(anchor);
    anchors.set(id,anchor);
  }
  return {group,points,updateSky,updateMarkers:projectMarkers(markers,anchors),
    update(active,reduced) {
      const point=points.get(active);
      const inspecting=point?.look==='container';
      if (reduced) lid.rotation.x=inspecting?-.46:0;
      else lid.rotation.x+=( (inspecting?-.46:0)-lid.rotation.x)*.15;
      beam.material.opacity=point?.look==='lamp'?.18:.055;
      halo.material.opacity=point?.look==='plaque'||point?.look==='witness'?.72:0;
      halo.material.color.copy(point?.look==='witness'?cool:warm);
      if(point)halo.position.set(point.x,point.y-.28,point.z);
    }
  };
}
