const G = 9.80665;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const positive = (v) => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null;
const distance = (a,b) => Math.hypot(b.x-a.x,b.y-a.y);
const inch = n => n * 0.0254;

function makeFieldModel(perimeter) {
  const isAndy=perimeter==='andymark';
  const field=isAndy?{length:inch(650.12),width:inch(316.64)}:{length:inch(651.2),width:inch(317.7)};
  const d=isAndy
    ? {blueHubX:inch(181.56),redHubX:inch(468.56),hubY:inch(158.32),blueTrenchX:inch(181.555),redTrenchX:inch(468.555),trenchBottomY:inch(24.85),trenchTopY:inch(291.79),blueOutpostY:inch(25.62),redOutpostY:inch(274.02),blueTowerY:inch(146.86),redTowerY:inch(152.78),blueOutpostX:inch(.54),redOutpostX:inch(649.58)}
    : {blueHubX:inch(182.11),redHubX:inch(469.11),hubY:inch(158.84),blueTrenchX:inch(182.115),redTrenchX:inch(469.115),trenchBottomY:inch(25.37),trenchTopY:inch(292.31),blueOutpostY:inch(26.22),redOutpostY:inch(274.47),blueTowerY:inch(147.47),redTowerY:inch(153.22),blueOutpostX:inch(.30),redOutpostX:inch(650.92)};
  const obstacles=[
    {id:'blue-hub',name:'Blue HUB',x:d.blueHubX-.5969,y:d.hubY-.5969,w:1.1938,h:1.1938},
    {id:'red-hub',name:'Red HUB',x:d.redHubX-.5969,y:d.hubY-.5969,w:1.1938,h:1.1938},
    {id:'blue-trench-bottom',name:'Blue trench',kind:'trench',openingWidth:1.279,clearanceHeight:.565,x:d.blueTrenchX-.834,y:d.trenchBottomY-.597,w:1.668,h:1.194},
    {id:'blue-trench-top',name:'Blue trench',kind:'trench',openingWidth:1.279,clearanceHeight:.565,x:d.blueTrenchX-.834,y:d.trenchTopY-.597,w:1.668,h:1.194},
    {id:'red-trench-bottom',name:'Red trench',kind:'trench',openingWidth:1.279,clearanceHeight:.565,x:d.redTrenchX-.834,y:d.trenchBottomY-.597,w:1.668,h:1.194},
    {id:'red-trench-top',name:'Red trench',kind:'trench',openingWidth:1.279,clearanceHeight:.565,x:d.redTrenchX-.834,y:d.trenchTopY-.597,w:1.668,h:1.194},
    {id:'blue-bump-bottom',name:'Blue bump',kind:'bump',x:d.blueHubX-.927,y:1.25-.564,w:1.854,h:1.128},
    {id:'blue-bump-top',name:'Blue bump',kind:'bump',x:d.blueHubX-.927,y:field.width-1.25-.564,w:1.854,h:1.128},
    {id:'red-bump-bottom',name:'Red bump',kind:'bump',x:d.redHubX-.927,y:1.25-.564,w:1.854,h:1.128},
    {id:'red-bump-top',name:'Red bump',kind:'bump',x:d.redHubX-.927,y:field.width-1.25-.564,w:1.854,h:1.128},
    {id:'blue-outpost',name:'Blue outpost',x:0,y:d.blueOutpostY-.404,w:.30,h:.808},
    {id:'red-outpost',name:'Red outpost',x:field.length-.30,y:d.redOutpostY-.404,w:.30,h:.808},
    {id:'blue-tower',name:'Blue tower wall',x:0,y:d.blueTowerY-.216,w:.30,h:.432},
    {id:'red-tower',name:'Red tower wall',x:field.length-.30,y:d.redTowerY-.216,w:.30,h:.432},
    {id:'blue-depot',name:'Blue depot',x:.42,y:field.width-1.336,w:1.067,h:.686},
    {id:'red-depot',name:'Red depot',x:field.length-1.487,y:.65,w:1.067,h:.686}
  ];
  return {field,obstacles,perimeter:isAndy?'andymark':'welded'};
}
export const FIELD_MODELS=Object.freeze({welded:makeFieldModel('welded'),andymark:makeFieldModel('andymark')});
export function getFieldModel(perimeter='andymark'){return FIELD_MODELS[perimeter==='welded'?'welded':'andymark']}
export const FIELD=FIELD_MODELS.welded.field;
export const FIELD_OBSTACLES=FIELD_MODELS.welded.obstacles;
function catmullRom(points, spacing=0.045) {
  if(points.length<2)return points.map(p=>({...p}));
  const out=[];
  for(let i=0;i<points.length-1;i++){
    const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
    const steps=Math.max(2,Math.ceil(distance(p1,p2)/spacing));
    for(let j=0;j<steps;j++){
      const t=j/steps,t2=t*t,t3=t2*t;
      const f=k=>0.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);
      out.push({x:f('x'),y:f('y')});
    }
  }
  out.push({...points.at(-1)});return out;
}
function pathGeometry(points) {
  const samples=catmullRom(points);let s=0;
  for(let i=0;i<samples.length;i++){if(i)s+=distance(samples[i-1],samples[i]);const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];samples[i].s=s;samples[i].heading=Math.atan2(b.y-a.y,b.x-a.x)}
  for(let i=0;i<samples.length;i++){const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)],ds=b.s-a.s;let dh=b.heading-a.heading;while(dh>Math.PI)dh-=2*Math.PI;while(dh< -Math.PI)dh+=2*Math.PI;samples[i].curvature=ds>1e-6?dh/ds:0}
  return {samples,length:s};
}
function robotModel(v,intakeDeployed=false) {
  const length=positive(v.lengthM),width=positive(v.widthM);if(!length||!width)return null;
  const extension=intakeDeployed?(positive(v.intakeDeployedLengthM)||0):0;
  const frontHalf=length/2+extension,rearHalf=length/2,halfW=width/2,height=Math.max(positive(v.heightM)||0,positive(v.mechanismClearanceHeightM)||0)||null;
  const sx=positive(v.poseStdDevXM)||0,sy=positive(v.poseStdDevYM)||0,st=positive(v.poseStdDevThetaRad)||0;
  const latency=(positive(v.cameraLatencyMs)||0)/1000,period=(positive(v.controlPeriodMs)||0)/1000,speed=positive(v.measuredMaxSpeedMps)||positive(v.pathMaxSpeedMps)||0;
  const radius=Math.hypot(Math.max(frontHalf,rearHalf),halfW),uncertaintyMargin=3*Math.hypot(sx,sy)+3*st*radius+speed*(latency+period);
  return {frontHalf,rearHalf,halfW,length,width,height,intakeDeployed,uncertaintyMargin};
}
function cornersAt(p,heading,robot) {
  const c=Math.cos(heading),s=Math.sin(heading),out=[];
  for(const [x,y] of [[-robot.rearHalf-robot.uncertaintyMargin,-robot.halfW-robot.uncertaintyMargin],[robot.frontHalf+robot.uncertaintyMargin,-robot.halfW-robot.uncertaintyMargin],[robot.frontHalf+robot.uncertaintyMargin,robot.halfW+robot.uncertaintyMargin],[-robot.rearHalf-robot.uncertaintyMargin,robot.halfW+robot.uncertaintyMargin]])out.push({x:p.x+x*c-y*s,y:p.y+x*s+y*c});
  return out;
}
function polygonsIntersect(a,b) {
  const axes=[];
  for(const poly of [a,b])for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dx=q.x-p.x,dy=q.y-p.y,n=Math.hypot(dx,dy)||1;axes.push({x:-dy/n,y:dx/n})}
  for(const axis of axes){const project=poly=>poly.map(p=>p.x*axis.x+p.y*axis.y),pa=project(a),pb=project(b);if(Math.max(...pa)<Math.min(...pb)-1e-6||Math.max(...pb)<Math.min(...pa)-1e-6)return false}
  return true;
}
function obstaclePolygon(o){return Array.isArray(o.polygon)&&o.polygon.length>=3?o.polygon:[{x:o.x,y:o.y},{x:o.x+o.w,y:o.y},{x:o.x+o.w,y:o.y+o.h},{x:o.x,y:o.y+o.h}]}
function polygonBounds(poly){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of poly){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)}return {minX,minY,maxX,maxY}}
function boundsOverlap(a,b){return a.minX<=b.maxX&&a.maxX>=b.minX&&a.minY<=b.maxY&&a.maxY>=b.minY}
function collisionCheck(samples,robot,obstacles=FIELD_OBSTACLES,field=FIELD) {
  const hits=new Set(),edges=new Set(),terrain=new Set(),prepared=obstacles.map(o=>{const polygon=obstaclePolygon(o);return {o,polygon,bounds:polygonBounds(polygon)}});
  for(const p of samples){const poly=cornersAt(p,p.heading,robot),bounds=polygonBounds(poly);if(poly.some(c=>c.x<0||c.y<0||c.x>field.length||c.y>field.width))edges.add('Field boundary');
    for(const item of prepared){const {o,polygon,bounds:obstacleBox}=item;if(!boundsOverlap(bounds,obstacleBox)||!polygonsIntersect(poly,polygon))continue;
      if(Number.isFinite(o.zMin)&&robot.height!==null&&o.zMin>=robot.height)continue;
      if(Number.isFinite(o.zMax)&&o.zMax<=0)continue;
      if(o.kind==='bump'){terrain.add(o.name);continue}
      if(o.kind==='trench'&&robot.height&&robot.height<=o.clearanceHeight){const crossSpan=Math.abs(Math.cos(p.heading))*(robot.frontHalf+robot.rearHalf)+Math.abs(Math.sin(p.heading))*robot.width+2*robot.uncertaintyMargin;if(crossSpan<=o.openingWidth){terrain.add(o.name+' (underpass)');continue}}
      hits.add(o.name)
    }
  }
  return {obstacles:[...hits],boundaries:[...edges],terrain:[...terrain],clear:hits.size===0&&edges.size===0};
}
function modulePositions(v) {
  let xs=[Number(v.frontModuleX),Number(v.rearModuleX)].filter(Number.isFinite),ys=[Number(v.leftModuleY),Number(v.rightModuleY)].filter(Number.isFinite);
  if(xs.length<2||ys.length<2){const wb=positive(v.wheelbaseM),tw=positive(v.trackWidthM);if(!wb||!tw)return [];xs=[wb/2,-wb/2];ys=[tw/2,-tw/2]}
  return xs.flatMap(x=>ys.map(y=>({x,y})));
}
function moduleRadius(v) {const positions=modulePositions(v);return positions.length?Math.max(...positions.map(p=>Math.hypot(p.x,p.y))):null;}
function driveLimits(v) {
  const mass=positive(v.massKg),mu=positive(v.wheelCoF),measuredA=positive(v.maxAccelerationMps2);
  let tractionA=mu?mu*G:null,tipA=null;
  const cg=positive(v.cgHeightM),wb=positive(v.wheelbaseM),tw=positive(v.trackWidthM),cgX=Math.abs(Number(v.cgForwardM)||0),cgY=Math.abs(Number(v.cgLeftM)||0);
  if(cg&&(wb||tw)){const c=[wb?G*Math.max(0,wb/2-cgX)/cg:Infinity,tw?G*Math.max(0,tw/2-cgY)/cg:Infinity];tipA=Math.min(...c);if(tractionA)tractionA=Math.min(tractionA,tipA)}
  const rpm=positive(v.motorFreeRpm),stallTorque=positive(v.motorStallTorqueNm),stallCurrent=positive(v.motorStallCurrentA),ratio=positive(v.driveReduction),wheel=positive(v.wheelDiameterM);
  let motorA=null,motorYawAlpha=null,estimatedCurrent=null,loadedVoltage=null;
  if(mass&&rpm&&stallTorque&&stallCurrent&&ratio&&wheel){
    const motorLimit=positive(v.driveCurrentLimitA)||stallCurrent,motors=positive(v.motorsPerModule)||1,modules=positive(v.moduleCount)||4;
    const motorCount=(v.driveType==='differential'?2:modules)*motors,eff=Math.min(1,positive(v.driveEfficiency)||0.85),controllerEff=Math.min(1,positive(v.controllerEfficiency)||0.95);
    const theoretical=rpm/ratio*Math.PI*wheel/60,cruise=Math.min(positive(v.pathMaxSpeedMps)||positive(v.measuredMaxSpeedMps)||theoretical,theoretical)*0.5;
    const motorRpm=cruise/(Math.PI*wheel)*60*ratio,speedFraction=Math.max(0,1-motorRpm/rpm),currentFraction=Math.min(1,motorLimit/stallCurrent);
    const torque=stallTorque*Math.min(speedFraction,currentFraction),force=torque*ratio*eff*controllerEff/(wheel/2)*motorCount;
    estimatedCurrent=motorLimit*motorCount;
    const nominal=positive(v.nominalVoltageV)||12,resistance=Number(v.batteryResistanceOhm)>0?Number(v.batteryResistanceOhm):0;
    loadedVoltage=Math.max(positive(v.minOperatingVoltageV)||6,nominal-resistance*estimatedCurrent);
    motorA=force/mass*Math.min(1,loadedVoltage/nominal);
    const inertia=positive(v.momentInertiaKgM2),lever=moduleRadius(v);if(inertia&&lever)motorYawAlpha=mass*motorA*lever*0.7/inertia;
  }
  const candidates=[tractionA,tipA,motorA,measuredA].filter(x=>x!==null&&Number.isFinite(x));
  return {mass,tractionA,tipA,motorA,motorYawAlpha,accel:candidates.length?Math.min(...candidates):null,estimatedCurrent,loadedVoltage};
}
function speedCaps(samples,v,limits,robot,obstacles=FIELD_OBSTACLES) {
  const measured=positive(v.measuredMaxSpeedMps),rpm=positive(v.motorFreeRpm),ratio=positive(v.driveReduction),wheel=positive(v.wheelDiameterM);
  const theoretical=rpm&&ratio&&wheel?rpm/ratio*Math.PI*wheel/60:null;
  const speedCap=Math.min(positive(v.pathMaxSpeedMps)||Infinity,measured||theoretical||Infinity);
  const omega=positive(v.pathMaxAngularSpeedRadS)||positive(v.maxAngularSpeedRadS)||Infinity;
  const configuredAlpha=positive(v.pathMaxAngularAccelRadS2)||positive(v.maxAngularAccelRadS2)||Infinity;
  const alpha=Math.min(configuredAlpha,limits.motorYawAlpha??Infinity);
  const lateral=positive(v.maxCentripetalAccelMps2)||limits.tractionA||Infinity;
  const radius=moduleRadius(v),positions=modulePositions(v),swerve=v.driveType==='swerve';
  const steerRpm=positive(v.steerFreeRpm),steerRatio=positive(v.steerReduction),steerOmega=steerRpm&&steerRatio?steerRpm/steerRatio*2*Math.PI/60:null;
  for(let i=0;i<samples.length;i++){const p=samples[i];let cap=speedCap,k=Math.abs(p.curvature);const footprint=cornersAt(p,p.heading,robot);for(const o of obstacles){if(o.kind==='bump'){const box=obstaclePolygon(o),vertical=o.zMin===undefined||o.zMin<(robot.height??Infinity);if(vertical&&polygonsIntersect(footprint,box))cap=Math.min(cap,positive(v.bumpSpeedCapMps)||1.0)}}if(k>1e-5){cap=Math.min(cap,Math.sqrt(lateral/k),omega/k);if(swerve&&radius)cap=Math.min(cap,speedCap/(1+k*radius));if(v.driveType==='differential'&&positive(v.trackWidthM))cap=Math.min(cap,speedCap/(1+k*positive(v.trackWidthM)/2))}if(Number.isFinite(alpha)&&samples.length>2){const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)],ds=b.s-a.s,dk=ds>1e-6?Math.abs(b.curvature-a.curvature)/ds:0;if(dk>1e-5)cap=Math.min(cap,Math.sqrt(alpha/dk))}if(swerve&&steerOmega&&positions.length&&samples.length>2){const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)],ds=b.s-a.s;if(ds>1e-6){for(const m of positions){const angle=p=>Math.atan2(p.curvature*m.x,1-p.curvature*m.y);let d=angle(b)-angle(a);while(d>Math.PI)d-=2*Math.PI;while(d< -Math.PI)d+=2*Math.PI;const rate=Math.abs(d/ds);if(rate>1e-5)cap=Math.min(cap,steerOmega/rate)}}}p.speedLimit=Number.isFinite(cap)?Math.max(0,cap):0}
}
function parameterize(samples,v,limits) {
  const n=samples.length;if(n<2)return {time:0,peak:0,maxAlpha:0};
  const accel=positive(v.pathMaxAccelMps2)||limits.accel||Infinity,decel=positive(v.pathMaxDecelMps2)||positive(v.maxDecelerationMps2)||accel,alpha=Math.min(positive(v.pathMaxAngularAccelRadS2)||positive(v.maxAngularAccelRadS2)||Infinity,limits.motorYawAlpha??Infinity);
  const speeds=samples.map(p=>p.speedLimit);speeds[0]=0;speeds[n-1]=0;
  if(!Number.isFinite(accel)||!Number.isFinite(decel)||Math.max(...speeds)<=1e-6)return {time:null,peak:Math.max(...speeds),maxAlpha:0};
  for(let i=1;i<n;i++){const ds=samples[i].s-samples[i-1].s,k=Math.max(Math.abs(samples[i].curvature),Math.abs(samples[i-1].curvature)),a=Math.min(accel,k>1e-6?alpha/k:Infinity);speeds[i]=Math.min(speeds[i],Math.sqrt(Math.max(0,speeds[i-1]**2+2*a*ds)))}
  for(let i=n-2;i>=0;i--){const ds=samples[i+1].s-samples[i].s,k=Math.max(Math.abs(samples[i].curvature),Math.abs(samples[i+1].curvature)),a=Math.min(decel,k>1e-6?alpha/k:Infinity);speeds[i]=Math.min(speeds[i],Math.sqrt(Math.max(0,speeds[i+1]**2+2*a*ds)))}
  let time=0,maxAlpha=0;
  for(let i=1;i<n;i++){const ds=samples[i].s-samples[i-1].s,avg=(speeds[i]+speeds[i-1])/2,dt=avg>1e-6?ds/avg:0;samples[i].velocity=speeds[i];samples[i].time=time+dt;const w0=samples[i-1].curvature*speeds[i-1],w1=samples[i].curvature*speeds[i];if(dt>1e-6)maxAlpha=Math.max(maxAlpha,Math.abs(w1-w0)/dt);time+=dt}
  samples[0].velocity=0;samples[0].time=0;return {time,peak:Math.max(...speeds),maxAlpha};
}
export function planRoute({config={},points=[],intakeDeployed=false,obstacles=FIELD_OBSTACLES,field=FIELD}={}) {
  const clean=points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),robot=robotModel(config,intakeDeployed);
  if(!robot)return {valid:false,error:'Set robot length and width in Robot Settings first.'};
  if(clean.length<2)return {valid:false,error:'Place a start and at least one waypoint.',robot};
  const geometry=pathGeometry(clean),limits=driveLimits(config);speedCaps(geometry.samples,config,limits,robot,obstacles);
  const motion=parameterize(geometry.samples,config,limits),collision=collisionCheck(geometry.samples,robot,obstacles,field);
  const warnings=[];
  if(!limits.mass)warnings.push('Robot mass missing: motor-force and tipping estimates unavailable.');
  if(!positive(config.wheelCoF))warnings.push('Wheel-carpet friction missing: traction limit unavailable.');
  if(!limits.accel)warnings.push('Acceleration missing: enter measured acceleration or motor specifications.');
  if(!positive(config.measuredMaxSpeedMps))warnings.push('Speed uses theoretical no-load motor speed. Measure speed on carpet.');
  if(config.fieldOrigin==='custom'&&(!Number.isFinite(Number(config.fieldOriginOffsetXM))||!Number.isFinite(Number(config.fieldOriginOffsetYM))))warnings.push('Custom export origin requires both X and Y offsets.');
  if(!positive(config.pathMaxSpeedMps)&&!positive(config.measuredMaxSpeedMps)&&!(positive(config.motorFreeRpm)&&positive(config.driveReduction)&&positive(config.wheelDiameterM)))warnings.push('Speed limit missing: route timing cannot be calculated.');
  if(!collision.clear)warnings.push('The configured robot footprint intersects a field obstacle or field boundary.');
  if(collision.terrain.some(x=>x.includes('bump')))warnings.push('Route crosses a BUMP: speed is capped, but ramp dynamics and traction are simplified.');
  if(collision.terrain.some(x=>x.includes('underpass')))warnings.push('Route passes beneath a TRENCH using the configured robot height and width clearance.');
  if(intakeDeployed&&!positive(config.intakeDeployedLengthM))warnings.push('Intake marked deployed but extension length is missing.');
  if(positive(config.intakeDeployTimeS))warnings.push('Intake deployment time is not scheduled; add mechanism actions before treating total time as complete.');
  if((positive(config.canUtilizationPct)||0)>80)warnings.push('CAN utilization is above 80%; validate control-loop timing under full robot load.');
  if((positive(config.controlPeriodMs)||0)>20)warnings.push('Configured control period exceeds 20 ms; controller response may reduce practical path accuracy.');
  const maxAlpha=Math.min(positive(config.pathMaxAngularAccelRadS2)||positive(config.maxAngularAccelRadS2)||Infinity,limits.motorYawAlpha??Infinity);
  if(Number.isFinite(maxAlpha)&&motion.maxAlpha>maxAlpha*1.05)warnings.push('Generated angular acceleration exceeds the configured limit; reduce speed or smooth the route.');
  return {valid:true,points:geometry.samples,waypoints:clean.map(p=>({x:p.x,y:p.y})),routeLength:geometry.length,robot,collision,motion,limits,warnings,
    stats:{peakSpeed:motion.peak,estimatedTime:motion.time,maximumAngularAcceleration:motion.maxAlpha,terrain:collision.terrain,localizationMargin:robot.uncertaintyMargin}};
}


