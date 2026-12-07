import {
  DoubleSide, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping,
  SRGBColorSpace, TextureLoader, Vector3
} from './vendor/three-0.187.js?v=locations';

const loader=new TextureLoader();

export function loadLocationTexture(material,folder,name,{low,redraw,repeat=1,onLoad}={}) {
  const filename=name+(low?'-low':'')+'.webp';
  const texture=loader.load(new URL('./world-assets/'+folder+'/'+filename,import.meta.url).href,()=>{
    onLoad?.();
    redraw?.();
  },undefined,()=>{
    material.map=null;
    material.needsUpdate=true;
    texture.dispose();
    redraw?.();
  });
  texture.colorSpace=SRGBColorSpace;
  if (repeat!==1) {
    texture.wrapS=texture.wrapT=RepeatWrapping;
    texture.repeat.set(repeat,repeat);
  }
  material.map=texture;
  return texture;
}

export function addBackdrop(parent,folder,name,options) {
  const {opacity=.83,crop=.32}=options;
  const sky=new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({
    side:DoubleSide,transparent:true,opacity,depthWrite:false,fog:false
  }));
  sky.visible=false;
  sky.renderOrder=-9;
  const texture=loadLocationTexture(sky.material,folder,name,{...options,onLoad:()=>{sky.visible=true;}});
  parent.add(sky);
  const direction=new Vector3();
  return (camera,pan)=>{
    if (!sky.visible) return;
    const distance=140;
    camera.getWorldDirection(direction);
    sky.position.copy(camera.position).addScaledVector(direction,distance);
    sky.quaternion.copy(camera.quaternion);
    const height=2.015*distance*Math.tan(camera.fov*Math.PI/360);
    sky.scale.set(height*camera.aspect,height,1);
    const imageAspect=texture.image.width/texture.image.height;
    const width=Math.min(1,camera.aspect/imageAspect);
    const cropHeight=Math.min(1,imageAspect/camera.aspect);
    texture.repeat.set(width,cropHeight);
    texture.offset.set((1-width)*(.5+.18*pan),(1-cropHeight)*crop);
  };
}

export function projectMarkers(markers,anchors) {
  const point=new Vector3();
  const entries=Array.from(markers ?? []).filter(([id])=>anchors.has(id));
  const layer=entries[0]?.[1].parentElement;
  const sizes=new Map();
  let lastWidth=0;
  return camera=>{
    if (!layer) return;
    const width=layer.clientWidth;
    const height=layer.clientHeight;
    if (!width || !height) return;
    if (lastWidth!==width) sizes.clear();
    lastWidth=width;
    const placed=[];
    for (const [id,button] of entries) {
      anchors.get(id).getWorldPosition(point).project(camera);
      button.hidden=Math.abs(point.x)>=.89 || Math.abs(point.y)>=.85 || Math.abs(point.z)>=1;
      if (button.hidden) continue;
      if (!sizes.has(button)) sizes.set(button,[button.offsetWidth/2,button.offsetHeight/2]);
      const [halfWidth,halfHeight]=sizes.get(button);
      const x=MathUtils.clamp((point.x*.5+.5)*width,halfWidth+4,width-halfWidth-4);
      const top=halfHeight+4;
      const bottom=height-halfHeight-4;
      const y=MathUtils.clamp((.5-point.y*.5)*height,top,bottom);
      const neighbors=placed.filter(marker=>Math.abs(marker.x-x)<marker.halfWidth+halfWidth+6);
      const rows=[y];
      for (const marker of neighbors) {
        const spacing=marker.halfHeight+halfHeight+6;
        rows.push(marker.y-spacing,marker.y+spacing);
      }
      const row=rows.sort((a,b)=>Math.abs(a-y)-Math.abs(b-y)).find(candidate=>
        candidate>=top && candidate<=bottom && neighbors.every(marker=>
          Math.abs(marker.y-candidate)>=marker.halfHeight+halfHeight+5));
      if (row===undefined) {
        button.hidden=true;
        continue;
      }
      placed.push({x,y:row,halfWidth,halfHeight});
      button.style.left=Math.round(x)+'px';
      button.style.top=Math.round(row)+'px';
    }
  };
}

export function locationPoints(spec) {
  const points=new Map();
  for (const item of (Array.isArray(spec.points)?spec.points:[]).slice(0,8)) {
    if (!item || typeof item.id!=='string' || !/^[a-z0-9_-]{1,30}$/i.test(item.id)
      || ![item.x,item.y,item.z].every(Number.isFinite)) continue;
    points.set(item.id,{
      x:MathUtils.clamp(item.x,-14,14),y:MathUtils.clamp(item.y,.2,10),z:MathUtils.clamp(item.z,-35,10),
      color:typeof item.color==='string'&&/^#[\da-f]{6}$/i.test(item.color)?item.color:'#ffd78f',
      look:item.look
    });
  }
  return points;
}
