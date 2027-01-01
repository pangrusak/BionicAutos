const canvas=document.querySelector('#field'),ctx=canvas.getContext('2d'),alliance=document.querySelector('#alliance'),tool=document.querySelector('#tool'),count=document.querySelector('#count');
const FIELD={length:16.54,width:8.07},STORAGE_KEY='bionicautos.robotConfig.v1';
let start=null,points=[],robotConfig=null,profileError='';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(key)=>{const n=Number(robotConfig?.values?.[key]);return Number.isFinite(n)&&n>0?n:null};
const obstacles=[
{x:4.14,y:2.15,w:.96,h:3.78,name:'Red HUB'},
{x:11.44,y:2.15,w:.96,h:3.78,name:'Blue HUB'},
{x:7.42,y:2,w:1.7,h:4.05,name:'Center FUEL staging'},
{x:.16,y:1.9,w:.68,h:1.08,name:'Red OUTPOST'},
{x:15.7,y:5.08,w:.68,h:1.08,name:'Blue OUTPOST'},
{x:.42,y:.65,w:.72,h:.55,name:'Red DEPOT'},
{x:15.4,y:6.87,w:.72,h:.55,name:'Blue DEPOT'},
...[[4.62,1.25],[4.62,6.82],[11.92,1.25],[11.92,6.82]].map(([x,y])=>({x:x-.92,y:y-.34,w:1.84,h:.68,name:'BUMP'})),
...[[3.25,1.25],[3.25,6.82],[13.29,1.25],[13.29,6.82]].map(([x,y])=>({x:x-.83,y:y-.28,w:1.66,h:.56,name:'TRENCH'}))
];
function readProfile(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');if(saved?.schemaVersion===1&&saved.values){robotConfig=saved;profileError=''}else{robotConfig=null;profileError='No valid robot profile found'}}catch(e){robotConfig=null;profileError='Could not read robot profile'} }
function dims(){const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.width/FIELD.length*FIELD.width*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function xy(x,y){return [x/FIELD.length*canvas.clientWidth,y/FIELD.width*canvas.clientWidth]}
function rect(x,y,w,h,fill,stroke){const p=xy(x,y),s=canvas.clientWidth/FIELD.length;ctx.fillStyle=fill;ctx.fillRect(p[0],p[1],w*s,h*s);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.strokeRect(p[0],p[1],w*s,h*s)}}
function circle(x,y,r,fill,stroke){const p=xy(x,y),s=canvas.clientWidth/FIELD.length;ctx.beginPath();ctx.arc(p[0],p[1],r*s,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function line(a,b,color,width=2){const p=xy(...a),q=xy(...b);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function text(t,x,y,size=12,color='#dce8dc',align='center'){const p=xy(x,y),s=canvas.clientWidth/FIELD.length;ctx.fillStyle=color;ctx.font=\`700 \${size}px system-ui\`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,p[0],p[1])}
const flip=p=>alliance.value==='red'?[FIELD.length-p[0],FIELD.width-p[1]]:p;
function drawRobot(){if(!start)return;const length=num('lengthM'),width=num('widthM');if(!length||!width)return;const p=flip(start),s=canvas.clientWidth/FIELD.length;ctx.save();ctx.translate(p[0]*s,p[1]*s);const next=points[0]?flip(points[0]):null;if(next)ctx.rotate(Math.atan2((next[1]-p[1]),(next[0]-p[0])));ctx.fillStyle='#8fce69';ctx.strokeStyle='#17351d';ctx.lineWidth=2;ctx.fillRect(-length*s/2,-width*s/2,length*s,width*s);ctx.strokeRect(-length*s/2,-width*s/2,length*s,width*s);ctx.fillStyle='#17351d';ctx.font='700 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('4909',0,0);ctx.restore()}
function segmentDistance(a,b){return Math.hypot(b[0]-a[0],b[1]-a[1])}
function routeStats(){
 const path=start?[start,...points]:points.slice(),distance=path.slice(1).reduce((sum,p,i)=>sum+segmentDistance(path[i],p),0);
 const length=num('lengthM'),width=num('widthM'),radius=length&&width?Math.hypot(length,width)/2:null;
 let collisions=[];
 if(path.length>1&&radius){for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],steps=Math.max(2,Math.ceil(segmentDistance(a,b)/.04));for(let j=0;j<=steps;j++){const t=j/steps,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;for(const o of obstacles){const qx=clamp(x,o.x,o.x+o.w),qy=clamp(y,o.y,o.y+o.h);if(Math.hypot(x-qx,y-qy)<radius){collisions.push(o.name);break}}}}}
 const measured=num('measuredMaxSpeedMps'),rpm=num('motorFreeRpm'),ratio=num('driveReduction'),wheel=num('wheelDiameterM'),theory=rpm&&ratio&&wheel?rpm/ratio*Math.PI*wheel/60:null;
 const speed=num('pathMaxSpeedMps')||measured||theory,accel=num('pathMaxAccelMps2')||num('maxAccelerationMps2'),decel=num('pathMaxDecelMps2')||num('maxDecelerationMps2');
 let travel=null;if(distance===0)travel=0;else if(speed&&accel&&decel){const ramp=.5*speed*speed/accel+.5*speed*speed/decel;if(distance>=ramp)travel=distance/speed+speed/(2*accel)+speed/(2*decel);else{const peak=Math.sqrt(2*distance/(1/accel+1/decel));travel=peak/accel+peak/decel}}
 let turns=0;if(path.length>2){for(let i=1;i<path.length-1;i++){const a=path[i-1],b=path[i],c=path[i+1],h1=Math.atan2(b[1]-a[1],b[0]-a[0]),h2=Math.atan2(c[1]-b[1],c[0]-b[0]);let d=Math.abs(h2-h1);if(d>Math.PI)d=2*Math.PI-d;turns+=d}}
 const omega=num('pathMaxAngularSpeedRadS')||num('maxAngularSpeedRadS');if(travel!==null&&omega)travel+=turns/omega;
 return {path,distance,radius,collisions:[...new Set(collisions)],speed,travel,turns,hasDimensions:!!radius};
}
function updatePlannerReadout(){const s=routeStats(),status=document.querySelector('#plannerStatus'),metrics=document.querySelector('#plannerMetrics');if(!status||!metrics)return;const profile=robotConfig?.values||{};const profileName=profile.name||'Unnamed robot';status.textContent=robotConfig?'Profile loaded: '+profileName+' · '+(s.hasDimensions?'footprint active':'enter robot length + width'):'Robot profile not loaded. Open Robot Settings and save a profile.';const collision=s.path.length<2?'Add a start and waypoint':!s.hasDimensions?'Clearance check unavailable · set robot dimensions':s.collisions.length?'Potential collision: '+s.collisions.join(', '):'No overlap with approximate field obstacles';const duration=s.travel===null?'Not calculable':s.travel.toFixed(2)+' s';metrics.innerHTML='';for(const [label,value] of [['ROUTE DISTANCE',s.distance.toFixed(2)+' m'],['EST. TRAVEL TIME',duration],['PLANNER SPEED CAP',s.speed?s.speed.toFixed(2)+' m/s':'Not set'],['CLEARANCE CHECK',collision]]){const item=document.createElement('div'),k=document.createElement('span'),v=document.createElement('strong');k.className='label';k.textContent=label;v.textContent=value;item.append(k,v);metrics.append(item)}}
function draw(){const w=canvas.clientWidth,h=canvas.height/(devicePixelRatio||1);ctx.clearRect(0,0,w,h);ctx.fillStyle='#7d827b';ctx.fillRect(0,0,w,h);rect(0,0,FIELD.length,FIELD.width,'#a6a99e','#e1e4d9');rect(.12,.12,FIELD.length-.24,FIELD.width-.24,'#b9bbae','#59645a');rect(.12,.12,FIELD.length/2-.12,FIELD.width-.24,'#b5b8aa');rect(FIELD.length/2,.12,FIELD.length/2-.12,FIELD.width-.24,'#b5b8aa');line([FIELD.length/2,.12],[FIELD.length/2,FIELD.width-.12],'#858b80',1.5);
const red='#b63843',blue='#286caf';for(const [x,c,name] of [[4.62,red,'RED HUB'],[11.92,blue,'BLUE HUB']]){rect(x-.48,2.15,.96,3.78,c);rect(x-.58,3.56,1.16,.95,'#d5d8d0','#777f76');circle(x,4.035,.43,'#c4c9c1','#687168');circle(x,4.035,.25,'#aeb5ad','#657066');text(name,x,1.86,11,c);rect(x-.19,5.93,.38,.48,'#5c6260','#343b37');text('TOWER',x,6.52,9,'#38443b')}
rect(7.42,2,1.7,4.05,'#c9b96e','#9b8843');for(let r=0;r<12;r++)for(let c=0;c<6;c++)circle(7.56+c*.28,2.18+r*.31,.075,'#f0cf45');
rect(.16,1.9,.68,1.08,'#8b9189','#343d36');text('OUTPOST',.5,3.18,8);rect(15.7,5.08,.68,1.08,'#8b9189','#343d36');text('OUTPOST',16.04,4.88,8);rect(.42,.65,.72,.55,'#d2b94f','#776a37');text('DEPOT',.78,1.37,8);rect(15.4,6.87,.72,.55,'#d2b94f','#776a37');text('DEPOT',15.76,6.66,8);
for(const [x,y] of [[4.62,1.25],[4.62,6.82],[11.92,1.25],[11.92,6.82]])rect(x-.92,y-.34,1.84,.68,'#d2b84e','#8c7730');for(const [x,y] of [[3.25,1.25],[3.25,6.82],[13.29,1.25],[13.29,6.82]])rect(x-.83,y-.28,1.66,.56,'#737d76','#455149');
text('SCORING TABLE',FIELD.length/2,.02,10,'#26332b');text('RED ALLIANCE',1.2,4.05,10,red);text('BLUE ALLIANCE',15.3,4.05,10,blue);
if(points.length){ctx.beginPath();points.forEach((p,i)=>{const q=xy(...flip(p));i?ctx.lineTo(...q):ctx.moveTo(...q)});if(start){const q=xy(...flip(start));ctx.beginPath();ctx.moveTo(...q);points.forEach(p=>ctx.lineTo(...xy(...flip(p))))}ctx.strokeStyle='#4b8d3b';ctx.lineWidth=3;ctx.setLineDash([8,5]);ctx.stroke();ctx.setLineDash([]);points.forEach((p,i)=>{const q=flip(p);circle(q[0],q[1],.12,'#8fce69','#18351f');text(String(i+1),q[0],q[1],9,'#102015')})}
if(start){const q=flip(start);circle(q[0],q[1],.24,'#edf2e9','#315f2a');text('S',q[0],q[1],12,'#1d351b')}drawRobot();count.textContent=points.length+(start?' + start':'');updatePlannerReadout()}
canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),scale=FIELD.length/r.width,x=clamp((e.clientX-r.left)*scale,0,FIELD.length),y=clamp((e.clientY-r.top)*scale,0,FIELD.width),p=alliance.value==='red'?[FIELD.length-x,FIELD.width-y]:[x,y];if(tool.value==='start')start=p;else points.push(p);draw()});
document.querySelector('#undo').addEventListener('click',()=>{points.pop();draw()});document.querySelector('#clear').addEventListener('click',()=>{points=[];start=null;draw()});alliance.addEventListener('change',draw);tool.addEventListener('change',()=>canvas.style.cursor=tool.value==='start'?'cell':'crosshair');document.querySelector('#reloadProfile')?.addEventListener('click',()=>{readProfile();draw()});window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY){readProfile();draw()}});readProfile();new ResizeObserver(dims).observe(canvas);dims();
