import {
  AdditiveBlending, BufferGeometry, Color, ConeGeometry, DoubleSide, Float32BufferAttribute,
  IcosahedronGeometry, InstancedMesh, Line, LineBasicMaterial, MathUtils, Mesh, MeshBasicMaterial,
  Object3D, PlaneGeometry, Points, ShaderMaterial, Vector3
} from './vendor/three-0.187.js?v=locations';

const smooth = MathUtils.smoothstep;
const near = -13;
const far = -79;
const waterLevel = z => -.18 + (z-near)*.024;

function shore(z) {
  const t = MathUtils.clamp((z-near)/(far-near),0,1);
  return {
    bend: -9 + t*9 + Math.sin(t*7.6)*2.25,
    width: .1 + smooth(t,0,.12)*(1-smooth(t,.82,1))*(3.5+5.8*t)
  };
}

function dryGroundX(x,z) {
  if (z<far || z>near) return x;
  const {bend,width}=shore(z);
  const margin=width*1.23+.3;
  return Math.abs(x-bend)<margin ? bend+margin*(x<bend?-1:1) : x;
}

export function deepenValley(base) {
  return (x,z) => {
    const surface = base(x,z);
    if (z<far || z>near) return surface;
    const {bend,width}=shore(z);
    return MathUtils.lerp(waterLevel(z)-.42,surface,smooth(Math.abs(x-bend)/width,.75,1.29));
  };
}

function seeded(seed) {
  return () => {
    seed=(1664525*seed+1013904223)>>>0;
    return seed/4294967296;
  };
}

