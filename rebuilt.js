import { getFieldModel, planRoute, trajectoryCsv, trajectoryJson, trajectoryJava, pathPlannerPath } from './planner-core.mjs';
import { loadFieldCad, loadRobotCad, plannerObstacles } from './field-geometry.mjs';
import { createScene3D } from './scene-3d.js';
const canvas=document.querySelector('#field'),ctx=canvas.getContext('2d'),alliance=document.querySelector('#alliance'),tool=document.querySelector('#tool'),count=document.querySelector('#count');
const STORAGE_KEY='bionicautos.robotConfig.v1';
let start=null,points=[],robotConfig=null,intakeDeployed=false,lastPlan=null,cadModel=null,mechanismEvents=[],scene3d=null,scene3dActive=false,robotCad=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),v=()=>robotConfig?.values||{},model=()=>cadModel?{field:{length:cadModel.fieldLength,width:cadModel.fieldWidth},obstacles:plannerObstacles(cadModel)||[],perimeter:'CAD'}:getFieldModel(v().fieldPerimeterType||'andymark'),field=()=>model().field;
const flip=p=>alliance.value==='red'?{x:p.x,y:field().width-p.y}:{x:field().length-p.x,y:p.y};
function readProfile(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');robotConfig=saved?.schemaVersion===1&&saved.values?saved:null}catch{robotConfig=null}}
function dims(){const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1,F=field();canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.width/F.length*F.width*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function xy(p){const q=flip(p),s=canvas.clientWidth/field().length;return [q.x*s,q.y*s]}
function rect(x,y,w,h,fill,stroke){const F=field(),view=alliance.value==='red'?{x,y:F.width-y-h}:{x:F.length-x-w,y},p=xy(view),s=canvas.clientWidth/F.length;ctx.fillStyle=fill;ctx.fillRect(p[0],p[1],w*s,h*s);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.strokeRect(p[0],p[1],w*s,h*s)}}
function drawPolygon(points,fill,stroke){if(!points?.length)return;const projected=points.map(xy);ctx.beginPath();ctx.moveTo(...projected[0]);for(let i=1;i<projected.length;i++)ctx.lineTo(...projected[i]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.3;ctx.stroke()}}
function circle(x,y,r,fill,stroke){const p=xy({x,y}),s=canvas.clientWidth/field().length;ctx.beginPath();ctx.arc(p[0],p[1],r*s,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function line(a,b,color,width=2){const p=xy(a),q=xy(b);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function label(t,x,y,size=12,color='#dce8dc'){const p=xy({x,y});ctx.fillStyle=color;ctx.font='700 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,...p)}
function drawField(){
  const F=field(),M=model();rect(0,0,F.length,F.width,'#a6a99e','#e1e4d9');rect(.06,.06,F.length-.12,F.width-.12,'#b9bbae','#59645a');
  // Official AprilTag frame: Blue station X=0, Red station X=max, scoring-table side Y=0.
  rect(0,0,F.length/2,F.width,'#b5b8aa');rect(F.length/2,0,F.length/2,F.width,'#b5b8aa');line({x:F.length/2,y:0},{x:F.length/2,y:F.width},'#858b80',1.5);
  for(const o of M.obstacles){const fill=o.name.toLowerCase().includes('hub')?'#737d76':o.kind==='bump'?'#d2b84e':o.kind==='trench'?'#68756c':o.name.toLowerCase().includes('depot')?'#d2b94f':o.name.toLowerCase().includes('tower')?'#59645c':'#8b9189';if(o.polygon)drawPolygon(o.polygon,fill,'#455149');else rect(o.x,o.y,o.w,o.h,fill,'#455149')}
  for(const o of M.obstacles.filter(o=>o.name.includes('HUB'))){const x=o.x+o.w/2,y=o.y+o.h/2;circle(x,y,.22,'#c4c9c1','#687168');label(o.name.toUpperCase(),x,y+.79,10,o.name.includes('Blue')?'#286caf':'#b63843')}
  rect(F.length/2-.85,2.0,1.7,4.05,'rgba(201,185,110,.18)','#9b8843');for(let r=0;r<12;r++)for(let c=0;c<6;c++)circle(F.length/2-.71+c*.28,2.18+r*.31,.055,'#e9c84a');
  label('BLUE ALLIANCE',1.1,F.width/2,10,'#286caf');label('RED ALLIANCE',F.length-1.1,F.width/2,10,'#b63843');label('SCORING TABLE',F.length/2,.03,9,'#26332b');
  document.querySelector('#fieldDimensions').textContent=F.length.toFixed(2)+' × '+F.width.toFixed(2)+' m · '+M.perimeter.toUpperCase();
}
function drawRobot(result){if(!start||!result?.robot)return;const heading=result.points?.[0]?.heading??0,q=xy(start),s=canvas.clientWidth/field().length,red=alliance.value==='red';ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(red?-heading:Math.PI-heading);const r=result.robot;ctx.fillStyle='#8fce69';ctx.strokeStyle='#17351d';ctx.lineWidth=2;const bodyW=(r.frontHalf+r.rearHalf)*s,bodyH=(r.halfW*2)*s,offset=(r.frontHalf-r.rearHalf)*s/2;ctx.fillRect(-bodyW/2+offset,-bodyH/2,bodyW,bodyH);ctx.strokeRect(-bodyW/2+offset,-bodyH/2,bodyW,bodyH);ctx.fillStyle='#17351d';ctx.font='700 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('4909',0,0);ctx.restore()}
function routePoints(){return start?[start,...points]:points}
function renderMechanismEvents(){const route=routePoints(),select=document.querySelector('#eventWaypoint'),list=document.querySelector('#eventList');select.replaceChildren();route.forEach((_,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=i===0?'Start':(start?'Waypoint '+i:'Waypoint '+(i+1));select.append(option)});mechanismEvents=mechanismEvents.filter(e=>e.waypointRelativePos<route.length);list.replaceChildren();for(const event of mechanismEvents){const row=document.createElement('div');row.className='event-item';const label=document.createElement('span');label.textContent=(event.waypointRelativePos===0?'Start':'Waypoint '+event.waypointRelativePos)+' · '+event.name;const remove=document.createElement('button');remove.className='quiet';remove.textContent='Remove';remove.addEventListener('click',()=>{mechanismEvents=mechanismEvents.filter(x=>x!==event);renderMechanismEvents()});row.append(label,remove);list.append(row)}document.querySelector('#addEvent').disabled=route.length<2}
document.querySelector('#addEvent').addEventListener('click',()=>{const name=document.querySelector('#eventName').value.trim(),index=Number(document.querySelector('#eventWaypoint').value);if(!/^[A-Za-z0-9_. -]{1,80}$/.test(name)||!Number.isInteger(index)||index<0||index>=routePoints().length){document.querySelector('#plannerStatus').textContent='Enter a valid registered command name and waypoint.';return}mechanismEvents.push({name,waypointRelativePos:index});document.querySelector('#eventName').value='';renderMechanismEvents()});
function updatePlanner(result){lastPlan=result;const exportButton=document.querySelector('#exportTrajectory'),exportButtons=['#exportPathPlanner','#exportTrajectoryJson','#exportTrajectoryJava'].map(s=>document.querySelector(s));const customOriginReady=v().fieldOrigin!=='custom'||(Number.isFinite(Number(v().fieldOriginOffsetXM))&&Number.isFinite(Number(v().fieldOriginOffsetYM)));exportButton.disabled=!(result?.valid&&Number.isFinite(result.motion.time)&&result.collision.clear&&customOriginReady);for(const button of exportButtons)button.disabled=exportButton.disabled;const status=document.querySelector('#plannerStatus'),metrics=document.querySelector('#plannerMetrics'),warnings=document.querySelector('#plannerWarnings');status.textContent=robotConfig?'Profile loaded: '+(v().name||'Unnamed robot')+' · '+model().perimeter.toUpperCase():'No saved robot profile. Configure the robot first.';metrics.replaceChildren();warnings.replaceChildren();
 const rows=result?.valid?[['ROUTE LENGTH',result.routeLength.toFixed(2)+' m'],['EST. DRIVE TIME',Number.isFinite(result.motion.time)?result.motion.time.toFixed(2)+' s':'Not calculable'],['PEAK SPEED',result.motion.peak>0?result.motion.peak.toFixed(2)+' m/s':'Not calculable'],['MOTOR-LIMIT ACCEL',result.limits.accel?result.limits.accel.toFixed(2)+' m/s²':'Not available'],['EST. BATTERY VOLTAGE',result.limits.loadedVoltage?result.limits.loadedVoltage.toFixed(2)+' V':'Not modeled'],['MAX ANGULAR ACCEL',result.motion.maxAlpha.toFixed(2)+' rad/s²'],['LOCALIZATION MARGIN',result.robot.uncertaintyMargin.toFixed(3)+' m'],['OBSTACLE CHECK',result.collision.clear?'Clear':'Collision'],['BOUNDARY CHECK',result.collision.boundaries.length?'Outside field':'Inside field']]:[['PLANNER STATUS',result?.error||'Add a start and route waypoint']];
 for(const [k,val] of rows){const item=document.createElement('div'),key=document.createElement('span'),value=document.createElement('strong');key.className='label';key.textContent=k;value.textContent=val;item.append(key,value);metrics.append(item)}
 if(result?.valid){for(const msg of result.warnings){const li=document.createElement('li');li.textContent=msg;warnings.append(li)}for(const name of result.collision.obstacles){const li=document.createElement('li');li.textContent='Obstacle: '+name;warnings.append(li)}}if(mechanismEvents.length){const li=document.createElement('li');li.textContent='Named mechanism events are exported to PathPlanner, but their execution time is not included in this trajectory estimate.';warnings.append(li)}
}
function draw(){const w=canvas.clientWidth,h=canvas.height/(devicePixelRatio||1);ctx.clearRect(0,0,w,h);ctx.fillStyle='#7d827b';ctx.fillRect(0,0,w,h);drawField();const M=model(),F=M.field;
 const result=planRoute({config:v(),points:routePoints(),intakeDeployed,field:F,obstacles:M.obstacles});
 if(result.valid&&result.points.length){ctx.beginPath();result.points.forEach((p,i)=>{const q=xy(p);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.strokeStyle=result.collision.clear?'#4b8d3b':'#e08a45';ctx.lineWidth=3;ctx.setLineDash([8,5]);ctx.stroke();ctx.setLineDash([])}
 // Always render editable markers, even before a robot profile exists or while the route is invalid.
 points.forEach((q,i)=>{circle(q.x,q.y,.16,'#8fce69','#18351f');label(String(i+1),q.x,q.y,10,'#102015')});
 if(start){circle(start.x,start.y,.20,'#edf2e9','#315f2a');label('S',start.x,start.y,12,'#1d351b')}drawRobot(result);count.textContent=points.length+(start?' + start':'');renderMechanismEvents();updatePlanner(result);if(scene3dActive&&scene3d){scene3d.update({field:F,obstacles:M.obstacles,cadModel,robotCad,route:result?.points?.length?result.points:routePoints(),robot:result?.robot,start,alliance:alliance.value}).catch(e=>{document.querySelector('#scene3dStatus').textContent='3D update failed: '+e.message})}}
const toggle3d=document.querySelector('#toggle3d'),scene3dHost=document.querySelector('#scene3d'),play3d=document.querySelector('#play3d'),reset3d=document.querySelector('#reset3d'),scene3dStatus=document.querySelector('#scene3dStatus');
toggle3d.addEventListener('click',async()=>{scene3dActive=!scene3dActive;canvas.hidden=scene3dActive;scene3dHost.hidden=!scene3dActive;toggle3d.textContent=scene3dActive?'Return to 2D view':'Open 3D view';if(scene3dActive){try{if(!scene3d)scene3d=createScene3D(scene3dHost);play3d.disabled=false;reset3d.disabled=false;scene3dStatus.textContent=(cadModel?.parts?.some(p=>p.positions?.length)?'Field STEP · ':'Approximate field · ')+(robotCad?.parts?.length?(robotCad.format==='glb'?'Robot GLB · ':'Robot STEP · ')+robotCad.partCount+' components':'robot proxy');draw()}catch(error){scene3dActive=false;canvas.hidden=false;scene3dHost.hidden=true;scene3dStatus.textContent='3D initialization failed: '+error.message}}else{scene3d?.pause();play3d.textContent='Play route';scene3dStatus.textContent='2D planner active'}});
play3d.addEventListener('click',()=>{if(!scene3d)return;if(play3d.textContent==='Play route'){scene3d.play();play3d.textContent='Pause route'}else{scene3d.pause();play3d.textContent='Play route'}});
reset3d.addEventListener('click',()=>scene3d?.resetCamera());
let waypointDrag=null;
function fieldPointFromPointer(e){
  const r=canvas.getBoundingClientRect(),F=field(),scale=F.length/r.width;
  return flip({x:clamp((e.clientX-r.left)*scale,0,F.length),y:clamp((e.clientY-r.top)*scale,0,F.width)});
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const F=field(),scale=F.length/canvas.getBoundingClientRect().width;
  let nearest=null,best=.24;
  if(start){const p=xy(start),d=Math.hypot(p[0]-e.offsetX,p[1]-e.offsetY)/scale;if(d<best){best=d;nearest={type:'start',index:0}}}
  points.forEach((point,index)=>{const p=xy(point),d=Math.hypot(p[0]-e.offsetX,p[1]-e.offsetY)/scale;if(d<best){best=d;nearest={type:'point',index}}});
  waypointDrag={pointerId:e.pointerId,kind:nearest?'move':'place',target:nearest,moved:false};
  canvas.setPointerCapture(e.pointerId);
  if(nearest)canvas.style.cursor='grabbing';
  e.preventDefault();
});
canvas.addEventListener('pointermove',e=>{
  if(!waypointDrag||waypointDrag.pointerId!==e.pointerId||waypointDrag.kind!=='move')return;
  const q=fieldPointFromPointer(e);
  if(waypointDrag.target.type==='start')start=q;else points[waypointDrag.target.index]=q;
  waypointDrag.moved=true;draw();
});
function finishPointer(e){
  if(!waypointDrag||waypointDrag.pointerId!==e.pointerId)return;
  const interaction=waypointDrag;waypointDrag=null;
  if(interaction.kind==='place'){
    const q=fieldPointFromPointer(e);
    if(tool.value==='start')start=q;else points.push(q);
    draw();
  }
  canvas.style.cursor=tool.value==='start'?'cell':'crosshair';
}
canvas.addEventListener('pointerup',finishPointer);
canvas.addEventListener('pointercancel',e=>{if(waypointDrag?.pointerId===e.pointerId)waypointDrag=null});
document.querySelector('#undo').addEventListener('click',()=>{points.pop();draw()});document.querySelector('#clear').addEventListener('click',()=>{points=[];start=null;draw()});alliance.addEventListener('change',draw);tool.addEventListener('change',()=>canvas.style.cursor=tool.value==='start'?'cell':'crosshair');document.querySelector('#reloadProfile').addEventListener('click',()=>{readProfile();draw()});document.querySelector('#intakeDeployed').addEventListener('change',e=>{intakeDeployed=e.target.checked;draw()});window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY){readProfile();draw()}if(e.key==='bionicautos.fieldCad.version')loadFieldCad().then(m=>{cadModel=m;draw()}).catch(console.error)});window.addEventListener('pageshow',()=>loadFieldCad().then(m=>{cadModel=m;draw()}).catch(console.error));readProfile();loadFieldCad().then(m=>{cadModel=m;draw()}).catch(e=>console.warn('CAD geometry unavailable',e));loadRobotCad().then(m=>{robotCad=m;draw()}).catch(e=>console.warn('Robot CAD unavailable',e));new ResizeObserver(dims).observe(canvas);dims();
function downloadFile(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
document.querySelector('#exportTrajectory').addEventListener('click',()=>{if(!lastPlan)return;downloadFile('bionicautos-trajectory.csv',trajectoryCsv(lastPlan,v(),model().field),'text/csv;charset=utf-8')});
document.querySelector('#exportPathPlanner').addEventListener('click',()=>{if(!lastPlan)return;downloadFile('BionicAutos.path',JSON.stringify(pathPlannerPath(lastPlan,v(),model().field,mechanismEvents),null,2)+'\n','application/json;charset=utf-8')});
document.querySelector('#exportTrajectoryJson').addEventListener('click',()=>{if(!lastPlan)return;downloadFile('bionicautos-trajectory.json',trajectoryJson(lastPlan,v(),model().field),'application/json;charset=utf-8')});
document.querySelector('#exportTrajectoryJava').addEventListener('click',()=>{if(!lastPlan)return;downloadFile('BionicAutosTrajectory.java',trajectoryJava(lastPlan,v(),model().field),'text/x-java-source;charset=utf-8')});
