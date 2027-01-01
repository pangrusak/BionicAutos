import test from 'node:test';
import assert from 'node:assert/strict';
import { planRoute, trajectoryCsv, trajectoryJson, trajectoryJava, pathPlannerPath, getFieldModel } from './planner-core.mjs';

const baseConfig={
  name:'Test robot',driveType:'swerve',massKg:55,lengthM:0.8,widthM:0.8,heightM:0.5,
  wheelbaseM:0.62,trackWidthM:0.62,cgHeightM:0.28,wheelCoF:1.0,
  measuredMaxSpeedMps:3.5,maxAccelerationMps2:2.0,maxDecelerationMps2:2.2,
  maxAngularSpeedRadS:5,maxAngularAccelRadS2:8,maxCentripetalAccelMps2:3.0,
  pathMaxSpeedMps:3.0,pathMaxAccelMps2:2.0,pathMaxDecelMps2:2.2,
  moduleCount:4,frontModuleX:0.31,rearModuleX:-0.31,leftModuleY:0.31,rightModuleY:-0.31
};

test('creates a finite trajectory for a valid straight route',()=>{
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.4,y:4}]});
  assert.equal(result.valid,true);
  assert.ok(result.routeLength>1.1&&result.routeLength<1.3);
  assert.ok(Number.isFinite(result.motion.time)&&result.motion.time>0);
  assert.equal(result.collision.clear,true);
});

test('detects the configured robot rectangle intersecting a hub',()=>{
  const result=planRoute({config:baseConfig,points:[{x:3.4,y:4.034},{x:5.8,y:4.034}]});
  assert.equal(result.valid,true);
  assert.ok(result.collision.obstacles.includes('Blue HUB'));
});

test('detects a robot footprint extending beyond the field boundary',()=>{
  const result=planRoute({config:baseConfig,points:[{x:0.25,y:4},{x:1.5,y:4}]});
  assert.equal(result.valid,true);
  assert.ok(result.collision.boundaries.includes('Field boundary'));
});

test('does not invent travel time when acceleration data is absent',()=>{
  const config={...baseConfig,maxAccelerationMps2:undefined,pathMaxAccelMps2:undefined,maxDecelerationMps2:undefined,pathMaxDecelMps2:undefined,wheelCoF:undefined,cgHeightM:undefined,wheelbaseM:undefined,trackWidthM:undefined,maxCentripetalAccelMps2:undefined};
  const result=planRoute({config,points:[{x:1.2,y:4},{x:2.4,y:4}]});
  assert.equal(result.motion.time,null);
  assert.ok(result.warnings.some(w=>w.includes('Acceleration missing')));
});

test('models the deployed intake as a front-only extension',()=>{
  const config={...baseConfig,intakeDeployedLengthM:0.5};
  const retracted=planRoute({config,points:[{x:1.2,y:4},{x:2.4,y:4}],intakeDeployed:false});
  const deployed=planRoute({config,points:[{x:1.2,y:4},{x:2.4,y:4}],intakeDeployed:true});
  assert.equal(retracted.robot.frontHalf,0.4);
  assert.equal(deployed.robot.frontHalf,0.9);
  assert.equal(deployed.robot.rearHalf,0.4);
});

test('curvature reduces the permitted speed on a turning path',()=>{
  const result=planRoute({config:{...baseConfig,maxCentripetalAccelMps2:0.6,maxAngularSpeedRadS:1.2},points:[{x:1.5,y:2},{x:2.5,y:3},{x:3.5,y:2}]});
  assert.equal(result.valid,true);
  assert.ok(result.motion.peak<baseConfig.pathMaxSpeedMps);
});

test('treats bumps as traversable terrain with a reduced speed cap',()=>{
  const result=planRoute({config:baseConfig,points:[{x:3.5,y:1.25},{x:5.7,y:1.25}]});
  assert.equal(result.valid,true);
  assert.equal(result.collision.clear,true);
  assert.ok(result.collision.terrain.includes('Blue bump'));
  assert.ok(result.motion.peak<=1.01);
});

