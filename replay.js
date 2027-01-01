// Plays a recorded match back. It offers the same fields the simulator does, so view.js can draw it.
const F = 15, B = 5, K = 8;
const qz = a => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
const rot = (q, v) => { const tx = 2 * (q.y * v[2] - q.z * v[1]), ty = 2 * (q.z * v[0] - q.x * v[2]), tz = 2 * (q.x * v[1] - q.y * v[0]); return [v[0] + q.w * tx + q.y * tz - q.z * ty, v[1] + q.w * ty + q.z * tx - q.x * tz, v[2] + q.w * tz + q.x * ty - q.y * tx]; };
const mix = (a, b, k) => a + (b - a) * k, nq = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, k)), n = Math.hypot(...q) || 1; return { x: q[0] / n, y: q[1] / n, z: q[2] / n, w: q[3] / n }; };
// last entry of a [frame, ...] list at or before frame f
const upto = (l, w, f) => { let lo = 0, hi = l.length / w - 1; if (hi < 0 || l[0] > f) return -1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (l[m * w] <= f) lo = m; else hi = m - 1; } return lo; };
const track = (k, f, o) => { const i = upto(k, K, f); if (i < 0) return false; const a = i * K, b = Math.min(i + 1, k.length / K - 1) * K, span = k[b] - k[a], u = span > 0 ? (f - k[a]) / span : 0, jump = Math.abs(k[a + 3] - k[b + 3]) > 5000; o.p = [1, 2, 3].map(j => mix(k[a + j], jump ? k[a + j] : k[b + j], u) / 1000); o.q = nq(k.slice(a + 4, a + 8), jump ? k.slice(a + 4, a + 8) : k.slice(b + 4, b + 8), u); return o.p[2] > -5; };
const chassis = no => ({ no, q: qz(0), wheelAng: [0, 0, 0, 0], wheelSpin: [0, 0, 0, 0], world(p) { const v = rot(this.q, p); return [v[0] + this.x, v[1] + this.y, v[2] + this.z]; } });
export class Replay {
  constructor(d) {
    this.d = d; this.a = d.a; this.len = (d.n - 1) / d.fps; this.stations = d.stations.map(s => ({ ...s })); this.cages = d.cages.map(c => ({ ...c })); this.hp = { blue: { hand: [] }, red: { hand: [] } }; this.me = { ch: chassis(4909) }; this.bots = d.bots.map(b => ({ ...b, ch: chassis(b.no), reach: 0 })); this.pieces = d.p.map(p => ({ type: p.t === 'c' ? 'coral' : 'algae', state: 'gone', p: [0, 0, -9], q: qz(0) })); this.brain = {}; this.fx = []; this.score = [0, 0]; this.seek(0);
  }
  pt(i) { const m = this.d.me; return [m[i * F] / 1000, m[i * F + 1] / 1000]; }
  seek(t) {
    const d = this.d, x = Math.max(0, Math.min(d.n - 1.001, t * d.fps)), i = Math.floor(x), k = x - i, dt = t - (this.t ?? t); this.t = t; const m = d.me, a = i * F, b = a + F, v = j => mix(m[a + j], m[b + j], k), me = this.me, c = me.ch;
    const roll = (c, vx, vy, h) => { const s = Math.hypot(vx, vy); if (s > 0.08) c.wheelAng.fill(Math.atan2(vy, vx) - h); for (let w = 0; w < 4; w++) c.wheelSpin[w] += s / 0.0508 * dt; };
    c.x = v(0) / 1000; c.y = v(1) / 1000; c.z = v(2) / 1000; c.q = nq(m.slice(a + 3, a + 7), m.slice(b + 3, b + 7), k); c.yaw = Math.atan2(2 * (c.q.w * c.q.z + c.q.x * c.q.y), 1 - 2 * (c.q.y ** 2 + c.q.z ** 2)); const vx = (m[b] - m[a]) / 1000 * d.fps, vy = (m[b + 1] - m[a + 1]) / 1000 * d.fps; c.speed = Math.hypot(vx, vy); roll(c, vx, vy, c.yaw);
    me.arm = v(7) / 10; me.lift = v(8) / 1000; me.stick = v(9); me.fl = v(10) / 10; me.spin = v(11) / 100; me.scorerSpin = v(12) / 10; me.climbA = v(13) / 10; me.held = m[a + 14] & 1; me.rollers = (m[a + 14] >> 1) - 1;
    this.bots.forEach((o, n) => { const g = d.b[n], p = i * B, q = p + B, w = j => mix(g[p + j], g[q + j], k); let dy = g[q + 3] - g[p + 3]; dy = Math.atan2(Math.sin(dy / 1000), Math.cos(dy / 1000)); o.ch.x = w(0) / 1000; o.ch.y = w(1) / 1000; o.ch.z = w(2) / 1000; o.ch.yaw = g[p + 3] / 1000 + dy * k; o.ch.q = qz(o.ch.yaw); o.reach = w(4) / 1000; roll(o.ch, (g[q] - g[p]) / 1000 * d.fps, (g[q + 1] - g[p + 1]) / 1000 * d.fps, o.ch.yaw); });
    d.p.forEach((p, n) => { const o = this.pieces[n]; o.state = track(p.k, x, o) ? 'free' : 'gone'; }); d.cg.forEach((g, n) => track(g, x, this.cages[n]));
    for (const s of this.stations) s.act = undefined; for (const [n, at] of d.acts) if (at <= t) this.stations[n].act = at; for (const h of ['blue', 'red']) this.hp[h].act = undefined; for (const [h, at] of d.hpacts) if (at <= t) this.hp[h].act = at; const hd = d.hands.findLast(h => h[0] <= x); if (hd) { this.hp.blue.hand.length = hd[1]; this.hp.red.hand.length = hd[2]; }
    const s = upto(d.score, 3, x); this.score = s < 0 ? [0, 0] : [d.score[s * 3 + 1], d.score[s * 3 + 2]]; const u = upto(d.task, 2, x); this.brain.task = d.tasks[d.task[u * 2 + 1]] ?? ''; const am = d.aim.findLast(z => z[0] <= x); this.brain.slot = am?.[1] === 's' ? { tip: am.slice(2, 5).map(z => z / 1000), n: [am[5] / 1000, am[6] / 1000] } : null; this.brain.target = am?.[1] === 't' ? this.pieces[am[2]] : null;
    this.fx = d.fx.filter(f => f.t <= t); const ph = d.phases.findLast(p => p[0] <= t); this.phase = ph[1]; const e = { auto: 15, pause: 18, teleop: 153, post: 156, done: 156 }[ph[1]]; this.clock = Math.max(0, ph[1] === 'pause' ? 135 : e - t);
  }
  // Each trip: from one score to the next, split where the coral came aboard
  cycles() {
    const s = [], F_ = this.d.fps, held = i => this.d.me[i * F + 14] & 1, sc = this.d.ev.filter(e => /4909 scores/.test(e.text)); let prev = 0;
    for (const e of sc) { if (prev) { const a = Math.round(prev * F_), b = Math.round(e.t * F_); let k = a; for (let i = b; i > a; i--) if (held(i)) { k = i; while (k > a && held(k - 1)) k--; break; } s.push({ t0: prev, pick: k / F_, t1: e.t, lv: e.text.match(/L(\d)/)[1] }); } prev = e.t; } return s;
  }
}
