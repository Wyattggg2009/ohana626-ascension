import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, ConeGeometry,
  DirectionalLight, DoubleSide, Float32BufferAttribute, FogExp2, Group, HemisphereLight,
  IcosahedronGeometry, InstancedMesh, Line, LineBasicMaterial, MathUtils, Mesh, MeshBasicMaterial,
  MeshPhongMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial,
  Scene, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, WebGLRenderer
} from './vendor/three-0.187.js?v=locations';
import { addBridgeScenery, addLightFlight, addValleyScenery, deepenValley, lightFlightDuration } from './cinema-scenery.js?v=locations';
import { buildBridgeLocation } from './cinema-bridge.js?v=locations';
import { buildCourtyard } from './cinema-courtyard.js?v=locations';
import { buildExpedition, isExpeditionLocation } from './cinema-expedition.js';
import { addLookout } from './cinema-lookout.js?v=locations';
import { loadLocationTexture } from './cinema-location.js?v=locations';

const range = MathUtils.lerp;
const limit = MathUtils.clamp;
const ease = (a,b,value) => MathUtils.smoothstep(value,a,b);
const tones = ['#a481fa','#5fffd5','#ffcc91'];
const geometryOf = {
  oval:() => new SphereGeometry(1,12,8),
  stone:() => new IcosahedronGeometry(1,1),
  wedge:() => new ConeGeometry(1,2,4)
};