test('allows a robot under the trench only when height and opening width fit',()=>{
  const result=planRoute({config:baseConfig,points:[{x:4.66,y:1.4},{x:4.66,y:2.4}]});
  assert.equal(result.valid,true);
  assert.equal(result.collision.clear,true);
  assert.ok(result.collision.terrain.some(x=>x.includes('underpass')));
  const tooTall=planRoute({config:{...baseConfig,heightM:0.7},points:[{x:4.66,y:1.4},{x:4.66,y:2.4}]});
  assert.ok(tooTall.collision.obstacles.includes('Blue trench'));
});

test('uses motor torque and yaw inertia to estimate angular acceleration',()=>{
  const config={...baseConfig,motorFreeRpm:6000,motorStallTorqueNm:7,motorStallCurrentA:366,driveReduction:6.75,wheelDiameterM:0.1016,motorsPerModule:1,driveCurrentLimitA:40,driveEfficiency:0.85,controllerEfficiency:0.95,momentInertiaKgM2:8,batteryResistanceOhm:0.02,nominalVoltageV:12,minOperatingVoltageV:7};
  const result=planRoute({config,points:[{x:1.5,y:2},{x:2.5,y:3},{x:3.5,y:2}]});
  assert.ok(Number.isFinite(result.limits.motorA)&&result.limits.motorA>0);
  assert.ok(Number.isFinite(result.limits.motorYawAlpha)&&result.limits.motorYawAlpha>0);
});

test('limits swerve path speed using steering free speed and reduction',()=>{
  const points=[{x:1.5,y:2},{x:2.5,y:3},{x:3.5,y:2}];
  const normal=planRoute({config:baseConfig,points});
  const slowSteering=planRoute({config:{...baseConfig,steerFreeRpm:60,steerReduction:10},points});
  assert.ok(slowSteering.motion.peak<normal.motion.peak);
});

test('inflates collision clearance using localization uncertainty',()=>{
  const points=[{x:3.5,y:4.034},{x:3.51,y:4.034}];
  const nominal=planRoute({config:baseConfig,points});
  const uncertain=planRoute({config:{...baseConfig,poseStdDevXM:0.05,poseStdDevYM:0.05},points});
  assert.equal(nominal.collision.clear,true);
  assert.equal(uncertain.collision.clear,false);
  assert.ok(uncertain.robot.uncertaintyMargin>0.2);
});

test('exports sampled timed states as a machine-readable CSV',()=>{
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.4,y:4}]});
  const csv=trajectoryCsv(result);
  const lines=csv.trim().split('\n');
  assert.equal(lines[0],'time_s,x_m,y_m,heading_rad,velocity_mps,curvature_per_m,omega_rad_s');
  assert.equal(lines.length,result.points.length+1);
  assert.match(lines[1],/^0\.000000,/);
  assert.throws(()=>trajectoryCsv({...result,collision:{clear:false}}));
});

test('selects the correct official field dimensions and perimeter coordinates',()=>{
  const andymark=getFieldModel('andymark'),welded=getFieldModel('welded');
  assert.ok(andymark.field.length<16.52&&andymark.field.length>16.50);
  assert.ok(welded.field.length>16.53&&welded.field.length<16.55);
  const blueHub=andymark.obstacles.find(o=>o.id==='blue-hub');
  const redHub=andymark.obstacles.find(o=>o.id==='red-hub');
  assert.ok(blueHub.x<redHub.x);
  assert.ok(Math.abs((blueHub.x+blueHub.w/2)-4.61)<0.02);
  assert.ok(Math.abs((redHub.x+redHub.w/2)-11.90)<0.02);
});

test('exports center and custom field origins without changing planner coordinates',()=>{
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.4,y:4}]});
  const field=getFieldModel('welded').field;
  const center=trajectoryCsv(result,{fieldOrigin:'center'},field).split('\n')[1].split(',');
  assert.ok(Math.abs(Number(center[1])-(1.2-field.length/2))<1e-5);
  assert.ok(Math.abs(Number(center[2])-(4-field.width/2))<1e-5);
  const custom=trajectoryCsv(result,{fieldOrigin:'custom',fieldOriginOffsetXM:1,fieldOriginOffsetYM:2},field).split('\n')[1].split(',');
  assert.ok(Math.abs(Number(custom[1])-0.2)<1e-5);
  assert.ok(Math.abs(Number(custom[2])-2)<1e-5);
  assert.throws(()=>trajectoryCsv(result,{fieldOrigin:'custom'},field));
});

