import {
  BoxGeometry, Color, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshPhongMaterial,
  Object3D, TorusGeometry
} from './vendor/three-0.187.js?v=locations';
import { loadLocationTexture, locationPoints, projectMarkers } from './cinema-location.js?v=locations';

export function addLookout(parent,spec,{height,quality,redraw,markers}) {
  const points=locationPoints(spec);
  if (!points.size) return;
  const low=quality==='Low';
  const stone=new MeshPhongMaterial({color:'#777889',shininess:20});
  loadLocationTexture(stone,'valley','basalt',{low,redraw});
  const base=new BoxGeometry(1.62,.22,1.47);
  const ringShape=new TorusGeometry(.54,.035,8,40);
  const crystalShape=new IcosahedronGeometry(.27,1);
  const anchors=new Map();
  const models=[];
  const dim=new Color('#514e70');
  for(const [id,point] of points) {
    const group=new Group();
    group.position.set(point.x,height(point.x,point.z),point.z);
    group.rotation.y=point.x*.09;
    const stoneBase=new Mesh(base,stone);
    stoneBase.position.y=.17;
    const ring=new Mesh(ringShape,new MeshBasicMaterial({color:dim}));
    ring.rotation.x=Math.PI/2;
    ring.position.y=.475;
    const tint=new Color(point.color);
    const gem=new Mesh(crystalShape,new MeshBasicMaterial({color:dim}));
    gem.position.y=.83;
    const light=new Mesh(ringShape,new MeshBasicMaterial({
      color:tint,transparent:true,opacity:0,depthWrite:false
    }));
    light.rotation.x=Math.PI/2;
    light.position.y=.29;
    const anchor=new Object3D();
    anchor.position.y=point.y;
    group.add(stoneBase,ring,gem,light,anchor);
    parent.add(group);
    anchors.set(id,anchor);
    models.push({id,gem,ring,light,tint});
  }
  return { points, updateMarkers:projectMarkers(markers,anchors),
    update(active,time,reduced){
      for(const model of models) {
        const selected=model.id===active;
        model.gem.material.color.copy(selected?model.tint:dim);
        model.ring.material.color.copy(selected?model.tint:dim);
        model.gem.position.y=selected?1.1+(reduced?0:Math.sin(time*2)*.075):.81;
        model.gem.rotation.y=reduced?.3:time*.64;
        const pulse=reduced?0:.06*Math.sin(time*2.7);
        model.light.scale.setScalar(1.3+pulse);
        model.light.material.opacity=selected?.53+pulse:0;
      }
    }
  };
}