function river(parent) {
  const positions=[], uvs=[], indices=[];
  const sections=58;
  for (let i=0;i<=sections;i++) {
    const v=i/sections;
    const z=MathUtils.lerp(near,far,v);
    const {bend,width}=shore(z);
    positions.push(bend-width,waterLevel(z),z,bend+width,waterLevel(z),z);
    uvs.push(0,v,1,v);
    if (i<sections) {
      const n=i*2;
      indices.push(n,n+1,n+2,n+1,n+3,n+2);
    }
  }
  const geometry = new BufferGeometry()
    .setAttribute('position',new Float32BufferAttribute(positions,3))
    .setAttribute('uv',new Float32BufferAttribute(uvs,2))
    .setIndex(indices);
  const uniforms={time:{value:0},light:{value:0}};
  const material=new ShaderMaterial({
    uniforms,side:DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 uvRiver; varying vec3 surface;
      void main(){ uvRiver=uv; surface=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`uniform float time,light; varying vec2 uvRiver; varying vec3 surface;
      void main(){
        vec2 p=surface.xz;
        float ripple=sin(p.y*5.0+p.x*1.7-time*1.6);
        float rippleTwo=sin(p.y*9.0-p.x*2.45+time*1.13);
        float slip=.36*ripple+.17*rippleTwo;
        vec3 water=vec3(.032,.062,.12);
        float mint=exp(-pow(abs((uvRiver.x-.22+.07*sin(uvRiver.y*15.0+time*.17)+slip*.034)*4.0),2.0));
        float lilac=exp(-pow(abs((uvRiver.x-.68-.10*cos(uvRiver.y*13.0)+slip*.06)*4.6),2.0));
        float moon=exp(-pow(abs((uvRiver.x-.58+slip*.08)*7.5),2.0))*smoothstep(.13,.73,uvRiver.y);
        float streaks=.28+.72*pow(.5+.5*rippleTwo,2.5);
        water+=vec3(.055,.26,.21)*mint*streaks + vec3(.20,.11,.32)*lilac*streaks;
        water+=vec3(.68,.42,.16)*moon*streaks*(.67+light*.42);
        float rim=smoothstep(0.0,.078,uvRiver.x)*smoothstep(0.0,.078,1.0-uvRiver.x);
        float ends=smoothstep(0.0,.075,uvRiver.y)*smoothstep(0.0,.11,1.0-uvRiver.y);
        gl_FragColor=vec4(water,rim*ends*.93);
        #include <colorspace_fragment>
      }`
  });
  parent.add(new Mesh(geometry,material));
  return uniforms;
}

function fog(parent) {
  const uniforms={time:{value:0}};
  const geometry=new PlaneGeometry(76,5.2);
  const material=new ShaderMaterial({
    uniforms,side:DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 uvFog; varying float layer;
      void main(){uvFog=uv; layer=modelMatrix[3].z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float time; varying vec2 uvFog; varying float layer;
      void main(){
        float bend=.48 + .11*sin(uvFog.x*12.0+layer*.07-time*.26)+.06*sin(uvFog.x*23.0+time*.13);
        float bank=exp(-pow(abs((uvFog.y-bend)*3.7),2.0));
        float strand=.43+.2*sin(uvFog.x*19.0-layer-time*.32)+.13*cos(uvFog.x*37.0+time*.14);
        float edge=smoothstep(0.0,.16,uvFog.x)*smoothstep(0.0,.14,1.0-uvFog.x);
        gl_FragColor=vec4(.27,.36,.54,bank*strand*edge*.27);
      }`
  });
  for (const [x,y,z] of [[5,1,-23],[-8,2.3,-42],[8,3.4,-60]]) {
    const layer=new Mesh(geometry,material);
    layer.position.set(x,y,z);
    parent.add(layer);
  }
  return uniforms;
}

function meadow(parent,height,low) {
  const random=seeded(8016);
  const geometry=new BufferGeometry().setAttribute('position',new Float32BufferAttribute([
    -.08,0,0,.08,0,0,-.15,.85,.09,
    0,0,-.09,0,0,.08,.18,.64,0,
    -.02,0,-.05,.11,0,-.04,.11,.51,-.17
  ],3));
  const grass=new InstancedMesh(geometry,new MeshBasicMaterial({side:DoubleSide}),low?220:620);
  const petals=new InstancedMesh(new ConeGeometry(.14,.11,5),new MeshBasicMaterial(),low?75:200);
  const transform=new Object3D();
  const colors=['#52695e','#526788','#535c71','#74826a','#344f5f','#697c76'].map(c=>new Color(c));
  const bloom=['#ffcf88','#c1a1e9','#92dbc9','#f1ab8d'].map(c=>new Color(c));
  for (let i=0;i<grass.count;i++) {
    const scatter=(3.0+random()*18)*(i%2===0?-1:1);
    const z=11-random()*29;
    const x=dryGroundX(scatter,z);
    const y=height(x,z);
    const scale=.28+random()*.69;
    transform.position.set(x,y-.06,z);
    transform.rotation.y=random()*Math.PI*2;
    transform.scale.setScalar(scale);
    transform.updateMatrix();
    grass.setMatrixAt(i,transform.matrix);
    grass.setColorAt(i,colors[i%colors.length]);
    if (i<petals.count) {
      transform.position.set(x-.1*scale,y+.60*scale,z+.065);
      transform.scale.setScalar(scale*.72);
      transform.updateMatrix();
      petals.setMatrixAt(i,transform.matrix);
      petals.setColorAt(i,bloom[i%bloom.length]);
    }
  }
  parent.add(grass,petals);
}

function grove(parent,height,low) {
  const random=seeded(7538);
  const tree=new ConeGeometry(1,2.4,6);
  const tops=new InstancedMesh(tree,new MeshBasicMaterial({color:'#243244'}),low?27:56);
  const skirts=new InstancedMesh(tree,new MeshBasicMaterial({color:'#303e4d'}),tops.count);
  const transform=new Object3D();
  for (let i=0;i<tops.count;i++) {
    const scatter=(9+random()*24)*(i%2===0?-1:1);
    const z=-16-random()*48;
    const x=dryGroundX(scatter,z);
    const scale=.45+random()*1.5;
    const y=height(x,z);
    transform.position.set(x,y+scale*2.05,z);
    transform.rotation.y=random()*Math.PI*2;
    transform.scale.set(scale*.75,scale,scale*.75);
    transform.updateMatrix();
    tops.setMatrixAt(i,transform.matrix);
    transform.position.y=y+scale*1.1;
    transform.scale.set(scale,scale*.8,scale);
    transform.updateMatrix();
    skirts.setMatrixAt(i,transform.matrix);
  }
  parent.add(tops,skirts);
}

export function addValleyScenery(parent,height,low) {
  const water=river(parent);
  const mist=fog(parent);
  meadow(parent,height,low);
  grove(parent,height,low);
  return (time,light) => {
    water.time.value=mist.time.value=time;
    water.light.value=light;
  };
}

export function addBridgeScenery(parent) {
  const positions=[];
  for (let i=0;i<18;i++) {
    const z=18-i*2.65;
    for (const side of [-1,1]) {
      positions.push(side*4.32,.18,z,side*3.67,.46,z-.42,side*4.32,.72,z-.8);
    }
  }
  const geometry=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(positions,3));
  const uniforms={time:{value:0}};
  const signal = new Points(geometry,new ShaderMaterial({
    uniforms,blending:AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`uniform float time; varying float shine;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.0);
        shine=.14+.86*pow(.5+.5*sin(position.z*.52+time*2.0),3.0);
        gl_PointSize=clamp(128.0/max(1.0,-view.z),2.0,13.0);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying float shine;
      void main(){
        float a=1.0-smoothstep(.03,.5,distance(gl_PointCoord,vec2(.5)));
        gl_FragColor=vec4(1.0,.74,.46,shine*a);
      }`
  }));
  parent.add(signal);
  return uniforms.time;
}

export const lightFlightDuration = 4.2;

export function addLightFlight(parent,destination,low) {
  const start=new Vector3(.3,.8,5.7);
  const end=destination ?? new Vector3(4,16,-42);
  const motion=(t,point) => {
    point.lerpVectors(start,end,t);
    point.x+=Math.sin(t*Math.PI)*3.5;
    point.y+=Math.sin(t*Math.PI)*3.9;
  };
  const star=new Mesh(new IcosahedronGeometry(.23,1),new MeshBasicMaterial({color:'#fff1be'}));
  const count=22;
  const trailPositions=new Float32BufferAttribute(new Float32Array(count*3),3);
  const tail=new Line(new BufferGeometry().setAttribute('position',trailPositions),
    new LineBasicMaterial({color:'#ffc682',blending:AdditiveBlending,transparent:true,opacity:.85,depthWrite:false}));
  tail.frustumCulled=false;

  const random=seeded(1715);
  const directions=[];
  for (let i=0;i<(low?58:112);i++) {
    const angle=random()*Math.PI*2;
    const speed=.46+random()*.67;
    directions.push(Math.cos(angle)*speed,(random()-.46)*1.9,Math.sin(angle)*speed);
  }
  const uniforms={age:{value:0}};
  const sparks=new Points(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(directions,3)),
    new ShaderMaterial({
      uniforms, blending:AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`uniform float age; varying float twinkle;
        void main(){
          vec3 p=position*sqrt(max(0.0,age))*7.0;
          p.y-=age*age*.5;
          vec4 view=modelViewMatrix*vec4(p,1.0);
          twinkle=(1.0-smoothstep(.15,2.7,age))*(.52+.48*cos(position.x*55.0+age*8.0));
          gl_PointSize=clamp(310.0/max(1.0,-view.z),1.5,8.0);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`varying float twinkle;
        void main(){
          float core=1.0-smoothstep(.03,.5,distance(gl_PointCoord,vec2(.5)));
          gl_FragColor=vec4(1.0,.71,.44,core*twinkle);
        }`
    }));
  sparks.position.copy(end);
  sparks.frustumCulled=false;
  parent.add(star,tail,sparks);
  const point=new Vector3();
  return age => {
    star.visible=tail.visible=age>=0 && age<lightFlightDuration;
    sparks.visible=age>=lightFlightDuration && age<lightFlightDuration+2.7;
    if (star.visible) {
      const progress=smooth(age,.45,lightFlightDuration);
      motion(progress,star.position);
      star.rotation.y=age*3;
      for (let i=0;i<count;i++) {
        motion(Math.max(0,progress-.23*(1-i/(count-1))),point);
        trailPositions.setXYZ(i,point.x,point.y,point.z);
      }
      trailPositions.needsUpdate=true;
      tail.material.opacity=.75*smooth(age,.35,1.1);
    }
    if (sparks.visible) uniforms.age.value=age-lightFlightDuration;
  };
}