function seeded(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function lightMesh(color, geom, opacity = 1) {
  return new Mesh(geom,new MeshBasicMaterial({
    color, opacity, transparent:opacity < 1, ...(opacity < 1 ? {blending:AdditiveBlending} : {}),
    depthWrite:opacity === 1
  }));
}

function nightSky(parent) {
  const uniforms = {
    zenith:{ value:new Color('#090a25') },
    horizon:{ value:new Color('#47295f') },
    amber:{ value:new Color('#976647') },
    falloff:{ value:new Vector3(0.22,0.035,-1).normalize() }
  };
  const surface = new Mesh(new SphereGeometry(235,24,16),new ShaderMaterial({
    uniforms, side:DoubleSide, depthWrite:false,
    vertexShader:`varying vec3 sky;
      void main(){ sky = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader:`varying vec3 sky;
      uniform vec3 zenith,horizon,amber,falloff;
      void main(){
        vec3 d = normalize(sky);
        float height = max(0.0,d.y);
        vec3 c = mix(horizon,zenith,smoothstep(0.0,0.53,height));
        c += amber * pow(max(0.0,dot(d,falloff)),18.0) * (1.0-smoothstep(0.0,0.31,height));
        gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
      }`
  }));
  surface.renderOrder = -10;
  parent.add(surface);

  const random = seeded(626);
  for (let tier = 0; tier < 2; tier++) {
    const positions = [];
    for (let n = 0; n < (tier ? 90 : 550); n++) {
      const theta = random()*Math.PI*2;
      const height = 0.03 + 0.96*random();
      const r = Math.sqrt(1-height*height)*180;
      positions.push(Math.cos(theta)*r,height*180,Math.sin(theta)*r);
    }
    const stars = new Points(
      new BufferGeometry().setAttribute('position',new Float32BufferAttribute(positions,3)),
      new PointsMaterial({color:tier ? '#ffdba8' : '#accbff',size:tier ? 0.48 : 0.24,opacity:tier ? 0.92 : 0.65,
        transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false})
    );
    parent.add(stars);
  }
}

function groundHeight(x,z) {
  const bank = ease(1.8,9,Math.abs(x));
  return bank*(0.5+0.8*Math.sin(z*.13+x*.33)+0.65*Math.cos(x*.39-z*.12))
    + Math.sin(z*.26)*0.13 - 0.012*Math.max(0,-z-5);
}

function landscape(height,assets) {
  const group = new Group();
  const random = seeded(721);
  const ground = new PlaneGeometry(144,180,70,65);
  ground.rotateX(-Math.PI/2);
  ground.translate(0,0,-43);
  const p = ground.getAttribute('position');
  const colors = [];
  const near = new Color(assets?'#91aa9b':'#304641');
  const far = new Color(assets?'#6d7596':'#222641');
  const rim = new Color(assets?'#89778b':'#544151');
  for (let i=0; i<p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i,height(x,z));
    const color = near.clone().lerp(far,ease(8,68,-z)).lerp(rim,random()*.34);
    colors.push(color.r,color.g,color.b);
  }
  ground.setAttribute('color', new Float32BufferAttribute(colors,3));
  ground.computeVertexNormals();
  const surface=new MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:7});
  if (assets) loadLocationTexture(surface,'valley','meadow',{...assets,repeat:18});
  group.add(new Mesh(ground,surface));

  const rock = new IcosahedronGeometry(1,0);
  const mistRock = new InstancedMesh(rock,new MeshPhongMaterial({color:'#303752',flatShading:true,shininess:5}),34);
  const shrubs = new InstancedMesh(rock,new MeshPhongMaterial({color:'#424957',flatShading:true,shininess:8}),95);
  const instance = new Object3D();
  for (let i=0; i<mistRock.count; i++) {
    const x = (12+random()*45)*(i%2===0 ? -1 : 1);
    const z = -36-random()*63;
    instance.position.set(x,height(x,z)+2,z);
    instance.scale.set(3+random()*9,2+random()*12,4+random()*8);
    instance.rotation.set(random(),random()*Math.PI,random()*.45);
    instance.updateMatrix();
    mistRock.setMatrixAt(i,instance.matrix);
  }
  for (let i=0; i<shrubs.count; i++) {
    const x=(2.8+random()*17)*(i%2===0 ? -1 : 1);
    const z=7-random()*57;
    instance.position.set(x,height(x,z)+0.06,z);
    instance.scale.set(0.35+random()*.8,0.16+random()*.52,0.25+random()*.8);
    instance.rotation.set(random()*.5,random()*Math.PI,random()*.5);
    instance.updateMatrix();
    shrubs.setMatrixAt(i,instance.matrix);
  }
  group.add(mistRock,shrubs);
  return group;
}

function moon(parent) {
  const center = new Vector3(12,18,-86);
  const globe = new SphereGeometry(9.2,32,20);
  const p = globe.getAttribute('position');
  const colors = [];
  for (let i=0;i<p.count;i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const pattern = Math.sin(x*.76+Math.sin(y*.59+z*.47)*2)*Math.sin(y*.78-x*.21)*0.20;
    const color = new Color('#ffd9ae').lerp(new Color('#a473a5'),limit(.19+pattern+.1*Math.sin(z*2+y)+.10*Math.cos(x*2.5),0,.53));
    colors.push(color.r,color.g,color.b);
  }
  globe.setAttribute('color',new Float32BufferAttribute(colors,3));
  const radial = new ShaderMaterial({
    uniforms:{ tint:{value:new Color('#ffca8e')} }, transparent:true, depthWrite:false, blending:AdditiveBlending,
    vertexShader:`varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 coord; uniform vec3 tint; void main(){float d=distance(coord,vec2(.5))*2.0;
      gl_FragColor=vec4(tint, pow(max(0.0,1.0-d),3.1)*.48);
      #include <colorspace_fragment>
    }`
  });
  const halo = new Mesh(new PlaneGeometry(54,54),radial);
  halo.position.copy(center).add(new Vector3(0,0,-11));
  const disk = new Mesh(globe,new MeshBasicMaterial({vertexColors:true,fog:false}));
  disk.position.copy(center);
  parent.add(halo,disk);
}

function auroras(parent, palette) {
  const ribbons = [];
  for (let i=0;i<4;i++) {
    const geo = new PlaneGeometry(112,17-i,76,8);
    const uniforms = {
      time:{value:0}, index:{value:i}, tint:{value:new Color(palette[i%2])}
    };
    const ribbon = new Mesh(geo,new ShaderMaterial({
      uniforms, transparent:true, depthWrite:false, blending:AdditiveBlending, side:DoubleSide,
      vertexShader:`uniform float time,index;
        varying vec2 coord;
        void main(){
          coord=uv;
          vec3 p=position;
          p.y += 4.0*sin(p.x*.072+index*.94+time*.18) + .8*cos(p.x*.22+time*.31);
          p.z += 8.0*sin(p.x*.061-index*.81+time*.16);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0);
        }`,
      fragmentShader:`uniform float time,index; uniform vec3 tint; varying vec2 coord;
        void main(){
          float x=coord.x,y=coord.y;
          float arc=smoothstep(0.0,.17,x)*(1.0-smoothstep(.83,1.0,x));
          float threads=.48+.26*sin(x*98.0+sin(x*14.0)*4.0+time*.56)+.16*cos(x*177.0-time*.31);
          float curtain=smoothstep(0.0,.21,y)*pow(1.0-y,2.1);
          gl_FragColor=vec4(tint,arc*curtain*threads*.89);
          #include <colorspace_fragment>
        }`
    }));
    ribbon.position.set(-9+i*5,14+i*3.2,-64-i*6);
    ribbon.rotation.z = -0.07 - i*0.038;
    parent.add(ribbon);
    ribbons.push({time:uniforms.time,tint:uniforms.tint,base:uniforms.tint.value.clone()});
  }
  return ribbons;
}

function figures(parent, data, meshes, height=groundHeight) {
  const actors=[];
  for (const actor of (data ?? []).slice(0,4)) {
    const body = new Group();
    const [x,z,yaw] = actor.at;
    body.position.set(x,height(x,z),z);
    body.rotation.y = yaw;
    const batches = new Map();
    for (const part of actor.parts.slice(0,80)) {
      const [shape,color] = part;
      if (!Object.hasOwn(geometryOf,shape)) continue;
      const key=shape+color;
      if (!batches.has(key)) batches.set(key,[]);
      batches.get(key).push(part);
    }
    const transform = new Object3D();
    for (const parts of batches.values()) {
      const [shape,color] = parts[0];
      const mat = new MeshPhongMaterial({color,flatShading:true,shininess:14});
      const mesh = new InstancedMesh(meshes[shape] ??= geometryOf[shape](),mat,parts.length);
      parts.forEach(([, ,position,scale,rotation],i) => {
        transform.position.fromArray(position);
        transform.scale.fromArray(scale);
        transform.rotation.set(...(rotation ?? [0,0,0]));
        transform.updateMatrix();
        mesh.setMatrixAt(i,transform.matrix);
      });
      body.add(mesh);
    }
    parent.add(body);
    actors.push({body,yaw});
  }
  return actors;
}

function trail(parent, marks, height, detailed) {
  if (!marks?.length) return;
  const steps = marks.slice(0,26).map(mark=>mark.slice(0,6));
  const mesh = new SphereGeometry(1,7,5);
  const gold = new MeshBasicMaterial({color:detailed?'#ffffff':'#efb575',transparent:true,opacity:.64,depthWrite:false});
  const path = new InstancedMesh(mesh,gold,steps.reduce((a,b)=>a+b.length,0));
  const transform = new Object3D();
  const stepOf=[];
  let index=0;
  for (const [i, mark] of steps.entries()) {
    const z = 6-i*1.16;
    const x = (i%2 ? .36 : -.36) + Math.sin(i*.2)*.8;
    const angle = i%2 ? .26 : -.26;
    for (const [toeX,toeZ,width,depth] of mark.slice(0,6)) {
      transform.position.set(x+toeX*Math.cos(angle)+toeZ*Math.sin(angle),height(x,z)+.08,z+toeZ*Math.cos(angle)-toeX*Math.sin(angle));
      transform.rotation.y=angle;
      transform.scale.set(width,.025,depth);
      transform.updateMatrix();
      path.setMatrixAt(index++,transform.matrix);
      stepOf.push(i);
    }
  }
  parent.add(path);
  if (!detailed) return;
  const amber=new Color('#ad784d'), bright=new Color('#fff2b6'), glow=new Color();
  let lastTime;
  return age => {
    const time=limit(age,-1,5.3);
    if (lastTime===time) return;
    lastTime=time;
    for (const [i,step] of stepOf.entries()) {
      const delay=step*.11;
      const wave=ease(delay,delay+.25,time)*(1-ease(delay+.3,delay+1.15,time));
      glow.copy(amber).lerp(bright,Math.min(1,wave+.34*ease(3.6,4.7,time)));
      path.setColorAt(i,glow);
    }
    path.instanceColor.needsUpdate=true;
  };
}

function constellation(parent, points) {
  if (!points?.length) return;
  const group = new Group();
  group.position.set(-19,18,-57);
  const star = new IcosahedronGeometry(.14,1);
  const segments = [];
  const lights=[];
  for (const [x,y] of points.slice(0,40)) {
    const dot = lightMesh('#ffe4a6',star);
    dot.position.set(x,y,0);
    group.add(dot);
    lights.push(dot);
    segments.push(x,y,0);
  }
  const chain = new Line(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(segments,3)),
    new LineBasicMaterial({color:'#ffdc9b',transparent:true,opacity:.40,depthWrite:false}));
  group.add(chain);
  parent.add(group);
  return {
    group,
    reveal(progress) {
      let count=Math.ceil(progress*lights.length);
      if (count===lights.length) group.scale.setScalar(1.055);
      chain.geometry.setDrawRange(0,count);
      lights.forEach((light,i)=>{light.visible=i<count;});
    }
  };
}

function fireflies(parent, count) {
  const random=seeded(431);
  const coordinates=[];
  for (let i=0; i<count; i++) coordinates.push((random()-.5)*28,.25+random()*4,9-random()*42);
  const uniforms={time:{value:0}};
  const light = new Points(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(coordinates,3)),
    new ShaderMaterial({
      uniforms, blending:AdditiveBlending, transparent:true, depthWrite:false,
      vertexShader:`uniform float time; varying float blink;
        void main(){ vec3 p=position;
          float phase=p.x*.56+p.z*.83;
          p.x += .7*sin(time*.34+phase);
          p.y += .33*cos(time*.71+phase);
          vec4 view=modelViewMatrix*vec4(p,1.0);
          blink=.25+.75*pow(.5+.5*sin(time*.84+phase),2.0);
          gl_PointSize=clamp(49.0/max(1.0,-view.z),1.5,7.0);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`varying float blink;
        void main(){ float edge=1.0-smoothstep(.1,.50,distance(gl_PointCoord,vec2(.5)));
          gl_FragColor=vec4(1.0,.66,.30,edge*blink*.84);
        }`
    }));
  parent.add(light);
  return uniforms.time;
}

function gate(palette,withDeck=true) {
  const group = new Group();
  const portal = new Group();
  portal.position.set(0,7,-24);
  const rings = palette.map((color,i) => {
    const ring = lightMesh(color,new TorusGeometry(5.4-i*.40,i===0 ? .095 : .053,8,104),i===0 ? .91 : .60);
    ring.rotation.set(i*.28,i*.22,0);
    portal.add(ring);
    return ring;
  });
  const inner = new Mesh(new PlaneGeometry(11,11),new ShaderMaterial({
    uniforms:{ time:{value:0}, charge:{value:1}, tint:{value:new Color(palette[0])}, edge:{value:new Color(palette[1])} },
    transparent:true, blending:AdditiveBlending, depthWrite:false,side:DoubleSide,
    vertexShader:`varying vec2 coord; void main(){coord=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 coord; uniform float time,charge; uniform vec3 tint,edge;
      void main(){
        float r=length(coord); float a=atan(coord.y,coord.x);
        float wave=.5+.5*cos(12.0*r-3.0*a+time*1.6);
        float shape=1.0-smoothstep(.76,.99,r);
        vec3 c=mix(tint,edge,wave);
        gl_FragColor=vec4(c,(shape*(.12+.20*wave)+.37*exp(-19.0*abs(r-.87)))*(.16+.84*charge));
        #include <colorspace_fragment>
      }`
  }));
  inner.position.z=-0.5;
  portal.add(inner);
  group.add(portal);
  const random = seeded(711);
  const shards = new Group();
  const shape = new IcosahedronGeometry(.7,0);
  for (let i=0;i<44;i++) {
    const a=i*.423;
    const r=5.5+random()*6;
    const fragment=lightMesh(palette[i%3],shape,.5+random()*.45);
    fragment.position.set(Math.cos(a)*r,Math.sin(a)*r,random()*8-3);
    fragment.scale.set(.16+random()*.55,.32+random(),.18+random()*.36);
    fragment.rotation.set(a,a*.2,0);
    shards.add(fragment);
  }
  portal.add(shards);
  const floorMaterial = new MeshPhongMaterial({color:'#272d43',flatShading:true,shininess:19});
  const slab = new BoxGeometry(9,.38,2.7);
  for (let i=0;withDeck && i<19;i++) {
    const tile = new Mesh(slab,floorMaterial);
    tile.position.set(0,-0.1,-i*2.85+18);
    group.add(tile);
    if (i%2===0) {
      for (const direction of [-1,1]) {
        const guide = lightMesh(palette[i%3],new BoxGeometry(.055,.043,1.46),.8);
        guide.position.set(direction*4.23,.12,tile.position.z);
        group.add(guide);
      }
    }
  }
  return { group, rings, inner:inner.material.uniforms.time, charge:inner.material.uniforms.charge, shards };
}

const paths = {
  gate:{ from:[-9,6,21],to:[-2,4.8,10],fromAim:[-8,5.7,-21],toAim:[-5,6.2,-23],seconds:15 },
  crossing:{ from:[1.6,4,12],to:[0,7,-24],fromAim:[0,6,-24],toAim:[0,7,-33],seconds:9.6 },
  courtyard:{ from:[8,5.25,20],to:[3.1,3.5,13],fromAim:[-1,2.5,-6.5],toAim:[-1.2,2.3,-6.7],seconds:18 },
  horizon:{ from:[14,8.4,21],to:[4.2,3.6,10.4],fromAim:[0,4.6,-15],toAim:[0,3.6,-9],seconds:18 },
  afterglow:{ from:[-11,5.8,15],to:[-3.4,4.5,11],fromAim:[0,4,-12],toAim:[0,4.6,-15],seconds:21 }
};

export class CinemaWorld {
  constructor(canvas, spec, { quality, reduced, pose, cue, fallback, lightStatus, markers, selected, activeSpot }) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.quality = quality;
    this.mode = spec.mode;
    this.detailed = spec.detail==='cinematic';
    this.cue = cue;
    this.lightStatus = lightStatus;
    this.seconds = pose?.seconds ?? 0;
    this.panAngle = pose?.panAngle ?? 0;
    this.walk = pose?.walk ?? 0;
    this.walkTarget = pose?.walkTarget ?? this.walk;
    this.activeSpot = activeSpot ?? pose?.activeSpot;
    this.focusX = pose?.focusX ?? 0;
    this.focusTarget = pose?.focusTarget ?? this.focusX;
    this.skyTint=new Color();
    this.lookTint=new Color();
    this.repaired = new Set(selected);
    this.selected = selected ?? [];
    this.lightStart = pose?.lightStart;
    if (reduced && Number.isFinite(this.lightStart)) this.lightStart=this.seconds-lightFlightDuration-3;
    this.lightArrived = this.seconds-(this.lightStart??Infinity)>=lightFlightDuration;
    this.lastCue = this.seconds > 0;
    this.paused = true;
    this.lastFrame = 0;
    this.lights = [];
    const antialias = quality==='High'||quality==='Cinematic';
    const context=canvas.getContext('webgl2',{antialias,alpha:false,powerPreference:'low-power'});
    if (!context) throw Error('WebGL 2 unavailable.');
    const renderer = new WebGLRenderer({canvas,context,antialias,powerPreference:'low-power'});
    this.renderer = renderer;
    try {
      renderer.setPixelRatio(quality==='Low' ? .75 : quality==='Cinematic' ? Math.min(devicePixelRatio,1.45) : 1);
      this.scene = new Scene();
      this.scene.fog = new FogExp2('#1b172d',0.013);
      this.camera = new PerspectiveCamera(51,1,.08,420);
      this.scene.add(new HemisphereLight('#d8d7ff','#4b3044',2.0));
      const amber = new DirectionalLight('#ffd2a3',3.5);
      amber.position.set(9,7,4);
      const lavender = new DirectionalLight('#aa91ff',1.6);
      lavender.position.set(-5,9,-9);
      this.scene.add(amber,lavender);
      nightSky(this.scene);

      const palette = [...tones];
      (spec.colors ?? []).slice(0,3).forEach((color,i)=>{ if (/^#[\da-f]{6}$/i.test(color)) palette[i]=color; });
      const redraw=()=>this.draw();
      if (['gate','crossing'].includes(this.mode)) {
        const playableDeck=spec.location==='bridge';
        this.portal = gate(palette,!playableDeck);
        if (playableDeck) this.bridge=buildBridgeLocation(this.portal.group,spec,quality,markers,redraw);
        if (this.detailed) this.bridgeTime=addBridgeScenery(this.portal.group);
        this.scene.add(this.portal.group);
      }
      this.bridgeCharge=this.repairable?this.repaired.size/this.bridge.relays.size:1;
      if (this.mode==='courtyard') {
        if (isExpeditionLocation(spec.location)) {
          this.expedition=buildExpedition(this.scene,spec,{quality,redraw,markers});
        } else {
          this.courtyard=buildCourtyard(this.scene,spec,{quality,redraw,markers});
        }
        this.actors=figures(this.location.group,spec.figures,{},()=>0);
      } else if (this.mode !== 'gate') {
        const height=this.detailed?deepenValley(groundHeight):groundHeight;
        const assets=spec.location==='valley'?{low:quality==='Low',redraw}:null;
        const hillside = landscape(height,assets);
        if (this.detailed) this.scenery=addValleyScenery(hillside,height,quality==='Low');
        this.auroras = auroras(hillside,palette);
        this.fireflies = fireflies(hillside,quality==='Low' ? 48 : 94);
        moon(hillside);
        this.actors=figures(hillside,spec.figures,{});
        this.animateTrail=trail(hillside,spec.trail,height,this.detailed);
        this.constellation = constellation(hillside,spec.constellation);
        if (assets) this.lookout=addLookout(hillside,spec,{height,quality,redraw,markers});
        if (this.detailed && spec.light) this.flight=addLightFlight(hillside,this.constellation?.group.position,quality==='Low');
        this.scene.add(hillside);
        this.hillside = hillside;
      }
      this.resize = new ResizeObserver(() => this.draw());
      this.resize.observe(canvas.parentElement);
      this.events = new AbortController();
      canvas.addEventListener('webglcontextlost',event=>{ event.preventDefault(); fallback(); },{signal:this.events.signal});
      this.draw();
    } catch (error) {
      this.destroy();
      throw error;
    }
  }
  get repairable() { return Boolean(this.bridge?.relays.size); }
  get location() { return this.expedition ?? this.courtyard ?? this.lookout; }
  get explorable() { return this.repairable || Boolean(this.location?.points.size); }
  pose() {
    return {seconds:this.seconds,panAngle:this.panAngle,lightStart:this.lightStart,
      walk:this.walk,walkTarget:this.walkTarget,activeSpot:this.activeSpot,focusX:this.focusX,focusTarget:this.focusTarget};
  }
  pause(value) {
    if (this.paused === value) return;
    this.paused=value;
    this.lastFrame=0;
    cancelAnimationFrame(this.frame);
    if (!value && !this.reduced) this.frame=requestAnimationFrame(now=>this.tick(now));
  }
  tick(now) {
    if (this.paused||!this.renderer) return;
    if (!this.lastFrame) this.lastFrame=now;
    if (now-this.lastFrame>= (this.quality==='Low' ? 32 : 15)) {
      const elapsed=(now-this.lastFrame)/1000;
      this.seconds += Math.min(.25,elapsed);
      this.lastFrame=now;
      const pace=1-Math.exp(-7.5*elapsed);
      this.walk=Math.abs(this.walkTarget-this.walk)<.035?this.walkTarget:range(this.walk,this.walkTarget,pace);
      this.focusX=Math.abs(this.focusTarget-this.focusX)<.035?this.focusTarget:range(this.focusX,this.focusTarget,pace);
      this.draw();
    }
    this.frame=requestAnimationFrame(next=>this.tick(next));
  }
  pan(delta) {
    this.panAngle=limit(this.panAngle+delta,-1,1);
    this.draw();
  }
  center() {
    this.panAngle=0;
    this.draw();
  }
  step(delta) {
    this.aimWalk(this.walkTarget+delta);
  }
  aimWalk(distance) {
    this.walkTarget=limit(distance,0,this.repairable?22:13);
    if (this.reduced) this.walk=this.walkTarget;
    this.draw();
  }
  selectStations(selected) {
    this.selected=selected;
    if (this.expedition) this.draw();
  }
  repairRelay(id) {
    const relay=this.bridge?.relays.get(id);
    if (!relay) return;
    this.repaired.add(id);
    this.aimWalk(16-relay.z-5.5);
  }
  focusSpot(id) {
    if (!this.location) return;
    const point=this.location.points.get(id);
    this.activeSpot=point?id:undefined;
    this.focusTarget=point?point.x*.72:0;
    if (this.reduced) this.focusX=this.focusTarget;
    if (point) this.aimWalk(limit(16-point.z-7,0,9));
    else this.draw();
  }
  release() {
    if (this.paused && !this.reduced) return;
    if (this.flight) {
      if (this.seconds-(this.lightStart??-Infinity)<lightFlightDuration) return;
      this.lightStart=this.reduced ? this.seconds-lightFlightDuration-3 : this.seconds;
      this.lightArrived=false;
      this.lightStatus?.('released');
      this.cue('soft');
      this.draw();
      return;
    }
    const star=lightMesh('#ffd791',new IcosahedronGeometry(.23,1));
    this.scene.add(star);
    this.lights.push({ star, start:this.reduced ? this.seconds-3 : this.seconds, phase:this.lights.length*.65 });
    if (this.lights.length>6) this.removeLight(this.lights.shift());
    this.constellation?.group.scale.setScalar(1.055);
    this.draw();
  }
  removeLight({star}) {
    star.removeFromParent();
    star.geometry.dispose();
    star.material.dispose();
  }
  draw() {
    if (!this.renderer) return;
    const width=this.canvas.clientWidth, height=this.canvas.clientHeight;
    if (!(width>0&&height>0)) return;
    if (width!==this.width||height!==this.height) {
      this.width=width;
      this.height=height;
      this.renderer.setSize(width,height,false);
      this.camera.aspect=width/height;
      this.camera.updateProjectionMatrix();
    }
    const emerged = this.mode==='crossing' && (this.reduced||this.seconds>7.2);
    const mode = emerged ? 'horizon' : this.mode;
    const path = paths[mode];
    const time = emerged ? this.seconds-7.2 : this.seconds;
    const progress = this.reduced ? 1 : ease(0,path.seconds,time);
    const point = axis => range(path.from[axis],path.to[axis],progress);
    const aim = axis => range(path.fromAim[axis],path.toAim[axis],progress);
    if (this.explorable) {
      const z=16-this.walk;
      this.camera.position.set((this.courtyard?1.4:0)+this.panAngle*2.4,4.2,z);
      this.camera.lookAt(this.focusX+this.panAngle*7,this.repairable?3.3:2.35,z-22);
    } else {
      this.camera.position.set(point(0)+this.panAngle*4,point(1),point(2)+Math.abs(this.panAngle));
      this.camera.lookAt(aim(0)+this.panAngle*7,aim(1),aim(2));
    }
    if (this.courtyard) {
      this.courtyard.updateSky(this.camera,this.panAngle);
      this.courtyard.update(this.activeSpot,this.reduced);
    }
    this.expedition?.updateSky(this.camera,this.panAngle);
    this.expedition?.update(this.activeSpot,this.seconds,this.reduced,this.selected);
    this.lookout?.update(this.activeSpot,this.seconds,this.reduced);
    if (this.bridge) {
      const charge=this.repairable?this.repaired.size/this.bridge.relays.size:1;
      if (!this.paused || this.reduced) this.bridgeCharge=range(this.bridgeCharge,charge,this.reduced?1:.16);
      this.portal.charge.value=this.bridgeCharge;
      if (!emerged) this.bridge.updateSky(this.camera,this.panAngle);
      this.bridge.railLights(this.bridgeCharge,this.seconds,this.reduced||this.paused);
      for (const [id,relay] of this.bridge.relays) relay.update(this.repaired.has(id),this.seconds,this.reduced);
    }
    if (this.portal) {
      this.portal.group.visible=!emerged;
      this.portal.inner.value=this.seconds;
      if (this.bridgeTime) this.bridgeTime.value=this.seconds;
      this.portal.rings.forEach((ring,index)=>{
        ring.rotation.y=index*.19+Math.sin(this.seconds*.29+index)*.22;
        ring.rotation.x=Math.sin(this.seconds*.24+index)*.19;
        ring.rotation.z=this.seconds*.19*(index%2===0?1:-1);
        ring.material.opacity=(index===0?.91:.60)*(.27+.73*this.bridgeCharge);
      });
      this.portal.shards.rotation.z=this.seconds*.11;
    }
    if (this.hillside) this.hillside.visible=this.mode!=='crossing'||emerged;
    const highlight=this.lookout?.points.get(this.activeSpot)?.color;
    if (highlight) this.lookTint.set(highlight);
    this.auroras?.forEach(({time,tint,base},index)=>{
      time.value=this.seconds;
      this.skyTint.copy(base);
      if (highlight) this.skyTint.lerp(this.lookTint,index%2===0?.75:.49);
      tint.value.lerp(this.skyTint,this.reduced?1:.08);
    });
    if (this.fireflies) this.fireflies.value=this.seconds;
    const lightAge=this.seconds-(this.lightStart??Infinity);
    const glow=ease(lightFlightDuration-.5,lightFlightDuration+.5,lightAge);
    if (this.detailed && !this.reduced) {
      const glance=ease(.5,2,lightAge)*(1-ease(4.6,6.4,lightAge));
      this.actors?.forEach(({body,yaw},i)=>{
        body.scale.y=1+.011*Math.sin(this.seconds*1.7+i*.9);
        body.rotation.y=yaw+(i%2===0?1:-1)*glance*.13;
      });
    }
    this.scenery?.(this.seconds,glow);
    this.animateTrail?.(lightAge);
    this.flight?.(lightAge);
    if (this.flight) this.constellation?.reveal(ease(lightFlightDuration,lightFlightDuration+1.1,lightAge));
    if (!this.lightArrived && lightAge>=lightFlightDuration) {
      this.lightArrived=true;
      this.cue('starlight');
      this.lightStatus?.('arrived');
    }
    if (this.mode==='crossing' && !this.reduced) {
      const glow=ease(5.5,7.2,this.seconds)*(1-ease(7.2,9.8,this.seconds));
      this.canvas.parentElement.style.setProperty('--world-glow',glow*.77);
    }
    for (const item of this.lights) {
      const t=limit((this.seconds-item.start)/5,0,1);
      item.star.position.set(Math.sin(t*3+item.phase)*(1.1+t*2),.7+t*t*8,6-t*24);
      item.star.scale.setScalar(1+t*.85);
      item.star.rotation.y=t*4;
    }
    if (!this.paused && !this.flight && !this.lastCue && this.seconds>(this.mode==='crossing' ? 6.5 : 2.4)) {
      this.lastCue=true;
      this.cue(this.mode==='crossing' ? 'swell' : 'starlight');
    }
    this.renderer.render(this.scene,this.camera);
    if (this.repairable) this.bridge.updateMarkers(this.camera);
    this.location?.updateMarkers(this.camera);
  }
  destroy() {
    if (!this.renderer) return;
    cancelAnimationFrame(this.frame);
    this.events?.abort();
    this.resize?.disconnect();
    const allocations=new Set();
    this.scene?.traverse(part=>{
      if (part.geometry) allocations.add(part.geometry);
      if (part.material) {
        if (part.material.map) allocations.add(part.material.map);
        allocations.add(part.material);
      }
    });
    allocations.forEach(item=>item.dispose());
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer=null;
  }
}
