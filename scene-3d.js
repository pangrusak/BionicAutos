import * as THREE from './lib/three.module.min.js';
import { loadFieldCad } from './field-geometry.mjs';

const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const material={floor:mat('#aeb3a8'),line:mat('#657064'),blue:mat('#2879bd'),red:mat('#c43b49'),obstacle:mat('#66766a'),route:mat('#8fce69'),robot:mat('#91ce6d'),grid:mat('#879184')};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

export function createScene3D(container){
  const scene=new THREE.Scene();scene.background=new THREE.Color('#101713');
  const camera=new THREE.PerspectiveCamera(42,1,.05,250);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;container.replaceChildren(renderer.domElement);
  const hemi=new THREE.HemisphereLight('#e9f4e5','#273329',2.0);scene.add(hemi);
  const sun=new THREE.DirectionalLight('#fff1d7',2.6);sun.position.set(-8,16,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
  const root=new THREE.Group();scene.add(root);
  let width=8.07,length=16.54,route=[],robotMesh=null,routeLine=null,fieldCad=null,robotCadSource=null,robotCadGroup=new THREE.Group(),playing=false,playhead=0,lastFrame=0,raf=0;
  scene.add(robotCadGroup);
  let yaw=-.72,pitch=.83,distance=19,target=new THREE.Vector3(length/2,0,width/2),drag=null;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material.floor);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;root.add(floor);
  const grid=new THREE.GridHelper(20,40,'#526052','#526052');grid.position.y=.012;root.add(grid);
  const rebuildFloor=()=>{addBox(0,0,0,length,.025,width,material.floor);addBox(0,.026,0,length/2,.01,width,material.blue);addBox(length/2,.026,0,length/2,.01,width,material.red);const lines=new THREE.GridHelper(Math.max(length,width),Math.ceil(Math.max(length,width)*2),'#526052','#526052');lines.position.set(length/2,.04,width/2);root.add(lines)};
  const updateCamera=()=>{camera.position.set(target.x+Math.cos(yaw)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,target.z+Math.sin(yaw)*Math.cos(pitch)*distance);camera.lookAt(target)};
  function resize(){const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);resize();
  function clearGroup(g){while(g.children.length){const c=g.children.pop();c.parent=null;if(c.geometry)c.geometry.dispose();if(c.material&&!Array.isArray(c.material))c.material.dispose()}}
  function addBox(x,y,z,w,h,d,materialRef=material.obstacle){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),materialRef);m.position.set(x+w/2,y+h/2,z+d/2);m.castShadow=true;m.receiveShadow=true;root.add(m);return m}
  function addPolygon(poly,zMin=0,zMax=.8,color=material.obstacle){if(!poly||poly.length<3)return;const shape=new THREE.Shape();shape.moveTo(poly[0].x,poly[0].y);for(const p of poly.slice(1))shape.lineTo(p.x,p.y);shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.04,zMax-zMin),bevelEnabled:false});geo.rotateX(Math.PI/2);geo.translate(0,zMax,-0);const mesh=new THREE.Mesh(geo,color);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh)}
  function buildFallback(obstacles){for(const o of obstacles||[]){if(o.polygon)addPolygon(o.polygon,o.zMin||0,Number.isFinite(o.zMax)?o.zMax:.65);else if(Number.isFinite(o.x))addBox(o.x,o.zMin||0,o.y,o.w||.5,Number.isFinite(o.zMax)?Math.max(.08,o.zMax-(o.zMin||0)):.5,o.h||.5)}}
  function buildCad(model){for(const part of model?.parts||[]){if(!part.positions||part.positions.length<9)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(part.positions,3));if(part.indices?.length)geo.setIndex(new THREE.BufferAttribute(part.indices,1));geo.computeVertexNormals();const tint=part.category==='field'?'#9aa398':part.category==='bump'?'#b6a34f':part.category==='trench'?'#56675c':part.category==='hub'?'#7e8980':'#718277';const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:tint,roughness:.78,metalness:.06,side:THREE.DoubleSide}));m.castShadow=true;m.receiveShadow=true;root.add(m)}}
  function buildRoute(){if(routeLine){root.remove(routeLine);routeLine.geometry.dispose();routeLine.material.dispose();routeLine=null}if(route.length<2)return;const points=route.map(p=>new THREE.Vector3(p.x,.09,p.y));routeLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#8fce69',linewidth:3}));root.add(routeLine)}
  function buildRobot(robot){if(robotMesh){root.remove(robotMesh);robotMesh.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()})}if(!robot)return;robotMesh=new THREE.Group();const halfW=robot.halfW||.42,front=robot.frontHalf||.42,rear=robot.rearHalf||.42,w=halfW*2,l=front+rear;const chassis=new THREE.Mesh(new THREE.BoxGeometry(l,.23,w),material.robot);chassis.position.set((front-rear)/2,.20,0);chassis.castShadow=true;robotMesh.add(chassis);const bumper=new THREE.Mesh(new THREE.BoxGeometry(l+.12,.12,w+.12),new THREE.MeshStandardMaterial({color:'#d6ddd3',transparent:true,opacity:.4}));bumper.position.y=.12;robotMesh.add(bumper);for(const x of [-l*.36,l*.36])for(const z of [-w*.38,w*.38]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.055,16),mat('#202820'));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.06,z);robotMesh.add(wheel)}root.add(robotMesh)}

  function buildRobotCad(model){
    if(model===robotCadSource)return;
    clearGroup(robotCadGroup);robotCadSource=model;robotMesh=robotCadGroup;
    const palette=['#91ce6d','#aab6a4','#7c9180','#c0a96b','#879ca8','#6d7c70'];
    for(let i=0;i<(model?.parts||[]).length;i++){
      const part=model.parts[i];if(part.visible===false||!part.positions||part.positions.length<9)continue;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.BufferAttribute(part.positions,3));
      if(part.indices?.length)geo.setIndex(new THREE.BufferAttribute(part.indices,1));
      geo.computeVertexNormals();
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:palette[i%palette.length],roughness:.72,metalness:.12,side:THREE.DoubleSide}));
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.componentName=part.name;
      robotCadGroup.add(mesh);
    }
  }
  async function rebuild(state){clearGroup(root);length=state.field?.length||length;width=state.field?.width||width;rebuildFloor();if(state.cadModel?.parts?.some(p=>p.positions?.length>0))buildCad(state.cadModel);else buildFallback(state.obstacles);route=state.route||[];buildRoute();if(state.robotCad?.parts?.length)buildRobotCad(state.robotCad);else{robotCadSource=null;clearGroup(robotCadGroup);if(robotMesh===robotCadGroup)robotMesh=null;buildRobot(state.robot);}if(robotMesh){const hasStart=Number.isFinite(state.start?.x)&&Number.isFinite(state.start?.y);robotMesh.position.set(hasStart?state.start.x:length/2,0,hasStart?state.start.y:width/2);robotMesh.rotation.y=-(state.route?.[0]?.heading||0);if(robotMesh===robotCadGroup){const bounds=new THREE.Box3().setFromObject(robotCadGroup);if(Number.isFinite(bounds.min.y))robotMesh.position.y+=.045-bounds.min.y}}target.set(length/2,0,width/2);distance=Math.max(length,width)*1.15;updateCamera()}
  function animate(now){raf=requestAnimationFrame(animate);const dt=Math.min(.05,(now-lastFrame)/1000||0);lastFrame=now;if(playing&&route.length>1){playhead=(playhead+dt*.65)%1;const i=playhead*(route.length-1),a=Math.floor(i),b=Math.min(route.length-1,a+1),t=i-a,p=route[a],q=route[b];if(robotMesh){robotMesh.position.set(p.x+(q.x-p.x)*t,0,p.y+(q.y-p.y)*t);robotMesh.rotation.y=-Math.atan2(q.y-p.y,q.x-p.x)}}renderer.render(scene,camera)}
  renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,button:e.button};renderer.domElement.setPointerCapture(e.pointerId);e.preventDefault()});
  renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;const panScale=.0018*distance;if(drag.button===1){const right=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0);const up=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1);target.addScaledVector(right,-dx*panScale);target.addScaledVector(up,dy*panScale)}else if(drag.button===2){distance=clamp(distance*Math.exp(dy*.012),2,90)}else{yaw-=dx*.006;pitch=clamp(pitch+dy*.005,.12,1.48)}updateCamera()});
  renderer.domElement.addEventListener('pointerup',()=>drag=null);renderer.domElement.addEventListener('pointercancel',()=>drag=null);renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
  renderer.domElement.addEventListener('wheel',e=>{distance=clamp(distance*Math.exp(e.deltaY*.001),2,90);updateCamera()},{passive:true});
  renderer.domElement.addEventListener('dblclick',()=>{yaw=-.72;pitch=.83;distance=Math.max(length,width)*1.15;target.set(length/2,0,width/2);updateCamera()});
  renderer.domElement.style.touchAction='none';renderer.domElement.setAttribute('aria-label','Onshape-style controls: left-drag to orbit, middle-drag to pan, right-drag or scroll to zoom, double-click to reset view.');
  const api={async update(state){await rebuild(state)},play(){playing=true},pause(){playing=false},reset(){playhead=0;if(robotMesh&&route[0])robotMesh.position.set(route[0].x,0,route[0].y)},resetCamera(){yaw=-.72;pitch=.83;distance=Math.max(length,width)*1.15;target.set(length/2,0,width/2);updateCamera()},dispose(){cancelAnimationFrame(raf);resizeObserver.disconnect();renderer.dispose();clearGroup(root);clearGroup(robotCadGroup)}};
  api.update({field:{length,width},obstacles:[]});raf=requestAnimationFrame(animate);return api;
}
