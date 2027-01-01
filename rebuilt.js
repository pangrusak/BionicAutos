const canvas=document.querySelector('#field'),ctx=canvas.getContext('2d'),alliance=document.querySelector('#alliance'),tool=document.querySelector('#tool'),count=document.querySelector('#count');
const FIELD={length:16.54,width:8.07};let start=null,points=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function dims(){const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.width/FIELD.length*FIELD.width*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function xy(x,y){return [x/FIELD.length*canvas.clientWidth,y/FIELD.width*canvas.clientWidth]}
function rect(x,y,w,h,fill,stroke){const p=xy(x,y),s=canvas.clientWidth/FIELD.length;ctx.fillStyle=fill;ctx.fillRect(p[0],p[1],w*s,h*s);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.strokeRect(p[0],p[1],w*s,h*s)}}
function circle(x,y,r,fill,stroke){const p=xy(x,y),s=canvas.clientWidth/FIELD.length;ctx.beginPath();ctx.arc(p[0],p[1],r*s,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function line(a,b,color,width=2){const p=xy(...a),q=xy(...b);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function text(t,x,y,size=12,color='#dce8dc',align='center'){const p=xy(x,y),s=canvas.clientWidth/FIELD.length;ctx.fillStyle=color;ctx.font=`700 ${size}px system-ui`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,p[0],p[1])}
function draw(){const w=canvas.clientWidth,h=canvas.height/(devicePixelRatio||1),s=w/FIELD.length;ctx.clearRect(0,0,w,h);ctx.fillStyle='#7d827b';ctx.fillRect(0,0,w,h);rect(0,0,FIELD.length,FIELD.width,'#a6a99e','#e1e4d9');rect(.12,.12,FIELD.length-.24,FIELD.width-.24,'#b9bbae','#59645a');
// Alliance halves and field markings
rect(.12,.12,FIELD.length/2-.12,FIELD.width-.24,'#b5b8aa');rect(FIELD.length/2,.12,FIELD.length/2-.12,FIELD.width-.24,'#b5b8aa');line([FIELD.length/2,.12],[FIELD.length/2,FIELD.width-.12],'#858b80',1.5);
const red='#b63843',blue='#286caf',gold='#d5b53e';
// Hubs and tower bases: diagram-derived approximate positions, not dimensioned CAD.
for(const [x,c,name] of [[4.62,red,'RED HUB'],[11.92,blue,'BLUE HUB']]){rect(x-.48,2.15,.96,3.78,c);rect(x-.58,3.56,1.16,.95,'#d5d8d0','#777f76');circle(x,4.035,.43,'#c4c9c1','#687168');circle(x,4.035,.25,'#aeb5ad','#657066');text(name,x,1.86,11,c);rect(x-.19,5.93,.38,.48,'#5c6260','#343b37');text('TOWER',x,6.52,9,'#38443b')}
// Central fuel staging
rect(7.42,2.0,1.7,4.05,'#c9b96e','#9b8843');for(let row=0;row<12;row++)for(let col=0;col<6;col++)circle(7.56+col*.28,2.18+row*.31,.075,'#f0cf45');
// Depots and outposts
rect(.16,1.9,.68,1.08,'#8b9189','#343d36');text('OUTPOST',.5,3.18,8);rect(15.7,5.08,.68,1.08,'#8b9189','#343d36');text('OUTPOST',16.04,4.88,8);
rect(.42,.65,.72,.55,'#d2b94f','#776a37');text('DEPOT',.78,1.37,8);rect(15.4,6.87,.72,.55,'#d2b94f','#776a37');text('DEPOT',15.76,6.66,8);
// Four bumps and four trenches, positioned from the official field overview.
for(const [x,y] of [[4.62,1.25],[4.62,6.82],[11.92,1.25],[11.92,6.82]])rect(x-.92,y-.34,1.84,.68,'#d2b84e','#8c7730');
for(const [x,y] of [[3.25,1.25],[3.25,6.82],[13.29,1.25],[13.29,6.82]])rect(x-.83,y-.28,1.66,.56,'#737d76','#455149');
text('SCORING TABLE',FIELD.length/2,.02,10,'#26332b');
text('RED ALLIANCE',1.2,4.05,10,red);text('BLUE ALLIANCE',15.3,4.05,10,blue);
// Routes are stored in field coordinates. Red view is rotated 180 degrees.
const flip=p=>alliance.value==='red'?[FIELD.length-p[0],FIELD.width-p[1]]:p,drawPoint=(p,i)=>{const q=flip(p);circle(q[0],q[1],.12,'#8fce69','#18351f');text(String(i+1),q[0],q[1],9,'#102015')};
if(points.length){ctx.beginPath();points.forEach((p,i)=>{const q=xy(...flip(p));i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.strokeStyle='#4b8d3b';ctx.lineWidth=3;ctx.setLineDash([8,5]);ctx.stroke();ctx.setLineDash([]);points.forEach(drawPoint)}
if(start){const q=flip(start);circle(q[0],q[1],.24,'#edf2e9','#315f2a');text('S',q[0],q[1],12,'#1d351b')}
count.textContent=points.length+(start?' + start':'');
}
canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),scale=FIELD.length/r.width,x=clamp((e.clientX-r.left)*scale,0,FIELD.length),y=clamp((e.clientY-r.top)*scale,0,FIELD.width),p=alliance.value==='red'?[FIELD.length-x,FIELD.width-y]:[x,y];if(tool.value==='start')start=p;else points.push(p);draw()});
document.querySelector('#undo').addEventListener('click',()=>{points.pop();draw()});document.querySelector('#clear').addEventListener('click',()=>{points=[];start=null;draw()});alliance.addEventListener('change',draw);tool.addEventListener('change',()=>canvas.style.cursor=tool.value==='start'?'cell':'crosshair');new ResizeObserver(dims).observe(canvas);dims();
