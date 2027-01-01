// Field geometry for the 2025 FRC game, in metres. Blue alliance wall is x = 0, z is up.
// Sizes come from the ARENA section of the 2025 game manual.
export const L = 17.548, W = 8.052;
export const IN = 0.0254;
export const CORAL = { len: 11.875 * IN, ro: 2.25 * IN, ri: 2 * IN };
export const ALGAE_R = 8.125 * IN;
export const REEF = { x: 4.489, y: W / 2, ap: 32.75 * IN, trough: 0.457, shelf: 0.36, pitch: 13 * IN / 2 };
export const PIPE_R = 1.66 * IN / 2;
export const NET = { x: L / 2, half: 0.61, y0: 0.10, y1: 3.76, z: 1.93, rim: 2.45 };
export const CAGE = { size: 7.375 * IN, h: 24 * IN, deep: 0.089, chainTop: 1.57 };
export const CAGE_OFF = [1.054, 2.143, 3.235];
export const START_X = 7.556;
export const BARGE_ZONE = { hx: 0.584, len: 3.72 };

// Everything is written for blue. Red is the same field turned half round.
export const at = (a, x, y) => a === 'blue' ? [x, y] : [L - x, W - y];
export const turn = (a, th) => a === 'blue' ? th : th + Math.PI;
export const other = a => a === 'blue' ? 'red' : 'blue';

export function hexDist(px, py, cx, cy) {
  let m = -9;
  for (let k = 0; k < 6; k++) {
    const f = Math.PI + k * Math.PI / 3;
    m = Math.max(m, (px - cx) * Math.cos(f) + (py - cy) * Math.sin(f));
  }
  return m;
}

// Twelve pipes a reef, three branches a pipe
export function reefOf(a) {
  const [cx, cy] = at(a, REEF.x, REEF.y), slots = [], pipes = [], algae = [];
  for (let face = 0; face < 6; face++) {
    const f = turn(a, Math.PI + face * Math.PI / 3), nx = Math.cos(f), ny = Math.sin(f), tx = -ny, ty = nx;
    const P = (r, s, z) => [cx + nx * r + tx * s, cy + ny * r + ty * s, z];
    const c35 = Math.cos(35 * Math.PI / 180), s35 = Math.sin(35 * Math.PI / 180);
    for (const side of [-1, 1]) {
      const s = side * REEF.pitch, id = face * 2 + (side > 0 ? 1 : 0);
      const r23 = REEF.ap - 1.625 * IN - PIPE_R, r4 = REEF.ap - 1.125 * IN - PIPE_R, post = 0.47;
      pipes.push([P(post, s, 0.36), P(post, s, 1.40)], [P(post, s, 1.40), P(r4, s, 1.62)]);
      for (const [level, top] of [[2, 31.875 * IN], [3, 47.625 * IN]]) {
        const tip = P(r23, s, top - PIPE_R), run = r23 - post;
        pipes.push([tip, P(post, s, top - PIPE_R - run * s35 / c35)]);
        slots.push({ a, id, face, side, level, s, tip, dir: [nx * c35, ny * c35, s35], n: [nx, ny], t: [tx, ty], coral: null, by: null });
      }
      const tip4 = P(r4, s, 1.829 - PIPE_R);
      pipes.push([tip4, P(r4, s, 1.62)]);
      slots.push({ a, id, face, side, level: 4, s, tip: tip4, dir: [0, 0, 1], n: [nx, ny], t: [tx, ty], coral: null, by: null });
    }
    const high = face % 2 === 0;
    algae.push({ face, high, p: P(0.65 + 0.004, 0, high ? 1.313 : 0.909), n: [nx, ny], t: [tx, ty] });
  }
  return { a, x: cx, y: cy, slots, pipes, algae, trough: 0 };
}

export const cages = a => CAGE_OFF.map(o => ({ a, x: L / 2, y: at(a, 0, W / 2 + o)[1] }));

// Seeded random numbers, so a match can be replayed exactly
export function rng(seed) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r();
  r.gauss = (sd = 1) => { let u = 0; while (u < 1e-9) u = r(); return Math.max(-3, Math.min(3, Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * r()))) * sd; };
  r.pick = a => a[Math.floor(r() * a.length)];
  return r;
}
