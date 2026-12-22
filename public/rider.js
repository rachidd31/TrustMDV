/* The rider: a small Moroccan cyclist who rides on top of the hero words and follows the cursor.
   His wheels roll on the real letter shapes: each line of text is drawn off screen and scanned for its top edge. */
{
const head = document.querySelector('.head'), texts = [...head.querySelectorAll('[data-ride]')];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const WHEEL = 32, HALF = 51, CX = 99, CY = 150;      // drawing units: wheel radius, half wheelbase, point between the axles

/* ---- drawing ---- */
const spokes = Array.from({ length: 8 }, (_, i) => `<path d="M0 0L${(28 * Math.cos(i * Math.PI / 4)).toFixed(1)} ${(28 * Math.sin(i * Math.PI / 4)).toFixed(1)}"/>`).join('');
const wheel = (x, id) => `<g transform="translate(${x} 150)"><circle r="30" fill="none" stroke="#0a1738" stroke-width="5"/><circle r="26" fill="none" stroke="#f4f7ff" stroke-width="1.8"/><g data-r="${id}" stroke="#d5def5" stroke-width="1.1">${spokes}<circle r="27.5" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 166" /></g><circle r="4" fill="#f4f7ff"/></g>`;
const slipper = c => `<path d="M-7-5C-10 1-9 6-5 7L9 7C16 7 20 4 21-1C16 1 11-1 7-5C3-8-4-8-7-5Z" fill="${c}"/><path d="M-6 7L10 7" stroke="#8a5a12" stroke-width="2" stroke-linecap="round"/>`;
head.insertAdjacentHTML('beforeend', `<div class="rider" aria-hidden="true"><svg viewBox="0 -14 200 200">
<defs>
 <linearGradient id="rd-cloth" x1="0" x2="1" y1=".2" y2=".6"><stop offset="0" stop-color="#d9bf97"/><stop offset=".45" stop-color="#f6e8cd"/><stop offset="1" stop-color="#fff6e2"/></linearGradient>
 <linearGradient id="rd-fez" x1="0" x2="1"><stop offset="0" stop-color="#8f1016"/><stop offset=".6" stop-color="#d3262b"/><stop offset="1" stop-color="#e8433f"/></linearGradient>
 <linearGradient id="rd-skin" x1="0" x2="1"><stop offset="0" stop-color="#a9683d"/><stop offset="1" stop-color="#d1935f"/></linearGradient>
</defs>
${wheel(48, 'w1')}${wheel(150, 'w2')}
<g data-r="farcrank" stroke="#9fb0d8" stroke-width="4" stroke-linecap="round"><path/></g>
<path data-r="farshin" stroke="#87502d" stroke-width="9" stroke-linecap="round" fill="none"/>
<g data-r="farfoot">${slipper('#d79f1d')}</g>
<path data-r="farskirt" fill="#b99a6d"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="M12 141A37 37 0 0 1 62 115M114 141A37 37 0 0 1 164 116" stroke="#159a68" stroke-width="4"/>
 <path d="M48 150L94 150L78 102M48 150L80 108M94 150C112 146 128 122 137 100M80 109C98 120 122 116 138 102" stroke="#3ddc97" stroke-width="5"/>
 <path d="M150 150C147 134 142 116 135 84" stroke="#3ddc97" stroke-width="5"/>
 <path d="M135 84C133 77 140 74 137 74C131 73 127 76 123 80" stroke="#e8eefc" stroke-width="3.6"/>
 <path d="M126 77L120 82" stroke="#0a1738" stroke-width="5.5"/>
</g>
<path d="M62 98C70 94 84 95 92 98C90 103 76 104 72 106C66 106 61 103 62 98Z" fill="#4a2413"/>
<g>
 <path d="M150 79C146 70 150 66 153 72C153 62 159 60 160 69C164 60 170 63 166 71C172 67 175 72 170 79Z" fill="#2fbf6d"/><path d="M153 78C154 72 155 70 154 67M162 78C162 72 163 70 164 66" stroke="#0f7d43" stroke-width="1.4" fill="none"/>
 <path d="M143 79C144 72 153 71 156 79Z" fill="#e9a94f"/>
 <path d="M140 78L176 78L171 101C170 104 147 104 146 101Z" fill="#c98b4c"/><path d="M142 85.500H174M144 93H172M150 79L153 103M158 79V103M167 79L164 103" stroke="#85521f" stroke-width="1.7"/><path d="M139 78H177" stroke="#eab676" stroke-width="4" stroke-linecap="round"/>
</g>
<g data-r="crank"><circle cx="94" cy="150" r="9" fill="none" stroke="#f4f7ff" stroke-width="3"/><path stroke="#f4f7ff" stroke-width="4" stroke-linecap="round"/></g>
<path data-r="shin" stroke="url(#rd-skin)" stroke-width="10" stroke-linecap="round" fill="none"/>
<path data-r="shin2" stroke="#bd7d4c" stroke-width="10" stroke-linecap="round" fill="none"/>
<g data-r="foot">${slipper('#ffd23f')}</g>
<g data-r="body">
 <path data-r="tail" fill="#c9ab7c"/>
 <path d="M95 32L111 36L113 48L95 50Z" fill="#a9683d"/>
 <path data-r="robe" fill="url(#rd-cloth)"/>
 <path data-r="folds" fill="none" stroke="#b98d57" stroke-width="1.9" stroke-linecap="round"/>
 <path data-r="trim" d="M103 49C106 59 104 71 98 81" fill="none" stroke="#8c4a21" stroke-width="2.4" stroke-dasharray="3 2"/>
 <path data-r="hood" fill="#ead3ab"/><path data-r="hood2" fill="none" stroke="#b98d57" stroke-width="2"/>
 <g data-r="face">
  <path d="M93 24C92 13 100 8 107 9C114 10 117 15 116.500 20C117 22.500 119.500 25.500 120 27.500C120 29.500 118 30 117.200 30C118 37 114 42 108 42C99 42 93.500 34 93 24Z" fill="url(#rd-skin)"/>
  <path d="M94.500 17C93 34 100 45 109 45C116 45 119 39 118 33.500C115 35 112 34 110 32C106 34 102 31 100.500 17Z" fill="#23150e"/>
  <path d="M109 31.500C112 28 117 28.500 120 31.500C117 33.500 112 34 109 31.500Z" fill="#23150e"/><path d="M111.500 35.500C113.500 37.500 116 37.300 117.300 35.500" stroke="#d98873" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M106 27.500C108 29 110 29 111.500 28" stroke="#b8764a" stroke-width="1" fill="none" stroke-linecap="round"/>
  <ellipse cx="98.500" cy="25" rx="3" ry="4.200" fill="#b8764a"/><path d="M98 23C100 24 100 26 98.500 27" stroke="#8a5030" fill="none"/>
  <ellipse cx="112.300" cy="22.500" rx="2.900" ry="2.100" fill="#fff"/><circle cx="113.200" cy="22.500" r="1.700" fill="#1a0f09"/><path d="M109.200 21.200C111 19.800 113.500 19.800 115.300 21.300" stroke="#5b3018" stroke-width="1" fill="none"/><path d="M108.500 17.800C111 16.500 114 16.600 116 17.800" stroke="#23150e" stroke-width="1.900" fill="none" stroke-linecap="round"/>
  <path d="M91 18L95-4C101-8 110-7 114-3L118 14C109 10 99 11 91 18Z" fill="url(#rd-fez)"/><path d="M95-4C101-8 110-7 114-3C108-1 100-1 95-4Z" fill="#a5161c"/>
  <path data-r="tassel" fill="none" stroke="#140c08" stroke-width="2.200" stroke-linecap="round"/><path data-r="tuft" stroke="#140c08" stroke-width="4.500" stroke-linecap="round"/>
 </g>
 <path d="M91 50C96 45 105 47 108 54L117 69L130 74C131 78 129 82 126 84C119 84 112 83 107 79C99 73 92 63 91 50Z" fill="#fff3da"/>
 <path d="M91 50C92 63 99 73 107 79C112 83 119 84 126 84C115 79 104 70 99 56Z" fill="#dcc093"/><path d="M130 74C131 78 129 82 126 84" stroke="#8c4a21" stroke-width="2.400" fill="none"/>
 <path d="M127 76C131 74 135 76 134 79C133 82 129 83 126 81Z" fill="#d1935f"/>
</g></svg></div>`);
const el = head.querySelector('.rider'), svg = el.firstElementChild, R = {};
svg.querySelectorAll('[data-r]').forEach(e => R[e.dataset.r] = e);
const f = n => n.toFixed(1), set = (k, d) => R[k].setAttribute('d', d);

/* hip fixed on the saddle, foot fixed on the pedal: the knee is wherever a real leg would bend */
function leg(a) {
  const px = 94 + 13 * Math.cos(a), py = 150 + 13 * Math.sin(a), ax = px - 3, ay = py - 8, hx = 80, hy = 91, L = 38;
  const dx = ax - hx, dy = ay - hy, d = Math.min(Math.hypot(dx, dy), 2 * L - .5), h = Math.sqrt(L * L - d * d / 4), n = Math.hypot(dx, dy);
  return { px, py, ax, ay, kx: hx + dx / 2 + dy / n * h, ky: hy + dy / 2 - dx / n * h };
}
function skirt(g, w) { // robe over thigh and knee, hem halfway down the shin
  const hx = g.kx + (g.ax - g.kx) * .5, hy = g.ky + (g.ay - g.ky) * .5;
  return `Q${f(g.kx - 8)} ${f(g.ky - 12)} ${f(g.kx + 5)} ${f(g.ky - 6)}Q${f(g.kx + 10)} ${f(g.ky)} ${f(hx + 9)} ${f(hy + 1)}Q${f(hx)} ${f(hy + 5)} ${f(hx - 11 - w)} ${f(hy + 2)}Q${f(g.kx - 18 - w)} ${f(g.ky + 15)} 72 108`;
}
function pose(turn, crank, wind, t) {
  const near = leg(crank), far = leg(crank + Math.PI), w = wind * 5, fl = Math.sin(t * 14) * wind * 3;
  R.w1.setAttribute('transform', `rotate(${f(turn * 57.3)})`); R.w2.setAttribute('transform', `rotate(${f(turn * 57.3 + 40)})`);
  R.farcrank.firstChild.setAttribute('d', `M94 150L${f(far.px)} ${f(far.py)}`); R.crank.lastChild.setAttribute('d', `M94 150L${f(near.px)} ${f(near.py)}`);
  set('farshin', `M${f(far.kx)} ${f(far.ky)}L${f(far.ax)} ${f(far.ay)}`); set('shin', `M${f(near.kx)} ${f(near.ky)}L${f(near.ax)} ${f(near.ay)}`); set('shin2', `M${f(near.kx)} ${f(near.ky)}L${f(near.ax)} ${f(near.ay)}`);
  R.farfoot.setAttribute('transform', `translate(${f(far.ax)} ${f(far.ay + 1)}) rotate(${f(7 * Math.cos(crank))})`); R.foot.setAttribute('transform', `translate(${f(near.ax)} ${f(near.ay + 1)}) rotate(${f(-7 * Math.cos(crank))})`);
  set('farskirt', `M76 84L98 82${skirt(far, w)}Z`);
  set('robe', `M107 44C115 56 111 72 101 83${skirt(near, w)}C61 104 60 92 63 83C65 67 74 50 91 42C96 40 103 41 107 44Z`);
  set('folds', `M92 80Q${f((92 + near.kx) / 2)} ${f(near.ky - 4)} ${f(near.kx - 2)} ${f(near.ky + 4)}M72 84Q74 98 ${f(near.kx - 16)} ${f(near.ky + 9)}M83 56Q74 68 72 82`);
  set('tail', `M66 84C58 92 ${f(58 - w * 2)} ${f(102 - w + fl)} ${f(54 - w * 3)} ${f(112 - w * 2 + fl)}Q${f(66 - w)} ${f(116 - w - fl)} 78 108Z`);
  set('hood', `M103 43C95 33 84 34 77 44C71 52 ${f(62 - w)} ${f(58 - w + fl)} ${f(55 - w * 2)} ${f(63 - w * 2 + fl)}C${f(68 - w)} ${f(70 - w)} 84 66 92 55C96 50 101 48 103 43Z`);
  set('hood2', `M100 43C92 41 85 46 80 54Q74 61 ${f(64 - w)} ${f(63 - w + fl)}`);
  set('tassel', `M104-5Q${f(94 - w)} -8 ${f(90 - w * 1.6)} ${f(6 - w + fl)}`); R.tuft.setAttribute('d', `M${f(90 - w * 1.6)} ${f(6 - w + fl)}L${f(89 - w * 2.3)} ${f(12 - w * 1.5 + fl * 1.4)}`);
  R.body.setAttribute('transform', `translate(0 ${f(Math.sin(crank * 2) * .9)})`); 
}

/* ---- the road: one height profile per line of text ---- */
let roads = [], scale = .3, box;
function survey() {
  box = head.getBoundingClientRect(); roads = [];
  const size = parseFloat(getComputedStyle(texts[0]).fontSize), high = Math.min(60, Math.max(46, size * 1.04));
  scale = high / 190; el.style.width = el.style.height = 200 * scale + 'px';
  const r = WHEEL * scale, half = Math.round(HALF * scale), cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
  for (const t of texts) {
    const cs = getComputedStyle(t), fs = parseFloat(cs.fontSize), node = t.firstChild, lines = [];
    for (const m of node.data.matchAll(/\S+/g)) {
      const g = document.createRange(); g.setStart(node, m.index); g.setEnd(node, m.index + m[0].length); const b = g.getBoundingClientRect(), l = lines.at(-1);
      if (l && Math.abs(l.top - b.top) < fs / 2) { l.words.push(m[0]); l.left = Math.min(l.left, b.left); l.right = Math.max(l.right, b.right); } else lines.push({ top: b.top, height: b.height, left: b.left, right: b.right, words: [m[0]] });
    }
    for (const l of lines) {
      const W = Math.ceil(l.right - l.left), H = Math.ceil(l.height * 1.3), up = Math.ceil(l.height * .15); if (W < 60) continue;
      cv.width = W; cv.height = H; c.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; if ('fontStretch' in c) c.fontStretch = cs.fontStretch === '75%' ? 'condensed' : 'normal';
      c.direction = cs.direction; c.textAlign = 'left';
      const s = l.words.join(' '), m = c.measureText(s), asc = m.fontBoundingBoxAscent ?? fs * .9, base = up + (l.height - asc - (m.fontBoundingBoxDescent ?? fs * .25)) / 2 + asc;
      c.setTransform(W / m.width, 0, 0, 1, 0, 0); c.fillText(s, 0, base);
      const px = c.getImageData(0, 0, W, H).data, top = new Array(W).fill(null), low = base - fs * .28;
      for (let x = 0; x < W; x++) for (let y = 0; y < low; y++) if (px[(y * W + x) * 4 + 3] > 110) { top[x] = y; break; }
      const first = top.findIndex(v => v !== null); if (first < 0) continue;
      for (let x = 0, a = first; x < W; x++) if (top[x] !== null) { for (let k = a + 1; k < x; k++) top[k] = top[a] + (top[x] - top[a]) * (k - a) / (x - a); a = x; }  // bridge the gaps between words
      let lastY = top[first]; for (let x = 0; x < W; x++) { if (top[x] === null) top[x] = lastY; else lastY = top[x]; }
      const ri = Math.floor(r), axle = top.map((_, x) => { let y = 1e9; for (let d = -ri; d <= ri; d++) { const q = top[x + d]; if (q !== undefined) y = Math.min(y, q - Math.sqrt(r * r - d * d)); } return y; });
      const y = axle.map((_, x) => { let a = 0, n = 0; for (let d = -5; d <= 5; d++) if (axle[x + d] !== undefined) { a += axle[x + d]; n++; } return a / n + l.top - up - box.top; });
      roads.push({ l: l.left - box.left, w: W, y, mid: l.top - box.top + l.height / 2, half });
    }
  }
}
function at(o, x) { // where the bike sits and how it leans at x on road o
  const i = v => o.y[Math.max(0, Math.min(o.w - 1, Math.round(v - o.l)))], a = i(x - o.half), b = i(x + o.half);
  return { y: (a + b) / 2, tilt: Math.atan2(b - a, 2 * o.half) };
}
const clampX = (o, x) => Math.max(o.l + o.half * .8, Math.min(o.l + o.w - o.half * .8, x));

/* ---- riding ---- */
const b = { road: 0, x: 0, y: 0, v: 0, tilt: 0, dir: 1, face: 1, turn: 0, crank: .9, wind: 0, squash: 0, hop: null };
let cur = null, raf = 0, last = 0;
function show(t) {
  const sx = b.face, sy = 1 - b.squash * .16;
  el.style.transform = `translate(${f(b.x)}px,${f(b.y)}px) rotate(${b.tilt.toFixed(3)}rad) scale(${(Math.abs(sx) < .12 ? .12 * (sx < 0 ? -1 : 1) : sx).toFixed(2)},${sy.toFixed(2)})`;
  pose(b.turn, b.crank, b.wind, t);
}
function pick() {
  let best = b.road, bd = Infinity;
  roads.forEach((o, i) => { const dx = Math.max(o.l - cur.x, 0, cur.x - o.l - o.w), d = Math.hypot(dx, cur.y - o.mid) - (i === b.road ? 10 : 0); if (d < bd) { bd = d; best = i; } });
  return best;
}
function frame(now) {
  const dt = Math.min(.034, (now - last) / 1000 || .016), t = now / 1000; last = now; let busy = false;
  if (!roads.length) { raf = 0; return; }
  if (b.hop) {
    const h = b.hop; h.t = Math.min(1, h.t + dt / h.dur); const e = h.t, ox = b.x;
    b.x = h.x0 + (h.x1 - h.x0) * e; b.y = h.y0 + (h.y1 - h.y0) * e - h.high * 4 * e * (1 - e);
    b.tilt = (h.x1 >= h.x0 ? -1 : 1) * .38 * Math.cos(e * Math.PI) * Math.min(1, Math.abs(h.x1 - h.x0) / 60) * (1 - e * .4);
    b.v = (b.x - ox) / dt * .5; b.turn += dt * 9 * b.dir * b.dir; busy = true;
    if (e === 1) { b.hop = null; b.road = h.road; b.squash = 1; }
  } else {
    if (cur) { const p = pick(); if (p !== b.road) { const o = roads[p], x1 = clampX(o, cur.x), y1 = at(o, x1).y, d = Math.hypot(x1 - b.x, y1 - b.y); if (Math.abs(x1 - b.x) > 6) b.dir = Math.sign(x1 - b.x); b.hop = { road: p, x0: b.x, y0: b.y, x1, y1, t: 0, dur: Math.min(.95, .38 + d / 900), high: 16 + d * .13 }; busy = true; } }
    const o = roads[b.road];
    if (!b.hop) {
      let want = 0;
      if (cur) { const goal = clampX(o, cur.x), gap = goal - b.x, stop = Math.abs(cur.x - goal) > 1 ? 0 : 14; if (Math.abs(gap) > stop + 1.5) { want = Math.max(-560, Math.min(560, (gap - Math.sign(gap) * stop) * 5.5)); if (Math.abs(gap) > stop + 5) b.dir = Math.sign(gap); } }
      b.v += (want - b.v) * Math.min(1, dt * 9); if (!want && Math.abs(b.v) < 4) b.v = 0;
      const nx = clampX(o, b.x + b.v * dt), moved = nx - b.x; b.x = nx; b.turn += Math.abs(moved) / (WHEEL * scale); b.crank += Math.abs(moved) / (WHEEL * scale) * .55;
      const p = at(o, b.x), k = Math.min(1, dt * 22); b.y += (p.y - b.y) * k; b.tilt += (p.tilt - b.tilt) * Math.min(1, dt * 16);
      busy ||= b.v !== 0 || Math.abs(p.y - b.y) > .2 || Math.abs(p.tilt - b.tilt) > .005;
    }
  }
  b.face += (b.dir - b.face) * Math.min(1, dt * 14); if (Math.abs(b.dir - b.face) < .01) b.face = b.dir; else busy = true;
  b.wind += (Math.min(1, Math.abs(b.v) / 330) - b.wind) * Math.min(1, dt * 6); if (b.wind > .02) busy = true; else b.wind = 0;
  b.squash = Math.max(0, b.squash - dt * 5); if (b.squash) busy = true;
  show(t); raf = busy ? requestAnimationFrame(frame) : 0;
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

addEventListener('pointermove', follow, { passive: true }); addEventListener('pointerdown', follow, { passive: true });
function follow(e) {
  if (calm || !roads.length || document.querySelector('dialog[open]')) return;
  const h = head.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top;
  if (y < -70 || y > h.height + 60) return;           // near the words is enough
  cur = { x, y }; wake();
}
function park(end) { const o = roads[Math.min(b.road, roads.length - 1)]; if (!o) return; b.road = roads.indexOf(o); b.hop = null; b.x = clampX(o, end); Object.assign(b, at(o, b.x)); show(0); }
let w0 = 0;
new ResizeObserver(() => { if (head.clientWidth !== w0) { w0 = head.clientWidth; const x = b.x; survey(); cur = null; park(x); } }).observe(head);
const begin = () => { survey(); const o = roads[0]; if (!o) return; park(calm ? 1e5 : 0); el.classList.add('on'); if (!calm) { cur = { x: o.l + o.w - 30, y: o.mid }; wake(); } };  // he rides in along the first line
Promise.race([document.fonts ? Promise.all(texts.map(t => { const c = getComputedStyle(t); return document.fonts.load(`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`, t.textContent); })).then(() => document.fonts.ready) : 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(begin);
document.fonts?.addEventListener?.('loadingdone', () => { if (!roads.length) return; const x = b.x; survey(); if (!raf) park(x); });
}
