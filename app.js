import { PLANS } from './plans.js';
const $ = id => document.getElementById(id), css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const L = 17.548, W = 8.052, get = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); });
const ink = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };

// ---------------------------------------------------------------- statistics
const tip = $('tip'); let S;
addEventListener('pointerover', e => { const t = e.target.closest?.('[data-t]'); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.t; tip.hidden = false; const b = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = (b.top - h - 10 < 8 ? b.bottom + 10 : b.top - h - 10) + 'px'; }); addEventListener('scroll', () => tip.hidden = true, { passive: true });
function stats() {
  const P = S.plans, f = P.front, order = Object.keys(P).sort((a, b) => P[b].pts - P[a].pts), X0 = 15, X1 = 95, x = v => (v - X0) / (X1 - X0) * 100;
  $('figs').innerHTML = [[f.pts.toFixed(0), 'points a match from 4909 alone'], [f.coral.toFixed(1), 'coral scored a match'], [f.cycle.toFixed(1) + ' s', 'typical trip, score to score'], [`${f.climb}/${f.n}`, 'matches with a deep climb'], [Math.round((f.shots - f.missed) / f.shots * 100) + '%', `of ${f.shots} shots went in`]].map(r => `<div><b>${r[0]}</b><span>${r[1]}</span></div>`).join('');
  $('dots').innerHTML = order.map(k => { const p = P[k], seen = {}; return `<div class="dr${k === 'front' ? ' win' : ''}"><span>${PLANS[k].name}<small>${p.n} matches</small></span><div class="tk"><u style="left:${x(p.pts)}%"></u>${p.m.map(m => { const n = seen[m[1]] = (seen[m[1]] ?? 0) + 1, dy = (n - 1) * 6 * (n % 2 ? 1 : -1); return `<i style="left:${x(m[1])}%;transform:translateY(${dy}px)" data-t="${PLANS[k].name}, match ${m[0]}\n${m[1]} points, ${m[2]} coral${m[5] ? ', climbed' : ', no climb'}\nFinal ${m[3]} to ${m[4]}"></i>`; }).join('')}</div><b>${p.pts.toFixed(0)}</b></div>`; }).join('');
  $('axis').innerHTML = `<span></span><div>${[20, 40, 60, 80].map(v => `<em style="left:${x(v)}%">${v}${v === 80 ? ' points' : ''}</em>`).join('')}</div>`;
  $('maps').innerHTML = order.map(k => `<figure class="${k === 'front' ? 'win' : ''}"><canvas data-k="${k}" role="img" aria-label="Route map: ${PLANS[k].name}"></canvas><figcaption><b>${PLANS[k].name}</b><span>${PLANS[k].about}</span></figcaption></figure>`).join('');
  const C = ['Driving to coral', 'Picking it up', 'Driving to the reef', 'Lining up and scoring', 'Climbing', 'Algae, waiting, other']; $('tl').innerHTML = C.map((c, i) => `<span><i style="background:var(--s${i})"></i>${c}</span>`).join('');
  $('time').innerHTML = ['front', 'side', 'noclimb', 'back', 'nearest'].map(k => `<div class="tr"><span>${PLANS[k].name}</span><div class="sb">${P[k].time.map((v, i) => v < 0.5 ? '' : `<i style="flex:${v} 1 0;background:var(--s${i})" data-t="${C[i]}\n${v.toFixed(1)} s a match">${v >= 8 ? Math.round(v) : ''}</i>`).join('')}</div></div>`).join('');
  const d = S.diff, sg = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1);
  $('sure').textContent = `Fairly, not fully. Front face beat its closest rival, side-on pickups over the whole reef, in ${d[3]} of the 25 match setups both played, by ${d[0].toFixed(1)} points on average. The likely range is ${sg(d[1])} to ${sg(d[2])}, so a small edge the other way is still possible. What is clear is that it is steadier: its results spread by ${P.front.sd.toFixed(0)} points against ${P.side.sd.toFixed(0)}, and it climbed 25 times against ${P.side.climb}. Clear algae first is the one to test next: it averaged ${P.algae.pts.toFixed(0)}, but in only four matches.`;
  $('tab').tBodies[0].innerHTML = order.map(k => { const p = P[k], c = [PLANS[k].name, p.n, p.pts.toFixed(1), '±' + p.sd.toFixed(0), p.coral.toFixed(1), p.cycle.toFixed(1) + ' s', `${p.climb} of ${p.n}`, `${p.won} of ${p.n}`]; return `<tr class="${k === 'front' ? 'win' : ''}">${c.map((v, i) => `<td data-l="${['', 'Matches', 'Points', 'Spread', 'Coral', 'Trip', 'Climbs', 'Won'][i]}">${v}</td>`).join('')}</tr>`; }).join('');
  draw(); const ro = new ResizeObserver(draw); ro.observe($('maps')); ro.observe($('pair')); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', draw);
}
function draw() {
  const win = ink('--win'), line = ink('--ink'), soft = ink('--soft'), card = ink('--card'), rule = ink('--line'), dot = ink('--dot');
  // Our half of the field, drivers at the bottom
  for (const c of $('maps').querySelectorAll('canvas')) {
    const k = c.dataset.k, p = S.plans[k], w = c.clientWidth, H = 10.1, s = w / W, h = w * H / W, r = devicePixelRatio || 1; c.style.height = h + 'px'; c.width = w * r; c.height = h * r; const g = c.getContext('2d'); g.scale(r, r); g.fillStyle = card; g.fillRect(0, 0, w, h); const X = y => y * s, Y = x => h - (L - x) * s, main = k === 'front' ? win : line;
    g.strokeStyle = rule; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Y(L / 2)); g.lineTo(w, Y(L / 2)); g.stroke(); g.fillStyle = rule; for (const m of [1, -1]) { g.beginPath(); const e = m > 0 ? 0 : w; g.moveTo(e, h); g.lineTo(e + m * 1.273 * s, h); g.lineTo(e, h - 1.752 * s); g.fill(); }
    g.globalAlpha = k === 'front' ? 0.6 : 0.4; g.strokeStyle = main; g.lineWidth = 1.8; g.lineJoin = 'round'; for (const q of p.routes) { g.beginPath(); for (let i = 0; i < q.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(q[i + 1] / 100), Y(q[i] / 100)); g.stroke(); } g.globalAlpha = 1;
    const cx = X(W / 2), cy = Y(L - 4.489), R = 0.8318 / Math.cos(Math.PI / 6) * s; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(cx + R * Math.cos(i * Math.PI / 3), cy + R * Math.sin(i * Math.PI / 3)); g.closePath(); g.fillStyle = '#c8102e'; g.fill(); g.fillStyle = main; for (const m of p.marks) { g.beginPath(); g.arc(X(m[1] / 100), Y(m[0] / 100), 4, 0, 7); g.fill(); g.strokeStyle = card; g.lineWidth = 1; g.stroke(); }
  }
  const v = $('pair'), w = v.clientWidth, h = 270, q = S.pair.map(a => [a[0], a[1], a[2], a[1] - a[2]]).sort((a, b) => b[3] - a[3]), mx = 38, y = d => 128 - d / mx * 100, bw = (w - 4) / q.length; let o = `<line x1="0" x2="${w}" y1="${y(0)}" y2="${y(0)}" stroke="${soft}"/>`;
  q.forEach((a, i) => { const x = i * bw + 1, t = y(Math.max(0, a[3])), b = y(Math.min(0, a[3])), H = Math.max(2, b - t); o += `<rect x="${x}" y="${t}" width="${Math.max(3, bw - 3)}" height="${H}" rx="4" fill="${a[3] > 0 ? win : dot}"/><rect x="${x}" y="10" width="${bw}" height="240" fill="transparent" data-t="Match ${a[0]}\nFront face ${a[1]}, side-on ${a[2]}"/>`; });
  const f = q[0], l = q.at(-1); o += `<text x="2" y="${y(f[3]) - 7}">+${f[3]}</text><text x="${w - 4}" text-anchor="end" y="${y(l[3]) + 18}">−${-l[3]}</text><text x="${Math.min(bw * 8, w - 200)}" y="24">Front face scored more</text><text x="2" y="${y(-14)}">Side-on pickups scored more</text>`; v.innerHTML = o;
}