test('uses CAD-derived polygon footprints for collision checks',()=>{
  const field=getFieldModel('andymark').field;
  const obstacle={id:'cad-wall',name:'CAD-derived wall',polygon:[{x:1.75,y:3.55},{x:1.95,y:3.55},{x:1.95,y:4.45},{x:1.75,y:4.45}]};
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.4,y:4}],obstacles:[obstacle],field});
  assert.ok(result.collision.obstacles.includes('CAD-derived wall'));
});

test('uses CAD polygon terrain for bump speed caps',()=>{
  const field=getFieldModel('andymark').field;
  const obstacle={id:'cad-bump',name:'CAD-derived BUMP',kind:'bump',polygon:[{x:1.8,y:3.5},{x:2.5,y:3.5},{x:2.5,y:4.5},{x:1.8,y:4.5}]};
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.8,y:4}],obstacles:[obstacle],field});
  assert.equal(result.collision.clear,true);
  assert.ok(result.collision.terrain.includes('CAD-derived BUMP'));
  assert.ok(result.motion.peak<=1.01);
});

test('uses CAD vertical extents to distinguish overhead geometry from robot-height obstacles',()=>{
  const field=getFieldModel('andymark').field,points=[{x:1.2,y:4},{x:2.4,y:4}];
  const overhead={name:'Overhead beam',polygon:[{x:1.75,y:3.55},{x:1.95,y:3.55},{x:1.95,y:4.45},{x:1.75,y:4.45}],zMin:1.2,zMax:1.5};
  const low={...overhead,name:'Low rail',zMin:.1,zMax:.3};
  const clear=planRoute({config:baseConfig,points,field,obstacles:[overhead]});
  const blocked=planRoute({config:baseConfig,points,field,obstacles:[low]});
  assert.equal(clear.collision.clear,true);
  assert.ok(blocked.collision.obstacles.includes('Low rail'));
});
test('exports a valid PathPlanner 2025 path structure with Bézier controls',()=>{
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.4,y:4},{x:3.2,y:4.8}]});
  const path=pathPlannerPath(result,baseConfig);
  assert.equal(path.version,'2025.0');
  assert.equal(path.waypoints.length,3);
  assert.equal(path.waypoints[0].prevControl,null);
  assert.ok(path.waypoints[0].nextControl);
  assert.ok(path.waypoints[1].prevControl&&path.waypoints[1].nextControl);
  assert.equal(path.waypoints[2].nextControl,null);
  assert.equal(path.globalConstraints.maxVelocity,baseConfig.pathMaxSpeedMps);
});
test('exports machine-readable trajectory JSON and compilable Java source shape',()=>{
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.4,y:4}]});
  const json=JSON.parse(trajectoryJson(result,baseConfig));
  assert.equal(json.schema,'bionicautos.trajectory.v1');
  assert.equal(json.states.length,result.points.length);
  const java=trajectoryJava(result,baseConfig);
  assert.match(java,/public final class BionicAutosTrajectory/);
  assert.match(java,/public static final double\[\]\[\] STATES/);
  assert.throws(()=>trajectoryJava(result,baseConfig,undefined,'not-valid'));
});

test('exports named mechanism commands as PathPlanner event markers',()=>{
  const result=planRoute({config:baseConfig,points:[{x:1.2,y:4},{x:2.4,y:4},{x:3.2,y:4.8}]});
  const path=pathPlannerPath(result,baseConfig, getFieldModel('andymark').field,[{name:'DeployIntake',waypointRelativePos:1}]);
  assert.equal(path.eventMarkers.length,1);
  assert.equal(path.eventMarkers[0].name,'DeployIntake');
  assert.equal(path.eventMarkers[0].command.type,'sequential');
  assert.equal(path.eventMarkers[0].command.data.commands[0].type,'named');
  assert.equal(path.eventMarkers[0].command.data.commands[0].data.name,'DeployIntake');
});