function exportOrigin(config,field){const origin=config.fieldOrigin||'blue',x=origin==='center'?field.length/2:origin==='custom'?Number(config.fieldOriginOffsetXM):0,y=origin==='center'?field.width/2:origin==='custom'?Number(config.fieldOriginOffsetYM):0;if(origin==='custom'&&(!Number.isFinite(x)||!Number.isFinite(y)))throw new Error('Custom field origin requires X and Y offsets in meters.');return {x,y}}
function exportStates(result,config={},field=FIELD){if(!result?.valid||!Number.isFinite(result.motion?.time)||!result.collision?.clear)throw new Error('A timed, collision-clear trajectory is required for export.');const offset=exportOrigin(config,field);return result.points.map(p=>({time:p.time,x:p.x-offset.x,y:p.y-offset.y,heading:p.heading,velocity:p.velocity,curvature:p.curvature,omega:p.curvature*p.velocity}))}
export function trajectoryJson(result,config={},field=FIELD){const states=exportStates(result,config,field);return JSON.stringify({schema:'bionicautos.trajectory.v1',robot:config.name||null,coordinateFrame:config.fieldOrigin||'blue',field:{lengthM:field.length,widthM:field.width},units:{time:'s',position:'m',heading:'rad',velocity:'m/s',curvature:'1/m',angularVelocity:'rad/s'},states},null,2)+'\n'}
export function trajectoryJava(result,config={},field=FIELD,className='BionicAutosTrajectory'){const states=exportStates(result,config,field),safe=String(className);if(!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(safe))throw new Error('Java class name is invalid.');const rows=states.map(s=>'    {'+[s.time,s.x,s.y,s.heading,s.velocity,s.curvature,s.omega].map(n=>Number(n).toFixed(6)).join(', ')+'}').join(',\n');return '/* Generated by BionicAutos. Units: s, m, rad, m/s, 1/m, rad/s.\n * Verify field origin and robot code before deployment.\n */\npublic final class '+safe+' {\n  public static final String[] COLUMNS = {"time_s","x_m","y_m","heading_rad","velocity_mps","curvature_per_m","omega_rad_s"};\n  public static final double[][] STATES = {\n'+rows+'\n  };\n  private '+safe+'() {}\n}\n'}
export function pathPlannerPath(result,config={},field=FIELD,events=[]){if(!result?.valid||!Number.isFinite(result.motion?.time)||!result.collision?.clear)throw new Error('A timed, collision-clear trajectory is required for PathPlanner export.');const pts=result.waypoints?.length>=2?result.waypoints:result.points.filter((p,i)=>i===0||i===result.points.length-1).map(p=>({x:p.x,y:p.y}));if(pts.length<2)throw new Error('At least two route waypoints are required.');const offset=exportOrigin(config,field),p=pts.map(v=>({x:v.x-offset.x,y:v.y-offset.y})),next=Array(p.length).fill(null),prev=Array(p.length).fill(null);for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],before=p[Math.max(0,i-1)],after=p[Math.min(p.length-1,i+2)],dx1=i===0?(b.x-a.x)/3:(b.x-before.x)/6,dy1=i===0?(b.y-a.y)/3:(b.y-before.y)/6,dx2=i+2>=p.length?(b.x-a.x)/3:(after.x-a.x)/6,dy2=i+2>=p.length?(b.y-a.y)/3:(after.y-a.y)/6;next[i]={x:a.x+dx1,y:a.y+dy1};prev[i+1]={x:b.x-dx2,y:b.y-dy2}}const headings=p.map((v,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];return Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI});const waypoints=p.map((anchor,i)=>({anchor,prevControl:prev[i],nextControl:next[i],isLocked:false,linkedName:null}));const maxVelocity=positive(config.pathMaxSpeedMps)||result.motion.peak,maxAcceleration=positive(config.pathMaxAccelMps2)||positive(config.maxAccelerationMps2)||positive(result.limits.accel)||1,maxAngularVelocity=(positive(config.pathMaxAngularSpeedRadS)||positive(config.maxAngularSpeedRadS)||Math.PI*3)*180/Math.PI,maxAngularAcceleration=(positive(config.pathMaxAngularAccelRadS2)||positive(config.maxAngularAccelRadS2)||Math.PI*4)*180/Math.PI;return {version:'2025.0',waypoints,rotationTargets:p.slice(1,-1).map((_,i)=>({waypointRelativePos:i+1,rotationDegrees:headings[i+1]})),constraintZones:[],pointTowardsZones:[],eventMarkers:events.filter(e=>Number.isFinite(Number(e.waypointRelativePos))&&Number(e.waypointRelativePos)>=0&&Number(e.waypointRelativePos)<=p.length-1&&/^[A-Za-z0-9_. -]{1,80}$/.test(e.name||'')).map(e=>({name:e.name,waypointRelativePos:Number(e.waypointRelativePos),endWaypointRelativePos:null,command:{type:'sequential',data:{commands:[{type:'named',data:{name:e.name}}]}}})),globalConstraints:{maxVelocity,maxAcceleration,maxAngularVelocity,maxAngularAcceleration,nominalVoltage:positive(config.nominalVoltageV)||12,unlimited:false},goalEndState:{velocity:0,rotation:headings.at(-1)},reversed:false,folder:null,idealStartingState:{velocity:0,rotation:headings[0]},useDefaultConstraints:false}}
export function trajectoryCsv(result,config={},field=FIELD) {
  if(!result?.valid||!Number.isFinite(result.motion?.time)||!result.collision?.clear) {
    throw new Error('A timed, collision-clear trajectory is required for export.');
  }
  const rows=['time_s,x_m,y_m,heading_rad,velocity_mps,curvature_per_m,omega_rad_s'];
  const origin=config.fieldOrigin||'blue';
  const offsetX=origin==='center'?field.length/2:origin==='custom'?Number(config.fieldOriginOffsetXM):0;
  const offsetY=origin==='center'?field.width/2:origin==='custom'?Number(config.fieldOriginOffsetYM):0;
  if(origin==='custom'&&(!Number.isFinite(offsetX)||!Number.isFinite(offsetY)))throw new Error('Custom field origin requires X and Y offsets in meters.');
  for(const p of result.points) {
    const values=[p.time,p.x-offsetX,p.y-offsetY,p.heading,p.velocity,p.curvature,p.curvature*p.velocity];
    rows.push(values.map(n=>Number(n).toFixed(6)).join(','));
  }
  return rows.join('\n')+'\n';
}