// ---------------------------------------------------------------- replay
async function replay() {
  const { Replay } = await import('./replay.js'), { View } = await import('./view.js'), say = t => { const e = $('load'); if (e) e.textContent = t; };
  const load = async k => { const r = await fetch(`data/${k}.json`); if (!r.ok) throw Error(k); const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; say(`Loading the replay, ${(n / 1e6).toFixed(1)} MB`); } return new Replay(JSON.parse(await new Blob(parts).text())); };
  try { await Promise.race([document.fonts.load('700 40px Saira'), new Promise(r => setTimeout(r, 1200))]); } catch {}
  const have = { front: await load('front') }; const view = new View($('c'), { page: true }); let R, cyc, cur = -1, t = 0, on = !matchMedia('(prefers-reduced-motion:reduce)').matches, sp = 1, last = 0, seen = true, drag = false;
  view.mode = 'cycle';
  const path = (a, b) => { const p = [], F = R.d.fps; for (let i = Math.round(a * F); i <= Math.round(b * F); i++) p.push(R.pt(i)); return p; };
  function use(k) {
    R = have[k]; cyc = R.cycles(); view.load(R); cur = -1; $('cyc').innerHTML = cyc.map((c, i) => `<button data-i="${i}">Trip ${i + 1}: ${(c.t1 - c.t0).toFixed(1)} s, L${c.lv}</button>`).join(''); for (const b of document.querySelectorAll('[data-r]')) b.setAttribute('aria-pressed', b.dataset.r === k);
  }
  function seek(v, jump) { t = Math.max(0, Math.min(R.len, v)); R.seek(t); if (jump) { for (const o of view.pops) view.s.remove(o); view.pops = []; view.seen = R.fx.length; } }
  function mark() {
    let i = cyc.findIndex(c => t >= c.t0 && t < c.t1); if (i !== cur) { cur = i; const c = cyc[i], dt = 1 / R.d.fps; view.trail(c ? [{ pts: path(c.t0, c.pick), color: '#38c9ad', t0: c.t0, dt }, { pts: path(c.pick, c.t1), color: '#ffd23f', t0: c.pick, dt }] : []); for (const b of $('cyc').children) { const me = +b.dataset.i === i; b.setAttribute('aria-current', me); if (me) $('cyc').scrollTo({ left: b.offsetLeft - $('cyc').offsetLeft - 60, behavior: 'smooth' }); } }
    view.trailAt(t); const c = cyc[i], s = Math.ceil(R.clock), set = (e, v) => { if ($(e).textContent !== v) $(e).textContent = v; }; set('cy', c ? `Trip ${i + 1}: ${(t - c.t0).toFixed(1)} s` : { auto: 'Auto', pause: 'Auto over', teleop: t < cyc[0]?.t0 ? 'Teleop' : 'Endgame', post: 'Match over', done: 'Match over' }[R.phase]); set('task', R.brain.task); set('ck', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); set('sr', String(R.score[0])); set('sb', String(R.score[1])); if (!drag) $('bar').value = t;
  }
  function frame(n) { const dt = Math.min(0.06, (n - last) / 1000 || 0.016); last = n; if (seen && !document.hidden) { if (on && !drag) { seek(t + dt * sp); if (t >= R.len) seek(cyc[0].t0, true); } mark(); view.draw(dt); } requestAnimationFrame(frame); }
  const play = v => { on = v; $('play').textContent = v ? 'Pause' : 'Play'; };
  $('play').onclick = () => play(!on); $('sp').onclick = () => { sp = { 1: 2, 2: 4, 4: 0.5, 0.5: 1 }[sp]; $('sp').textContent = (sp === 0.5 ? '½' : sp) + 'x'; }; $('cam').onchange = e => view.setMode(e.target.value); $('bar').oninput = e => { drag = true; seek(+e.target.value, true); }; $('bar').onchange = () => drag = false; $('cyc').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { seek(cyc[+b.dataset.i].t0 + 0.01, true); play(true); } };
  document.querySelector('.seg').onclick = async e => { const b = e.target.closest('[data-r]'); if (!b) return; const k = b.dataset.r; if (!have[k]) { const was = b.textContent; b.disabled = true; b.textContent = 'Loading'; try { have[k] = await load(k); } catch { return; } finally { b.disabled = false; b.textContent = was; } } const keep = t; use(k); seek(keep, true); };
  new IntersectionObserver(e => seen = e[0].isIntersecting).observe($('stage')); use('front'); play(on); seek(cyc.find(c => c.t0 > 17)?.t0 ?? 18, true); $('load').remove(); $('hud').hidden = $('ctl').hidden = false; window.__r = { view, get R() { return R; }, seek, mark, cyc: () => cyc, play }; requestAnimationFrame(frame);
}
get('data/stats.json').then(s => { S = s; stats(); }).catch(e => { console.error(e); $('figs').textContent = 'The statistics could not load. Reload the page to try again.'; });
replay().catch(e => { console.error(e); const l = $('load'); if (l) l.textContent = 'The 3D replay could not start in this browser. The statistics below still work.'; });
