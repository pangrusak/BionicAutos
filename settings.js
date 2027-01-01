const STORAGE_KEY='bionicautos.robotConfig.v1';
const groups=[
{title:'Robot identity',desc:'Keep profiles identifiable when comparing configurations.',fields:[
['name','Robot / configuration name','text','', 'e.g. 2026 competition robot','Name this configuration.'],
['version','Configuration version','text','', 'e.g. CAD rev C / practice 04','Record the CAD or measurement revision.'],
['notes','Notes / source','text','', 'Measurement date, scale, test conditions…','Record where values came from.']]},
{title:'Physical dimensions and mass',desc:'Measure the complete robot in its competition configuration.',fields:[
['massKg','Total mass','number','kg','', 'Robot, battery, bumpers, and mechanisms in match configuration.'],
['chassisMassKg','Chassis + drivetrain mass','number','kg','', 'Optional breakdown; included in total mass.'],
['batteryMassKg','Battery mass','number','kg','', 'Optional breakdown; included in total mass.'],
['bumperMassKg','Bumper assembly mass','number','kg','', 'Optional breakdown; included in total mass.'],
['lengthM','Overall length','number','m','', 'Maximum front-to-back envelope, including bumpers.'],
['widthM','Overall width','number','m','', 'Maximum side-to-side envelope, including bumpers.'],
['heightM','Overall height','number','m','', 'Maximum height in the specified configuration.'],
['bumperThicknessM','Bumper thickness','number','m','', 'Use actual measured bumper thickness.'],
['cgHeightM','Center of gravity height','number','m','', 'Estimate or measure with a documented method.'],
['cgForwardM','CG offset forward from robot center','number','m','', 'Positive is toward the robot front.'],
['cgLeftM','CG offset left from robot center','number','m','', 'Positive is toward the robot left.'],
['momentInertiaKgM2','Yaw moment of inertia','number','kg·m²','', 'Measured or CAD-derived around the vertical axis.']]},
{title:'Drivetrain geometry',desc:'Geometry and wheel properties used by kinematics and collision checks.',fields:[
['driveType','Drivetrain type','select','','','Choose the actual drivetrain.',[['','Select drivetrain'],['swerve','Swerve'],['differential','Differential / tank'],['mecanum','Mecanum'],['other','Other']]],
['wheelDiameterM','Effective wheel diameter','number','m','', 'Loaded rolling diameter is better than catalog nominal diameter.'],
['wheelbaseM','Wheelbase','number','m','', 'Distance between front and rear wheel/module centers.'],
['trackWidthM','Track width','number','m','', 'Left-to-right wheel/module center distance.'],
['frontModuleX','Front module X from robot center','number','m','', 'Swerve module center position; positive toward front.'],
['rearModuleX','Rear module X from robot center','number','m','', 'Swerve module center position; negative toward rear.'],
['leftModuleY','Left module Y from robot center','number','m','', 'Swerve module center position; positive toward left.'],
['rightModuleY','Right module Y from robot center','number','m','', 'Swerve module center position; negative toward right.'],
['moduleCount','Number of drive modules / wheels','number','count','', 'For swerve, usually four; enter actual count.'],
['driveReduction','Drive reduction ratio','number','motor:wheel','', 'Motor rotations per wheel rotation.'],
['wheelCoF','Wheel-carpet coefficient of friction','number','', '', 'Measured estimate; varies with wheel material and carpet.'],
['driveEfficiency','Drivetrain mechanical efficiency','number','ratio','', '0–1 estimate. Do not confuse this with motor controller efficiency.']]},
{title:'Drive motors and electrical limits',desc:'Use the motor datasheet and the actual wiring/current-limit configuration.',fields:[
['motorModel','Drive motor model','text','','','e.g. Kraken X60, NEO Vortex, Falcon 500.'],
['steerMotorModel','Steering motor model','text','','','Swerve steering motor, if applicable.'],
['steerReduction','Steering reduction ratio','number','motor:azimuth','', 'Steering motor rotations per module revolution.'],
['steerFreeRpm','Steering motor free speed','number','RPM','', 'Datasheet free speed.'],
['steerCurrentLimitA','Steering current limit','number','A','', 'Configured per steering controller.'],
['steerEncoderOffsetDeg','Steering encoder offset','number','degrees','', 'Calibrated zero offset for module alignment. Record per module in notes if offsets differ.'],
['motorsPerModule','Drive motors per module / side','number','count','', 'Actual motor count contributing to each driven wheel or side.'],
['motorFreeRpm','Motor free speed','number','RPM','', 'At the voltage used by the datasheet.'],
['motorStallTorqueNm','Motor stall torque','number','N·m','', 'Per motor, at the datasheet voltage.'],
['motorStallCurrentA','Motor stall current','number','A','', 'Per motor.'],
['driveCurrentLimitA','Drive current limit','number','A','', 'Configured limit per motor controller.'],
['nominalVoltageV','Nominal battery voltage','number','V','', 'Usually 12 V class; enter the measured/nominal value.'],
['minOperatingVoltageV','Minimum expected loaded voltage','number','V','', 'Use a realistic logged value under acceleration.'],
['batteryResistanceOhm','Battery + wiring internal resistance','number','Ω','', 'Estimate from voltage/current logs if available.'],
['controllerEfficiency','Motor controller efficiency','number','ratio','', 'Optional estimate from controller documentation or testing.']]},
{title:'Motion constraints',desc:'Prefer measured robot performance. These values cap what the planner is allowed to command.',fields:[
['measuredMaxSpeedMps','Measured maximum translation speed','number','m/s','', 'Best measured speed on carpet with a healthy battery.'],
['maxAccelerationMps2','Maximum translation acceleration','number','m/s²','', 'Sustainable tested acceleration, not a theoretical peak.'],
['maxDecelerationMps2','Maximum braking deceleration','number','m/s²','', 'Measured stopping capability; positive magnitude.'],
['maxAngularSpeedRadS','Maximum angular speed','number','rad/s','', 'Maximum tested yaw rate.'],
['maxAngularAccelRadS2','Maximum angular acceleration','number','rad/s²','', 'Tested yaw acceleration.'],
['maxCentripetalAccelMps2','Maximum centripetal acceleration','number','m/s²','', 'Optional tested lateral acceleration limit.'],
['bumpSpeedCapMps','BUMP crossing speed cap','number','m/s','', 'Planner speed cap while the robot footprint overlaps a BUMP. Start conservatively and tune from practice testing.'],
['pathMaxSpeedMps','Planner path speed cap','number','m/s','', 'Software cap. Keep at or below measured safe speed.'],
['pathMaxAccelMps2','Planner acceleration cap','number','m/s²','', 'Software cap. Keep at or below tested acceleration.'],
['pathMaxDecelMps2','Planner deceleration cap','number','m/s²','', 'Software cap.'],
['pathMaxAngularSpeedRadS','Planner angular speed cap','number','rad/s','', 'Software cap.'],
['pathMaxAngularAccelRadS2','Planner angular acceleration cap','number','rad/s²','', 'Software cap.'],
['rampTimeS','Measured 0-to-max-speed time','number','s','', 'Optional measured full-throttle ramp time.']]},
{title:'Localization, sensors and control',desc:'Sensor placement and delays affect pose estimation and path following.',fields:[
['gyroModel','Gyro / IMU model','text','','','e.g. navX, Pigeon 2.0, built-in IMU.'],
['gyroOffsetX','Gyro position X from robot center','number','m','', 'Positive toward front.'],
['gyroOffsetY','Gyro position Y from robot center','number','m','', 'Positive toward left.'],
['encoderResolution','Drive encoder resolution','number','counts/rev','', 'Specify whether this is motor-side or wheel-side in notes.'],
['encoderLocation','Encoder measurement point','select','','','Where wheel distance is measured.',[['','Select location'],['motor','Motor shaft'],['wheel','Wheel output'],['integrated','Integrated controller sensor'],['other','Other']]],
['cameraModel','Vision camera / localization system','text','','','Camera name and model.'],
['cameraLatencyMs','Vision pipeline latency','number','ms','', 'Measured capture-to-result delay.'],
['poseStdDevXM','Pose X standard deviation','number','m','', 'Typical localization uncertainty, not best-case precision.'],
['poseStdDevYM','Pose Y standard deviation','number','m','', 'Typical localization uncertainty.'],
['poseStdDevThetaRad','Pose heading standard deviation','number','rad','', 'Typical heading uncertainty.'],
['controlPeriodMs','Robot control loop period','number','ms','', 'Actual periodic loop period.'],
['canUtilizationPct','CAN bus utilization','number','%','', 'Observed typical utilization, 0–100.']]},
{title:'Mechanisms and autonomous actions',desc:'Add mechanism envelopes, speeds, delays, and operating constraints that can affect a route.',fields:[
['intakeMassKg','Intake assembly mass','number','kg','', 'Mass included in total robot mass; recorded separately for configuration.'],
['intakeDeployedLengthM','Intake deployed extension','number','m','', 'Extra forward envelope when deployed; planner adds it ahead of the robot.'],
['intakeDeployTimeS','Intake deploy / retract time','number','s','', 'Measured full motion time.'],
['intakeMaxSpeedMps','Intake conveyor / roller surface speed','number','m/s','', 'Surface speed, if applicable.'],
['shooterWheelRpm','Shooter / scoring wheel speed','number','RPM','', 'Only if applicable to your robot design.'],
['mechanismMotorModel','Mechanism motor model(s)','text','','','List models and which mechanism each drives.'],
['mechanismCurrentLimitA','Mechanism current limit','number','A','', 'Per controller unless notes specify otherwise.'],
['mechanismActuationDelayS','Typical mechanism actuation delay','number','s','', 'Command-to-ready delay for autonomous timing.'],
['mechanismClearanceHeightM','Mechanism maximum height','number','m','', 'Height of the mechanism in its most extended state.'],
['fuelCapacity','FUEL capacity carried','number','count','', 'Maximum game pieces the robot can hold, if applicable.'],
['mechanismNotes','Mechanism details','text','','','List subsystem limits, interlocks, and required action sequencing.']]},
{title:'Software and field assumptions',desc:'Record the coordinate conventions and software constraints used by the planner.',fields:[
['robotFrontConvention','Robot +X direction','select','','','Coordinate convention for robot-relative axes.',[['','Select convention'],['front','Toward robot front'],['other','Other (document in notes)']]],
['fieldOrigin','Field coordinate origin','select','','','Export origin. The planner canvas always uses FIRST AprilTag coordinates.',[['','FIRST AprilTag origin'],['blue','FIRST AprilTag origin'],['center','Field center'],['custom','Custom offset below']]],
['fieldOriginOffsetXM','Custom origin X offset','number','m','', 'Offset from the FIRST AprilTag origin, positive toward Red. Used only with Custom origin.'],
['fieldOriginOffsetYM','Custom origin Y offset','number','m','', 'Offset from the FIRST AprilTag origin, positive away from the scoring table. Used only with Custom origin.'],
['fieldPerimeterType','Event field perimeter','select','','','Choose the perimeter actually installed at your event. NE FIRST commonly uses AndyMark; confirm with the event field.',[['','Default to AndyMark'],['andymark','AndyMark perimeter'],['welded','Welded perimeter']]],
['fieldLengthM','Field length','number','m','', 'Use official season field dimensions.'],
['fieldWidthM','Field width','number','m','', 'Use official season field dimensions.'],
['softwareStack','Robot software / path stack','text','','','e.g. WPILib + PathPlanner, Choreo.'],
['configRevision','Robot code / constants revision','text','','','Git commit, tag, or deployment version.']]},
];
const root=document.querySelector('#settingsSections');
for(const [gi,g] of groups.entries()){const section=document.createElement('section');section.className='settings-section';const head=document.createElement('div');head.className='section-head';const title=document.createElement('h2');title.textContent=g.title;const desc=document.createElement('p');desc.textContent=g.desc;head.append(title,desc);const grid=document.createElement('div');grid.className='field-grid';for(const f of g.fields){const [key,label,type,unit,placeholder,help,options]=f;const wrap=document.createElement('div');wrap.className='setting-field';const lab=document.createElement('label');lab.htmlFor=key;lab.textContent=label+(unit?' ('+unit+')':'');let input;if(type==='select'){input=document.createElement('select');for(const [v,t] of options){const op=document.createElement('option');op.value=v;op.textContent=t;input.append(op)}}else{input=document.createElement('input');input.type=type;if(type==='number'){input.step='any';input.inputMode='decimal'}input.placeholder=placeholder||'Not set'}input.id=key;input.dataset.key=key;input.autocomplete='off';const small=document.createElement('small');small.textContent=help;wrap.append(lab,input,small);grid.append(wrap)}section.append(head,grid);root.append(section)}
let config={schemaVersion:1,profileName:'',values:{}};
function load(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');if(saved&&saved.schemaVersion===1&&saved.values)config=saved}catch(e){console.warn('Could not read saved robot profile',e)}for(const el of document.querySelectorAll('[data-key]'))el.value=config.values[el.dataset.key]??'';updateSummary()}
function collect(){const values={};for(const el of document.querySelectorAll('[data-key]')){if(el.value!=='')values[el.dataset.key]=el.type==='number'?Number(el.value):el.value}return {schemaVersion:1,profileName:values.name||'Unnamed robot',updatedAt:new Date().toISOString(),values}}
function save(){config=collect();try{localStorage.setItem(STORAGE_KEY,JSON.stringify(config));document.querySelector('#saveStatus').textContent='Saved locally · '+new Date().toLocaleTimeString()}catch(e){document.querySelector('#saveStatus').textContent='Could not save in this browser'}updateSummary()}
function fmt(v,u,d=2){return Number.isFinite(v)?v.toFixed(d)+' '+u:'Not set'}
function updateSummary(){const v=config.values||{};document.querySelector('#summaryMass').textContent=fmt(Number(v.massKg),'kg',1);document.querySelector('#summaryWheel').textContent=fmt(Number(v.wheelDiameterM)*100,'cm',1);document.querySelector('#summaryDrive').textContent=v.driveType?({swerve:'Swerve',differential:'Differential',mecanum:'Mecanum',other:'Other'}[v.driveType]||v.driveType):'Not set';let speed=NaN;if(Number(v.motorFreeRpm)>0&&Number(v.driveReduction)>0&&Number(v.wheelDiameterM)>0){speed=(Number(v.motorFreeRpm)/Number(v.driveReduction))*Math.PI*Number(v.wheelDiameterM)/60}if(Number(v.measuredMaxSpeedMps)>0)speed=Number(v.measuredMaxSpeedMps);document.querySelector('#summarySpeed').textContent=fmt(speed,'m/s',2)+(Number.isFinite(speed)&&!v.measuredMaxSpeedMps?'*':'')}
function validate(){let ok=true;for(const el of document.querySelectorAll('input[type=number]')){el.classList.remove('invalid');if(el.value!==''&&(!Number.isFinite(Number(el.value))||(el.min!==''&&Number(el.value)<Number(el.min)))){el.classList.add('invalid');ok=false}}const pct=['canUtilizationPct'];for(const k of pct){const el=document.querySelector('[data-key="'+k+'"]');if(el.value!==''&&(Number(el.value)<0||Number(el.value)>100)){el.classList.add('invalid');ok=false}}return ok}
root.addEventListener('input',e=>{if(e.target.matches('[data-key]')){if(validate())save();else document.querySelector('#saveStatus').textContent='Check highlighted values'}});root.addEventListener('change',e=>{if(e.target.matches('[data-key]')){if(validate())save();else document.querySelector('#saveStatus').textContent='Check highlighted values'}});
document.querySelector('#exportBtn').addEventListener('click',()=>{const data=collect(),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='bionicautos-robot-config.json';a.click();URL.revokeObjectURL(url)});
document.querySelector('#importBtn').addEventListener('click',()=>document.querySelector('#importFile').click());document.querySelector('#importFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const incoming=JSON.parse(await file.text());if(incoming.schemaVersion!==1||!incoming.values||typeof incoming.values!=='object')throw Error('Unsupported configuration file');config=incoming;for(const el of document.querySelectorAll('[data-key]'))el.value=config.values[el.dataset.key]??'';if(validate())save();else throw Error('Some imported values are invalid')}catch(err){alert('Could not import robot profile: '+err.message)}e.target.value=''});
document.querySelector('#resetBtn').addEventListener('click',()=>{if(!confirm('Reset every robot setting in this browser? Export a backup first if you need it.'))return;localStorage.removeItem(STORAGE_KEY);config={schemaVersion:1,values:{}};for(const el of document.querySelectorAll('[data-key]'))el.value='';document.querySelector('#saveStatus').textContent='Profile reset';updateSummary()});
load();if(!localStorage.getItem(STORAGE_KEY))document.querySelector('#saveStatus').textContent='Changes save automatically in this browser';
