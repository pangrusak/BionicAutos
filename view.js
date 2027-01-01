// Draws the match. Reads sim.js state every frame and never changes it.
import * as THREE from 'three';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import { L, W, CORAL, ALGAE_R, REEF, PIPE_R, NET, CAGE, START_X, BARGE_ZONE, at, turn, reefOf, cages } from './field.js';
import * as RB from './robot.js';

const RED = '#c8102e', BLUE = '#0a5cad', col = a => a === 'red' ? RED : BLUE;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.05, ...o });
const M = {
  tube: std('#c5cad0', { metalness: 0.65, roughness: 0.38 }), dark: std('#26292e', { metalness: 0.4, roughness: 0.5 }), black: std('#15171a', { roughness: 0.8 }), steel: std('#8b939c', { metalness: 0.7, roughness: 0.35 }),
  lexan: new THREE.MeshPhysicalMaterial({ color: '#b9d2df', transparent: true, opacity: 0.32, roughness: 0.12, metalness: 0, side: THREE.DoubleSide, depthWrite: false }),
  print: std('#14462f', { roughness: 0.75 }), star: std('#58b82c', { roughness: 0.7 }), wheel: std('#4fb93c', { roughness: 0.65 }), coral: std('#f3f2ec', { roughness: 0.42, side: THREE.DoubleSide }), algae: std('#2bb39a', { roughness: 0.5 }),
  pipe: std('#a583e6', { roughness: 0.45, metalness: 0.15 }), battery: std('#2f6fb0'), glass: new THREE.MeshPhysicalMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }),
  net: new THREE.MeshBasicMaterial({ color: '#f7f7f2', wireframe: true, transparent: true, opacity: 0.34 }), skin: std('#c99b7a', { roughness: 0.8 }), jeans: std('#2a3242', { roughness: 0.9 }), chain: std('#a8adb3', { metalness: 0.8, roughness: 0.3 }),
};
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const box = (sx, sy, sz, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(x, y, z); return g; };
const between = (a, b, r, seg = 12) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return g; };
const merge = list => mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; }));
const barX = (x0, x1, y, z, r, seg = 14) => between([x0, y, z], [x1, y, z], r, seg);
// A plate drawn in (y, z), t thick along X from x
const YZ = new THREE.Matrix4().makeBasis(V3(0, 1, 0), V3(0, 0, 1), V3(1, 0, 0));
const plate = (pts, x, t) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.applyMatrix4(YZ); g.translate(x, 0, 0); return g; };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const label = (text, o = {}) => canvas(o.w ?? 512, o.h ?? 128, (c, w, h) => { if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, w, h); } c.fillStyle = o.color ?? '#fff'; c.font = `700 ${o.size ?? 118}px Saira, "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (o.stroke) { c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#07262d'; c.strokeText(text, w / 2, h / 2 + 6); } c.fillText(text, w / 2, h / 2 + 6); });

function starGeo(r, n = 8, w = 20) {
  const s = new THREE.Shape(); const rt = 5.3, tp = 1.6;
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, c = Math.cos(a), k = Math.sin(a), P = (x, y) => [x * c - y * k, x * k + y * c]; for (const [j, p] of [P(14, -rt), P(r, -tp), P(r, tp), P(14, rt)].entries()) i + j ? s.lineTo(...p) : s.moveTo(...p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.applyMatrix4(YZ); g.translate(-w / 2, 0, 0); return g;
}
const bumperGeo = half => { const o = half, i = half - 0.092, r = 0.032, s = new THREE.Shape(); s.moveTo(-o + r, -o); s.lineTo(o - r, -o); s.quadraticCurveTo(o, -o, o, -o + r); s.lineTo(o, o - r); s.quadraticCurveTo(o, o, o - r, o); s.lineTo(-o + r, o); s.quadraticCurveTo(-o, o, -o, o - r); s.lineTo(-o, -o + r); s.quadraticCurveTo(-o, -o, -o + r, -o); const h = new THREE.Path(); h.moveTo(-i, -i); h.lineTo(-i, i); h.lineTo(i, i); h.lineTo(i, -i); h.lineTo(-i, -i); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 0.1026, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 }); g.translate(0, 0, RB.BUMPER[0] + 0.008); return g; };
function bumpers(a, no, half) {
  const g = new THREE.Group(); g.add(mesh(bumperGeo(half), std(col(a), { roughness: 0.85 })));
  const t = new THREE.MeshBasicMaterial({ map: label(no, { size: 122 }), transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), p = new THREE.PlaneGeometry(0.40, 0.10);
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(p, t), q = k * Math.PI / 2; m.rotation.set(Math.PI / 2, 0, 0); const h = new THREE.Group(); m.position.set(0, -half - 0.0095, 0.105); h.add(m); h.rotation.z = q; g.add(h); }
  return g;
}
function swerve() { const w = new THREE.CylinderGeometry(0.0508, 0.0508, 0.038, 22); const list = []; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Group(), r = mesh(w, M.black), t = new THREE.Group(); const hub = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.042, 6), M.tube); t.add(r, hub); t.rotation.order = 'YXZ'; p.add(t); p.position.set(x * RB.WHEEL, y * RB.WHEEL, 0.0508); list.push({ p, t }); } return list; }

// ---------------------------------------------------------------- robot 4909, drawn in the design's own millimetres
class Bot4909 {
  constructor(a) {
    this.root = new THREE.Group(); const d = this.d = new THREE.Group(); d.scale.setScalar(0.001); d.position.y = -RB.Y0 / 1000; this.root.add(d, bumpers(a, '4909', RB.HALF)); this.mod = swerve(); for (const m of this.mod) this.root.add(m.p);
    const add = (p, list, m, cast = true) => { const o = mesh(merge(list), m, 0, 0, 0, cast); p.add(o); return o; };
    // Frame, belly pan, swerve modules, electronics
    add(d, [box(660, 25.4, 50.8, 0, 12.7, 68), box(660, 25.4, 50.8, 0, 647.7, 68), box(25.4, 610, 50.8, -317.5, 330, 68), box(25.4, 610, 50.8, 317.5, 330, 68), box(25.4, 610, 25.4, -101.6, 330, 56)], M.tube);
    add(d, [box(610, 610, 4.8, 0, 330, 40), box(150, 90, 40, 210, 200, 70), box(120, 150, 24, 60, 170, 66)], M.dark);
    for (const [x, y] of [[-235, 95], [235, 95], [-235, 565], [235, 565]]) { add(d, [box(118, 118, 9, x, y, 98), between([x, y, 98], [x, y, 190], 27), between([x + 34, y, 98], [x + 34, y, 150], 20)], M.dark); }
    add(d, [box(181, 76, 168, 140, 520, 127)], M.battery);
    add(d, [box(9, 60, 60, -110, 500, 128), box(110, 60, 28, 70, 60, 130)], M.black);
    // Towers that carry the intake pivot
    for (const x of [-300, -262, 262, 300]) add(d, [plate([[20, 45], [130, 45], [190, 200], [120, 345], [45, 345], [20, 230]], x - 3, 6)], M.steel);
    add(d, [barX(-303, 303, 81.28, 305.56, 7)], M.dark);
    // Indexer
    for (const x of [-261.9, -136]) add(d, [plate(RB.INDEX_PLATE, x, 4.8)], M.lexan, false);
    add(d, [new THREE.BoxGeometry(122, 245, 6).rotateX(0.1725).translate(-197, 151, 196)], M.print);
    this.idx = [[120, 335.2], [254, 359.5], [120, 172], [254, 196]].map(([y, z], i) => { const g = new THREE.Group(); g.position.set(-197, y, z); g.add(mesh(new THREE.CylinderGeometry(i < 2 ? 50 : 25, i < 2 ? 50 : 25, 26, 20).rotateZ(Math.PI / 2), M.wheel)); g.scale.setScalar(i < 2 ? 0.9 : 1); d.add(g); return g; });
    // Elevator: outer uprights, crossbar, motor
    const up = (p, y0, y1, x, z0, z1, m) => add(p, [box(50.8, 25.4, z1 - z0, x, y0, (z0 + z1) / 2), box(50.8, 25.4, z1 - z0, x, y1, (z0 + z1) / 2)], m);
    up(d, 292, 622, -76, 68, 1059, M.tube); add(d, [box(25.4, 355, 50.8, -3, 457, 945), box(50, 356, 25.4, -76, 457, 56)], M.tube); add(d, [between([40, 330, 137], [40, 450, 137], 30), box(60, 60, 60, 30, 300, 137)], M.dark);
    add(d, [box(14, 340, 14, 20, 457, 976)], new THREE.MeshStandardMaterial({ color: '#fff', emissive: a === 'red' ? '#ff3344' : '#3a8bff', emissiveIntensity: 1.6 }));
    this.mid = new THREE.Group(); up(this.mid, 325, 590, -76, 80, 1015, M.steel); add(this.mid, [box(40, 262, 25.4, -76, 457, 92), box(40, 262, 25.4, -76, 457, 1003)], M.steel); d.add(this.mid);
    // Carriage, scorer and algae stick ride the lift twice as far
    const c = this.car = new THREE.Group(); d.add(c); add(c, [box(25, 200, 25.4, -108, 457, 86), box(25, 200, 25.4, -108, 457, 200), box(25, 25.4, 140, -108, 370, 143), box(25, 25.4, 140, -108, 545, 143), box(6, 235, 150, -98, 457, 148), box(40, 262, 25.4, -76, 457, 215), box(8, 40, 330, -122, 400, 300), box(8, 40, 330, -122, 560, 300)], M.tube);
    for (const x of [-265.1, -131.8]) add(c, [plate(RB.SCORER_PLATE, x, 4.8)], M.lexan, false);
    add(c, [new THREE.BoxGeometry(128, 262, 6).rotateX(0.1725).translate(-197, 418, 247), new THREE.BoxGeometry(128, 46, 6).rotateX(0.06).translate(-197, 566, 271)], M.print);
    add(c, [between([-300, 484, 492], [-268, 484, 492], 22), between([-268, 484, 492], [-120, 484, 492], 7), box(26, 42, 42, -285, 622, 590), barX(-265, -127, 612, 538, 6.5)], M.dark);
    this.sc = [[386.8, 401.1, [-196]], [604.8, 434.7, [-209, -184]]].map(([y, z, xs]) => { const g = new THREE.Group(); g.position.set(0, y, z); for (const x of xs) g.add(mesh(new THREE.CylinderGeometry(50.8, 50.8, 25, 24).rotateZ(Math.PI / 2).translate(x, 0, 0), M.wheel)); g.add(mesh(barX(-298, -125, 0, 0, 6.4, 6), M.dark), mesh(box(24, 16, 90, -196, 0, 0), M.print)); c.add(g); return g; });
    this.stick = new THREE.Group(); this.stick.position.set(0, 622, 590); add(this.stick, [between([-280, 0, 0], [-320.6, 0, 296], 9), new THREE.SphereGeometry(10, 12, 10).translate(-320.6, 0, 300), barX(-300, -262, 0, 0, 15)], M.print); c.add(this.stick);
    // Intake arm
    const arm = this.arm = new THREE.Group(); arm.position.set(0, RB.PIVOT[0], RB.PIVOT[1]); d.add(arm); const ag = new THREE.Group(); ag.position.set(0, -RB.PIVOT[0], -RB.PIVOT[1]); arm.add(ag); this.ag = ag;
    for (const x of [-276.9, 270.5, 305]) add(ag, [plate(RB.PLATE, x, 6.3)], M.lexan, false);
    add(ag, [new THREE.BoxGeometry(541, 171, 5).rotateX(0.6255).translate(0, -156, 119), box(270, 75, 5, -136, -50, 173.5)], M.print);
    const wl = Math.hypot(369, 211), wa = Math.atan2(-211, 369); add(ag, [new THREE.BoxGeometry(wl, 5, 100).rotateZ(wa).translate(86, -186, 145), new THREE.BoxGeometry(75, 5, 110).rotateZ(-1.1).translate(-115, -46, 225)], M.lexan, false);
    add(ag, [box(541, 50.8, 25.4, 0, -221, 326), new THREE.BoxGeometry(541, 50.8, 25.4).rotateX(0.6255).translate(0, -136, 95)], M.tube); add(ag, [barX(305, 350, -172.7, 225.9, 24), between([276, 81, 305], [312, 81, 305], 66, 40)], M.dark);
    const roller = (y, z, r, xs, m, par = ag, w = 20) => { const g = new THREE.Group(); g.position.set(0, y, z); if (r) add(g, xs.map((x, i) => starGeo(r, 8, w).rotateX(i * 0.26).translate(x, 0, 0)), m); add(g, [barX(-272, 300, 0, 0, 7, 6)], M.dark); par.add(g); return g; };
    this.floatG = new THREE.Group(); this.floatG.position.set(0, -258.6, 217.2); const fi = new THREE.Group(); fi.position.set(0, 258.6, -217.2); this.floatG.add(fi); ag.add(this.floatG);
    for (const x of [-262, 262]) add(fi, [new THREE.BoxGeometry(6, 140, 38).rotateX(0.605).translate(x, -310, 182)], M.lexan, false);
    this.rol = [roller(-361.4, 146.28, 63.5, Array.from({ length: 12 }, (_, i) => -246 + i * 44.73), M.star, fi), roller(-258.6, 217.2, 50.8, [-222.4, -197, -171.6, 59.2, 114.5, 169.7, 225], M.star), roller(-146.2, 310.5, 50.8, [-240, -215, -190, -165], M.star), roller(-254, 40.64, 0, [], M.star)]; add(this.rol[3], [barX(-227, 227, 0, 0, 26, 20)], M.black);
    // Climber on the +X side: arm and barb about its hinge
    const cl = this.cl = new THREE.Group(); cl.position.set(...RB.CLIMB.hinge); d.add(cl); add(cl, [box(25.4, 50.8, 178, 0, 0, 70), box(150, 60, 6, 70, 0, 160), box(150, 60, 6, 70, 0, 178)], M.tube); add(cl, [barX(-1, 1, 0, 0, 1), between([0, -96, 0], [0, 96, 0], 38, 24), new THREE.BoxGeometry(70, 9, 36).rotateZ(2.4).translate(86, 40, 165), new THREE.BoxGeometry(70, 9, 36).rotateZ(-2.4).translate(86, -40, 165)], M.dark);
    add(d, [box(50, 25, 420, 300, 330, 260), box(50, 25, 420, 300, 432, 260), box(60, 120, 60, 280, 381, 150)], M.tube);
    // Light strip on top says what the robot is doing
    this.beam = new THREE.MeshStandardMaterial({ color: '#111', emissive: '#58b82c', emissiveIntensity: 0 }); add(d, [box(12, 12, 200, -40, 292, 860)], this.beam);
  }
  sync(me) {
    const c = me.ch; this.root.position.set(c.x, c.y, c.z); this.root.quaternion.set(c.q.x, c.q.y, c.q.z, c.q.w);
    this.arm.rotation.x = -me.arm * RB.LIFT.max / RB.LIFT.max * Math.PI / 180; this.floatG.rotation.x = -me.fl * Math.PI / 180; const s = me.spin * RB.ROLLER_V;
    this.rol[0].rotation.x = s / 0.0635; this.rol[1].rotation.x = s / 0.0508; this.rol[2].rotation.x = s / 0.0508; this.rol[3].rotation.x = -s / 0.026; const z = me.lift * 1000; this.mid.position.z = z; this.car.position.z = 2 * z; for (const g of this.sc) g.rotation.x = me.scorerSpin; this.idx[0].rotation.x = this.idx[1].rotation.x = me.scorerSpin; this.idx[2].rotation.x = this.idx[3].rotation.x = -me.scorerSpin * 2;
    this.stick.rotation.x = -me.stick * Math.PI / 180; this.cl.rotation.y = -me.climbA * Math.PI / 180; for (const [i, m] of this.mod.entries()) { m.p.rotation.z = c.wheelAng[i]; m.t.rotation.set(0, c.wheelSpin[i] % 6.2832, 0); }
    this.beam.emissiveIntensity = me.held ? 2.2 : me.rollers < 0 ? 1.8 : 0; this.beam.emissive.set(me.held ? '#58ff2c' : '#ff9a1f');
  }
}
// The other robots are plain: frame, tower, a claw that rises
class BotPlain {
  constructor(b) {
    this.b = b; const g = this.root = new THREE.Group(); g.add(bumpers(b.a, String(b.no), RB.HALF)); this.mod = swerve(); for (const m of this.mod) g.add(m.p);
    const t = b.tall, add = (p, l, m) => { const o = mesh(merge(l), m); p.add(o); return o; }, tone = std(['#d9dce0', '#e8b23a', '#9fb4c8', '#d2d6da', '#7d8894'][b.no % 5], { metalness: 0.35, roughness: 0.45 });
    add(g, [box(0.62, 0.62, 0.05, 0, 0, 0.07), box(0.3, 0.3, 0.1, 0.05, -0.12, 0.16)], M.dark); this.car = new THREE.Group(); g.add(this.car);
    if (b.role === 'defend') { add(g, [box(0.46, 0.46, 0.22, 0, 0, 0.28)], tone); }
    else { add(g, [box(0.03, 0.05, t - 0.1, -0.2, 0.05, t / 2 + 0.05), box(0.03, 0.05, t - 0.1, 0.2, 0.05, t / 2 + 0.05), box(0.43, 0.04, 0.05, 0, 0.05, t - 0.03), box(0.43, 0.04, 0.05, 0, 0.05, 0.14)], tone); add(this.car, b.role === 'algae' ? [box(0.4, 0.05, 0.1, 0, 0.1, 0.6), box(0.03, 0.3, 0.06, -0.19, 0.25, 0.56), box(0.03, 0.3, 0.06, 0.19, 0.25, 0.56)] : [box(0.38, 0.05, 0.14, 0, 0.09, 0.55), box(0.03, 0.2, 0.12, -0.17, 0.14, 0.52), box(0.03, 0.2, 0.12, 0.17, 0.14, 0.52)], M.dark); }
  }
  sync() { const c = this.b.ch; this.root.position.set(c.x, c.y, c.z); this.root.quaternion.set(c.q.x, c.q.y, c.q.z, c.q.w); this.car.position.z = this.b.reach; for (const [i, m] of this.mod.entries()) { m.p.rotation.z = c.wheelAng[i]; m.t.rotation.set(0, c.wheelSpin[i] % 6.2832, 0); } }
}
class Person {
  constructor(a) { const g = this.root = new THREE.Group(), shirt = std(col(a), { roughness: 0.9 }); g.add(mesh(merge([new THREE.CapsuleGeometry(0.075, 0.68, 4, 10).rotateX(Math.PI / 2).translate(0, 0.09, 0.42), new THREE.CapsuleGeometry(0.075, 0.68, 4, 10).rotateX(Math.PI / 2).translate(0, -0.09, 0.42)]), M.jeans), mesh(new THREE.CapsuleGeometry(0.165, 0.34, 6, 14).rotateX(Math.PI / 2).scale(0.8, 1.15, 1).translate(0, 0, 1.14), shirt), mesh(new THREE.SphereGeometry(0.105, 18, 14).translate(0, 0, 1.6), M.skin)); this.arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0, s * 0.23, 1.36); p.add(mesh(new THREE.CapsuleGeometry(0.045, 0.52, 4, 8).rotateX(Math.PI / 2).translate(0, 0, -0.28), M.skin)); g.add(p); return p; }); }
  pose(k) { for (const p of this.arms) p.rotation.y = -0.35 - k * 2.4; this.root.children[1].rotation.y = k * 0.12; }
}

// ---------------------------------------------------------------- field
function carpet() {
  return canvas(2304, 1058, (c, w, h) => {
    const s = w / L, X = x => x * s, Y = y => h - y * s; c.fillStyle = '#7b7f84'; c.fillRect(0, 0, w, h); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26000; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.055)'; c.fillRect(rnd() * w, rnd() * h, 2, 3); } c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 1.5; for (let x = 1.83; x < L; x += 1.83) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), h); c.stroke(); }
    const tape = (pts, colr, lw = 0.0508, close) => { c.strokeStyle = colr; c.lineWidth = lw * s; c.lineJoin = 'miter'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))); if (close) c.closePath(); c.stroke(); };
    for (const a of ['blue', 'red']) {
      const C = col(a), q = (x, y) => at(a, x, y), hx = d => Array.from({ length: 6 }, (_, k) => { const t = (k + 0.5) * Math.PI / 3, R = d / Math.cos(Math.PI / 6); return q(REEF.x + R * Math.cos(t), REEF.y + R * Math.sin(t)); });
      tape(hx(REEF.ap + 0.35), C, 0.0508, 1); tape([q(START_X, 0), q(START_X, W)], '#f4f4f0'); tape([q(L / 2 - BARGE_ZONE.hx, W / 2 + 0.1), q(L / 2 - BARGE_ZONE.hx, W), q(L / 2, W), q(L / 2, W / 2 + 0.1)], C, 0.0508, 1); tape([q(5.988 - 0.45, 0), q(5.988 - 0.45, 0.5), q(5.988 + 0.45, 0.5), q(5.988 + 0.45, 0)], C);
      for (const dy of [-1.829, 0, 1.829]) { const p = q(1.219, W / 2 + dy); c.fillStyle = '#111'; c.fillRect(X(p[0]) - 0.05 * s, Y(p[1]) - 0.05 * s, 0.1 * s, 0.1 * s); }
      tape([q(0, 1.273 + 0.55), q(1.752 + 0.40, 0)], C, 0.03); tape([q(0, W - 1.273 - 0.55), q(1.752 + 0.40, W)], C, 0.03);
    }
  });
}
export class View {
  constructor(el, o = {}) {
    this.el = el; this.page = o.page; const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    const s = this.s = new THREE.Scene(); s.background = canvas(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#062a33'); g.addColorStop(0.45, '#0f5561'); g.addColorStop(0.62, '#2b8a8f'); g.addColorStop(1, '#0c3c45'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); s.fog = new THREE.Fog('#15606a', 22, 52); const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.28; pm.dispose();
    this.cam = new THREE.PerspectiveCamera(46, 1, 0.05, 90); this.cam.up.set(0, 0, 1);
    s.add(new THREE.HemisphereLight('#e6f7fa', '#51606a', 0.8)); const sun = this.sun = new THREE.DirectionalLight('#fff4e2', 2.6); sun.position.set(L / 2 - 5, -4, 13); sun.target.position.set(L / 2, W / 2, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -10.5; sc.right = 10.5; sc.top = 7; sc.bottom = -7; sc.near = 2; sc.far = 28; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; s.add(sun, sun.target); const fill = new THREE.DirectionalLight('#9ad7ff', 0.7); fill.position.set(L, W + 6, 7); s.add(fill);
    this.mode = 'follow'; this.off = { yaw: 0, pitch: 0, zoom: 1 }; this.look = V3(L / 2, W / 2, 0.4); this.pos = V3(L / 2, -8, 6); this.yaw = 0; this.dyn = new THREE.Group(); s.add(this.dyn); this.field(); this.tmp = V3(0, 0, 0); this.q = new THREE.Quaternion(); this.m4 = new THREE.Matrix4();
    this.drag(); new ResizeObserver(() => this.size()).observe(el.parentElement); this.size();
  }
  size() { const b = this.el.parentElement.getBoundingClientRect(), w = Math.max(2, b.width), h = Math.max(2, b.height); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.lite ? 1 : 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 62 : 46; this.cam.updateProjectionMatrix(); }
  drag() { const e = this.el, P = new Map(); let gap = 0; e.addEventListener('pointerdown', v => { P.set(v.pointerId, [v.clientX, v.clientY]); e.setPointerCapture(v.pointerId); }); const up = v => { P.delete(v.pointerId); gap = 0; }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('pointermove', v => { const o = P.get(v.pointerId); if (!o) return; const dx = v.clientX - o[0], dy = v.clientY - o[1]; P.set(v.pointerId, [v.clientX, v.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.off.zoom = Math.min(3, Math.max(0.3, this.off.zoom * gap / g)); gap = g; return; } this.off.yaw -= dx * 0.006; this.off.pitch = Math.min(1.1, Math.max(-0.5, this.off.pitch + dy * 0.004)); }); if (!this.page) e.addEventListener('wheel', v => { v.preventDefault(); this.off.zoom = Math.min(3, Math.max(0.3, this.off.zoom * Math.exp(v.deltaY * 0.001))); }, { passive: false }); }
  setMode(m) { this.mode = m; this.off = { yaw: 0, pitch: 0, zoom: 1 }; this.snap = true; }

  field() {
    const s = this.s, add = (l, m, cast = true) => { const o = mesh(merge(l), m, 0, 0, 0, cast); s.add(o); return o; };
    s.add(mesh(new THREE.PlaneGeometry(70, 60), std('#17474f', { roughness: 0.95 }), L / 2, W / 2, -0.012, false)); s.add(mesh(new THREE.PlaneGeometry(L, W), new THREE.MeshStandardMaterial({ map: carpet(), roughness: 0.96 }), L / 2, W / 2, 0, false));
    // Guardrails with clear panels
    add([-0.03, W + 0.03].flatMap(y => [box(L - 3.6, 0.04, 0.05, L / 2, y, 0.49), box(L - 3.6, 0.04, 0.05, L / 2, y, 0.03), ...Array.from({ length: 11 }, (_, i) => box(0.04, 0.05, 0.5, 1.9 + i * (L - 3.8) / 10, y, 0.25))]), M.tube); for (const y of [-0.03, W + 0.03]) s.add(mesh(box(L - 3.6, 0.008, 0.42, L / 2, y, 0.26), M.glass, 0, 0, 0, false));
    const TE = { blue: ['', '', ''], red: ['', '', ''] };
    for (const a of ['blue', 'red']) {
      const x = at(a, -0.06, 0)[0], mt = std(col(a), { roughness: 0.6 }), n0 = s.children.length; s.add(mesh(box(0.08, W - 2.55, 0.93, x, W / 2, 0.465), std('#a9afb5', { metalness: 0.55, roughness: 0.42 }))); s.add(mesh(box(0.02, W - 2.55, 1.05, x, W / 2, 1.46), M.glass, 0, 0, 0, false)); add([box(0.1, W - 2.55, 0.06, x, W / 2, 0.95), box(0.1, W - 2.55, 0.06, x, W / 2, 2.0), ...[-2.75, -0.9, 0.9, 2.75].map(d => box(0.1, 0.06, 1.1, x, W / 2 + d, 1.48))], M.dark); s.add(mesh(box(0.05, W - 2.6, 0.16, x + (a === 'blue' ? 0.05 : -0.05), W / 2, 0.84), mt));
      (this.wall ??= {})[a] = s.children.slice(n0);
      // Coral stations
      for (const k of [1, -1]) { const [px, py] = at(a, 0.851, k > 0 ? 0.655 : W - 0.655), n = turn(a, k * 54 * Math.PI / 180), g = new THREE.Group(); g.position.set(px, py, 0); g.rotation.z = n; g.add(mesh(merge([box(0.06, 2.1, 0.93, -0.03, 0, 0.465)]), std('#a9afb5', { metalness: 0.55, roughness: 0.42 })), mesh(merge([box(0.05, 0.08, 1.1, -0.03, -1.0, 1.45), box(0.05, 0.08, 1.1, -0.03, 1.0, 1.45), box(0.05, 2.1, 0.07, -0.03, 0, 2.0), box(0.05, 2.1, 0.07, -0.03, 0, 1.17)]), mt), mesh(box(0.012, 1.95, 0.76, -0.03, 0, 1.58), M.glass, 0, 0, 0, false), mesh(new THREE.BoxGeometry(0.72, 1.93, 0.02).rotateY(0.96).translate(-0.24, 0, 1.26), std('#e9ecee', { roughness: 0.4 }))); s.add(g); }
      this.reef(a);
      const [qx, qy] = at(a, 5.988, 0), sg = a === 'blue' ? -1 : 1; add([box(0.05, 0.4, 0.75, qx - 0.38, qy + sg * 0.2, 0.375), box(0.05, 0.4, 0.75, qx + 0.38, qy + sg * 0.2, 0.375), box(0.81, 0.4, 0.05, qx, qy + sg * 0.2, 0.74)], mt); s.add(mesh(box(0.72, 0.36, 0.03, qx, qy + sg * 0.2, 0.17), M.dark));
    }
    // Barge
    const tr = []; for (const x of [-0.42, 0.42]) for (const z of [1.6, 1.84]) tr.push(between([L / 2 + x, -0.45, z], [L / 2 + x, W + 0.45, z], 0.026)); for (let i = 0; i < 22; i++) { const y = -0.4 + i * (W + 0.8) / 21, y2 = -0.4 + (i + 1) * (W + 0.8) / 21; for (const x of [-0.42, 0.42]) tr.push(between([L / 2 + x, y, i % 2 ? 1.6 : 1.84], [L / 2 + x, y2, i % 2 ? 1.84 : 1.6], 0.012, 6)); tr.push(between([L / 2 - 0.42, y, 1.6], [L / 2 + 0.42, y, 1.6], 0.012, 6)); }
    for (const y of [-0.45, W + 0.45]) for (const x of [-0.42, 0.42]) tr.push(between([L / 2 + x, y, 0], [L / 2 + x, y, 2.5], 0.03)); add(tr, M.steel);
    for (const a of ['blue', 'red']) { const cy = at(a, 0, W - (NET.y0 + NET.y1) / 2)[1], ly = NET.y1 - NET.y0, h = NET.rim - NET.z, g = new THREE.Group(); g.position.set(L / 2, cy, 0); const pl = (w, d, nx, ny) => new THREE.PlaneGeometry(w, d, nx, ny); const slope = Math.atan2(0.10, h); g.add(new THREE.Mesh(pl(NET.half * 2 - 0.2, ly, 9, 32), M.net)); g.children[0].position.z = NET.z; for (const k of [-1, 1]) { const w = new THREE.Mesh(pl(h * 1.03, ly, 5, 32), M.net); w.rotation.y = Math.PI / 2 - k * slope * 1; w.position.set(k * (NET.half - 0.05), 0, NET.z + h / 2); g.add(w); const e = new THREE.Mesh(pl(NET.half * 2, h, 9, 5), M.net); e.rotation.x = Math.PI / 2; e.position.set(0, k * ly / 2, NET.z + h / 2); g.add(e); } const m = std(col(a)); g.add(mesh(merge([between([-NET.half, -ly / 2, NET.rim], [-NET.half, ly / 2, NET.rim], 0.022), between([NET.half, -ly / 2, NET.rim], [NET.half, ly / 2, NET.rim], 0.022), between([-NET.half, -ly / 2, NET.rim], [NET.half, -ly / 2, NET.rim], 0.022), between([-NET.half, ly / 2, NET.rim], [NET.half, ly / 2, NET.rim], 0.022)]), m)); s.add(g); }
    const cg = c => { const h = CAGE.size / 2 - 0.0167, l = [box(CAGE.size, CAGE.size, 0.007, 0, 0, CAGE.h / 2), box(CAGE.size, CAGE.size, 0.007, 0, 0, -CAGE.h / 2)]; for (const x of [-h, h]) for (const y of [-h, h]) l.push(between([x, y, -CAGE.h / 2], [x, y, CAGE.h / 2], 0.0167)); return merge(l); }; this.cg = ['blue', 'red'].flatMap(a => cages(a).map(() => { const o = mesh(cg(), std(col(a), { metalness: 0.4, roughness: 0.4 })), ch = mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 6).rotateX(Math.PI / 2), M.chain); s.add(o, ch); return { o, ch }; }));
    // Stands: dark steps with a crowd of dots
    const st = []; for (let i = 0; i < 5; i++) st.push(box(22, 1.1, 0.5 + i * 0.5, L / 2, W + 5.2 + i * 1.1, (0.5 + i * 0.5) / 2)); const stands = this.stands = new THREE.Group(); stands.add(mesh(merge(st), std('#0f3b43', { roughness: 1 }), 0, 0, 0, false)); const n = 420, im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.42, 3, 7).rotateX(Math.PI / 2), std('#fff', { roughness: 1 }), n), m = new THREE.Matrix4(), cl = new THREE.Color(); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const k = i % 5; m.makeTranslation(L / 2 - 10.6 + rnd() * 21.2, W + 5.2 + k * 1.1 + rnd() * 0.3, 0.5 + k * 0.5 + 0.34); im.setMatrixAt(i, m); im.setColorAt(i, cl.set(['#c8102e', '#0a5cad', '#e9e4d8', '#e8b23a', '#3b4a55', '#8fa7ad', '#1d7a80'][Math.floor(rnd() * 7)]).multiplyScalar(0.75)); } stands.add(im); s.add(stands);
    // Pieces are instanced: up to 160 coral and 40 algae
    const ring = new THREE.Shape(); ring.absarc(0, 0, CORAL.ro, 0, 6.2832); const hole = new THREE.Path(); hole.absarc(0, 0, CORAL.ri, 0, 6.2832, true); ring.holes.push(hole); const cgm = new THREE.ExtrudeGeometry(ring, { depth: CORAL.len, bevelEnabled: false, curveSegments: 20 }); cgm.translate(0, 0, -CORAL.len / 2); cgm.rotateY(Math.PI / 2);
    this.corals = new THREE.InstancedMesh(cgm, M.coral, 160); this.algae = new THREE.InstancedMesh(new THREE.SphereGeometry(ALGAE_R, 28, 20), M.algae, 40); for (const o of [this.corals, this.algae]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; s.add(o); }
  }
  reef(a) {
    const rf = reefOf(a), s = this.s, hex = (r, h, z) => { const g = new THREE.CylinderGeometry(r / Math.cos(Math.PI / 6), r / Math.cos(Math.PI / 6), h, 6); g.rotateX(Math.PI / 2); g.translate(rf.x, rf.y, z + h / 2); return g; };
    s.add(mesh(hex(REEF.ap, 0.34, 0), std(col(a), { roughness: 0.6 }))); s.add(mesh(merge([hex(REEF.ap - 0.012, 0.02, 0.34)]), std('#dfe3e6', { roughness: 0.5 })));
    const lip = []; for (let k = 0; k < 6; k++) { const f = k * Math.PI / 3, g = box(0.016, REEF.ap * Math.tan(Math.PI / 6) * 2, 0.1, REEF.ap - 0.008, 0, 0.405); g.rotateZ(f); g.translate(rf.x, rf.y, 0); lip.push(g); } s.add(mesh(merge(lip), M.glass, 0, 0, 0, false)); s.add(mesh(merge([hex(0.34, 0.7, 0.34)]), std('#e7e9ea', { roughness: 0.55 })));
    const l = []; for (const [p, q] of rf.pipes) { l.push(between(p, q, PIPE_R, 14)); l.push(new THREE.SphereGeometry(PIPE_R, 12, 8).translate(...p)); } s.add(mesh(merge(l), M.pipe));
  }
  // New match: rebuild what differs between matches
  load(sim) {
    this.sim = sim; if (sim.a === 'red') { this.stands.rotation.z = Math.PI; this.stands.position.set(L, W, 0); } else { this.stands.rotation.z = 0; this.stands.position.set(0, 0, 0); }
    for (const o of [...this.dyn.children]) { this.dyn.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
    this.me = new Bot4909(sim.a); this.bots = sim.bots.map(b => new BotPlain(b)); this.dyn.add(this.me.root, ...this.bots.map(b => b.root)); this.st = sim.stations.map(s => { const p = new Person(s.a), d = 1.0; p.root.position.set(s.x - Math.cos(s.n) * d, s.y - Math.sin(s.n) * d, 0); p.root.rotation.z = s.n; this.dyn.add(p.root); return { p, s }; }); this.hp = ['blue', 'red'].map(a => { const p = new Person(a), [x, y] = at(a === 'blue' ? 'red' : 'blue', 5.988 + 0.1, -0.62); p.root.position.set(x, y, 0); const t = at(a, L / 2, W - 2); p.root.rotation.z = Math.atan2(t[1] - y, t[0] - x); this.dyn.add(p.root); return { p, a }; });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.17, 40), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.95, depthWrite: false })); this.ring = ring; this.dyn.add(ring); this.snap = true; this.fx = []; for (const o of this.pops ?? []) this.s.remove(o); this.pops = []; this.seen = 0;
  }
  put(o, i, p, q) { this.m4.compose(this.tmp.set(...p), this.q.set(q.x, q.y, q.z, q.w), View.one); o.setMatrixAt(i, this.m4); }
  draw(dt) {
    const s = this.sim; if (!s) return; this.me.sync(s.me); for (const b of this.bots) b.sync(); let c = 0, a = 0; for (const p of s.pieces) { if (p.state === 'gone') continue; if (p.type === 'coral') { if (c < 160) this.put(this.corals, c++, p.p, p.q); } else if (a < 40) this.put(this.algae, a++, p.p, p.q); } this.corals.count = c; this.algae.count = a; this.corals.instanceMatrix.needsUpdate = this.algae.instanceMatrix.needsUpdate = true;
    s.cages.forEach((g, i) => { const m = this.cg[i]; m.o.position.set(...g.p); m.o.quaternion.set(g.q.x, g.q.y, g.q.z, g.q.w); const t = this.tmp.set(0, 0, CAGE.h / 2).applyQuaternion(m.o.quaternion).add(m.o.position), top = V3(g.x0, g.y0, CAGE.chainTop + 0.02), d = top.clone().sub(t); m.ch.position.copy(t).addScaledVector(d, 0.5); m.ch.scale.z = d.length(); m.ch.quaternion.setFromUnitVectors(V3(0, 0, 1), d.normalize()); });
    const pose = t => { const k = s.t - (t ?? -9); return k < 0.5 ? Math.sin(Math.min(1, k / 0.18) * Math.PI / 2) * (k < 0.25 ? 1 : (0.5 - k) * 4) : 0; }; for (const h of this.st) h.p.pose(pose(h.s.act)); for (const h of this.hp) { const k = pose(s.hp[h.a].act); h.p.pose(s.hp[h.a].hand.length ? 0.75 + k * 0.2 : k); }
    const tg = s.brain.target, sl = s.brain.slot; this.ring.visible = !!(tg || sl); if (sl) { this.ring.position.set(sl.tip[0] + sl.n[0] * 0.02, sl.tip[1] + sl.n[1] * 0.02, sl.tip[2]); this.ring.quaternion.copy(this.cam.quaternion); } else if (tg) { this.ring.position.set(tg.p[0], tg.p[1], 0.012); this.ring.quaternion.identity(); const k = 1.35; this.ring.scale.setScalar(k); } if (sl) this.ring.scale.setScalar(0.62);
    while (this.seen < s.fx.length) { const f = s.fx[this.seen++]; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(f.text, { w: 256, h: 128, size: 104, stroke: 1 }), color: '#fff', transparent: true, depthTest: false, toneMapped: false })); sp.position.set(f.p[0], f.p[1], f.p[2] + 0.25); sp.scale.set(0.8, 0.4, 1); sp.t0 = s.t; this.s.add(sp); this.pops.push(sp); }
    this.pops = this.pops.filter(o => { const k = s.t - o.t0; if (k > 1.6) { this.s.remove(o); o.material.map.dispose(); o.material.dispose(); return false; } o.position.z += dt * 0.35; o.material.opacity = Math.min(1, 2.6 - k * 1.7); return true; });
    this.camera(dt); this.r.render(this.s, this.cam);
  }
  // Paint a route on the carpet. legs: [{ pts: [[x, y], ...], color }]
  trail(legs) {
    if (this.tr) { this.s.remove(this.tr); this.tr.traverse(o => o.geometry?.dispose()); } const g = this.tr = new THREE.Group(); this.trs = [];
    for (const l of legs) { const pos = [], w = 0.045; l.pts.forEach((p, i) => { const q = l.pts[Math.min(i + 1, l.pts.length - 1)], r = l.pts[Math.max(i - 1, 0)], d = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, nx = -(q[1] - r[1]) / d * w, ny = (q[0] - r[0]) / d * w; pos.push(p[0] + nx, p[1] + ny, 0, p[0] - nx, p[1] - ny, 0); }); const ix = []; for (let i = 0; i < l.pts.length - 1; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
      for (const [op, z] of [[0.28, 0.008], [1, 0.012]]) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ix); const m = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: l.color, transparent: op < 1, opacity: op, side: THREE.DoubleSide, toneMapped: false })); m.position.z = z; g.add(m); if (op === 1) this.trs.push({ m, n: l.pts.length - 1, t0: l.t0, dt: l.dt }); } }
    this.s.add(g);
  }
  trailAt(t) { for (const o of this.trs ?? []) o.m.geometry.setDrawRange(0, 6 * Math.max(0, Math.min(o.n, Math.floor((t - o.t0) / o.dt)))); }
  camera(dt) {
    for (const o of this.wall[this.sim.a]) o.visible = true;
    const s = this.sim, me = s.me.ch, a = s.a, side = a === 'blue' ? 0 : Math.PI, o = this.off, narrow = this.cam.aspect < 1; let look, pitch, dist, yaw = side, k = 5;
    if (this.mode === 'follow') { look = V3(me.x, me.y, 0.55 + s.me.lift * 0.8); pitch = 0.6; dist = narrow ? 5.4 : 4.7; yaw = side + 0.42; k = 4; }
    else if (this.mode === 'driver') { const [x, y] = at(a, 0.02, W / 2), p = V3(x, y, 1.66 + (o.zoom - 1) * 1.5); this.pos.copy(p); look = V3(...at(a, 6.6, W / 2), 0.35); const q = Math.atan2(look.y - y, look.x - x) + o.yaw, v = -0.07 - o.pitch * 0.5; this.cam.position.copy(p); this.cam.lookAt(x + Math.cos(q) * Math.cos(v), y + Math.sin(q) * Math.cos(v), p.z + Math.sin(v)); this.yaw = q; this.look.copy(look); return; }
    else if (this.mode === 'cycle') { for (const o of this.wall[a]) o.visible = false; look = V3(...at(a, 3.35, W / 2), 0.1); pitch = narrow ? 1.0 : 0.86; dist = narrow ? 11.5 : 8.6; yaw = side; k = 3; }
    else if (this.mode === 'field') { look = V3(L / 2 + (me.x - L / 2) * 0.22, W / 2, 0.4); pitch = 0.66; dist = narrow ? 21 : 13; yaw = side + Math.PI / 2; k = 2.5; }
    else if (this.mode === 'top') { look = V3(L / 2, W / 2, 0); pitch = 1.5; dist = narrow ? 25 : 14.5; yaw = side + Math.PI / 2; }
    else { look = V3(...me.world([0, -0.55, 0.12])); yaw = me.yaw - Math.PI / 2 + 0.75; pitch = 0.34; dist = 1.65; k = 9; }
    pitch = Math.min(1.54, Math.max(0.05, pitch + o.pitch)); dist *= o.zoom; const f = this.snap ? 1 : 1 - Math.exp(-dt * k); this.look.lerp(look, f); const dy = Math.atan2(Math.sin(yaw - this.yy), Math.cos(yaw - this.yy)); this.yy = this.snap || !isFinite(dy) ? yaw : this.yy + dy * f; this.snap = false;
    const y = this.yy + o.yaw; this.yaw = y; this.cam.position.set(this.look.x - Math.cos(y) * Math.cos(pitch) * dist, this.look.y - Math.sin(y) * Math.cos(pitch) * dist, Math.max(0.12, this.look.z + Math.sin(pitch) * dist)); this.cam.lookAt(this.look);
  }
}
View.one = new THREE.Vector3(1, 1, 1);
