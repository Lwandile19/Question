'use strict';

// Heart-shaped bouquet of peonies, lilies, chrysanthemums, lily of the valley and baby's breath.
// Same contract as the old file: buildBouquet(svg) draws into the svg and returns the
// clickable flower <g class="rose"> elements that script.js already uses for hover, pulse and bloom.
function buildBouquet(svg) {
  const NS = 'http://www.w3.org/2000/svg', TURN = Math.PI * 2, MID = [280, 250];
  const tones = {
    pink:   { fill: ['#ffd0e4', '#ff9ccb', '#f4619f', '#c93a86'], line: '#ff8fc0', halo: '#ff6fae91' },
    lilac:  { fill: ['#f6e6ff', '#e2c0fb', '#c993f0', '#a967dc'], line: '#dcb0fb', halo: '#cf9af58a' },
    violet: { fill: ['#e0c4ff', '#c19bf7', '#9f68e3', '#7a3fc4'], line: '#b88af0', halo: '#b57cf591' },
    orchid: { fill: ['#ffd6ee', '#f4a4df', '#d672d0', '#b24cb8'], line: '#eb8be0', halo: '#e47ae48a' }
  };
  const toneFor = { peony: ['pink', 'lilac', 'orchid'], lily: ['lilac', 'pink', 'orchid'], chrysanthemum: ['violet', 'pink', 'orchid', 'violet'] };
  const names = { peony: 'Peony', lily: 'Lily', chrysanthemum: 'Chrysanthemum' };
  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const f1 = n => n.toFixed(1);

  // ---- svg helpers (same look as the old svgElement / tracedPath) ----
  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const trace = (d, cls, delay, dur, style = '') => el('path', { d, class: 'trace ' + cls, pathLength: 1, style: `--delay:${delay}s;--duration:${dur}s;${style}` });
  const fillIn = (d, cls, delay, style) => el('path', { d, class: cls + ' reveal-fill', style: `--fill-delay:${delay}s;${style}` });
  const circ = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${r} ${r} 0 1 0 ${f1(2 * r)} 0a${r} ${r} 0 1 0 ${f1(-2 * r)} 0`;
  const spoke = (a, r0, r1) => `M${f1(Math.sin(a) * r0)} ${f1(-Math.cos(a) * r0)}L${f1(Math.sin(a) * r1)} ${f1(-Math.cos(a) * r1)}`;

  // n petals around the origin, pointing outwards. round = soft tips (peony, chrysanthemum), else pointed (lily)
  function ring(n, len, w, spin, round) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = i / n * TURN + spin, c = Math.cos(a), s = Math.sin(a);
      const P = (x, y) => `${f1(x * c - y * s)} ${f1(x * s + y * c)}`;
      d += round
        ? `M0 0C${P(-w * 1.15, -len * .15)} ${P(-w * 1.25, -len * 1.04)} ${P(0, -len)}C${P(w * 1.25, -len * 1.04)} ${P(w * 1.15, -len * .15)} 0 0Z`
        : `M0 0C${P(-w * .75, -len * .3)} ${P(-w * .6, -len * .78)} ${P(0, -len)}C${P(w * .6, -len * .78)} ${P(w * .75, -len * .3)} 0 0Z`;
    }
    return d;
  }
  const recipes = {
    peony: () => [ring(8, 100, 40, 0, true), ring(7, 78, 36, .3, true), ring(6, 56, 30, .6, true), ring(5, 34, 22, .9, true)],
    lily: () => [ring(3, 100, 40, 0, false), ring(3, 92, 40, Math.PI / 3, false)],
    chrysanthemum: () => [ring(22, 100, 8.5, 0, true), ring(18, 80, 8.5, .15, true), ring(14, 60, 8, .3, true), ring(10, 38, 7, .45, true)]
  };

  // ---- heart outline and flower layout ----
  const outline = Array.from({ length: 160 }, (_, i) => {
    const t = i / 160 * TURN;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [280 + x * 12.4, 70 + (12 - y) * 12.4];
  });
  const inside = (px, py) => {
    let c = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [xi, yi] = outline[i], [xj, yj] = outline[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const layout = [];
  function add(x, y, r, kind) {
    const fits = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => inside(x + dx * r * .7, y + dy * r * .7));
    if (!fits || layout.some(f => Math.hypot(f.x - x, f.y - y) < (f.r + r) * .86)) return false;
    layout.push({ x, y, r, kind });
    return true;
  }
  const rimKinds = ['peony', 'chrysanthemum', 'lily', 'chrysanthemum'], rimSizes = [32, 23, 29, 23];
  for (let i = 0; i < 18; i++) {                       // flowers along the edge shape the heart
    const [px, py] = outline[Math.round(i / 18 * 160) % 160];
    const dx = MID[0] - px, dy = MID[1] - py, d = Math.hypot(dx, dy), r = rimSizes[i % 4];
    add(px + dx / d * r * .8, py + dy / d * r * .8, r, rimKinds[i % 4]);
  }
  [['peony', 32, 6], ['lily', 29, 6], ['chrysanthemum', 24, 8], ['chrysanthemum', 16, 10]].forEach(([kind, r, n]) => {
    for (let i = 0; i < n; i++) for (let k = 0; k < 150; k++) if (add(60 + rand() * 440, 60 + rand() * 380, r, kind)) break;
  });
  layout.sort((a, b) => b.y - a.y);                    // bloom from the bottom of the heart upwards

  // ---- stems, leaves, lily of the valley (behind the flowers) ----
  const artwork = el('g', { class: 'artwork' });
  const branches = el('g', { 'aria-hidden': 'true' });
  ['M280 418C279 470 276 540 266 597', 'M280 418C281 470 285 540 292 597', 'M262 400C262 470 250 540 238 590',
   'M298 400C298 470 310 540 322 590', 'M280 410C280 480 280 550 280 597']
    .forEach((d, i) => branches.append(trace(d, 'stem', 1 + i * .09, 1.65)));

  layout.filter(f => Math.hypot(f.x - MID[0], f.y - MID[1]) > 100).slice(0, 18).forEach((f, i) => {
    const angle = Math.atan2(f.y - MID[1], f.x - MID[0]) * 180 / Math.PI + 90 + (i % 2 ? 22 : -22);
    const delay = 2 + (430 - f.y) / 360 * 1.4, d = 'M0 0C16 -20 15 -48 0 -70C-15 -48 -16 -20 0 0Z';
    const leaf = el('g', { class: 'leaf-life', style: `--breeze-delay:${-i * .38}s` });
    leaf.append(fillIn(d, 'leaf-fill', delay + .35, ''), trace(d, 'leaf-line', delay, .52),
      trace('M0 -4L0 -64M0 -22L-9 -34M0 -22L9 -34M0 -40L-7 -50M0 -40L7 -50', 'leaf-veins', delay + .2, .55));
    const pos = el('g', { transform: `translate(${f1(f.x)} ${f1(f.y)}) rotate(${f1(angle)}) scale(${(.55 + rand() * .3).toFixed(2)})` });
    pos.append(leaf);
    branches.append(pos);
  });

  [.6, 1.2, 1.9, 2.6, -.6, -1.2, -1.9, -2.6].forEach((t, i) => {
    const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const P = [280 + x * 12.4 * .96, 70 + (12 - y) * 12.4 * .98], d = Math.hypot(P[0] - MID[0], P[1] - MID[1]);
    const D = { x: (P[0] - MID[0]) / d, y: (P[1] - MID[1]) / d }, n = { x: -D.y, y: D.x };
    const c = [P[0] + D.x * 22 + n.x * 14, P[1] + D.y * 22 + n.y * 14], e = [P[0] + D.x * 46 + n.x * 8, P[1] + D.y * 46 + n.y * 8];
    let bells = '';
    for (let b = 1; b <= 6; b++) {
      const u = .3 + b * .11, w = 1 - u;
      bells += circ(w * w * P[0] + 2 * w * u * c[0] + u * u * e[0], w * w * P[1] + 2 * w * u * c[1] + u * u * e[1] + 6, 3.4);
    }
    const delay = 3 + (430 - P[1]) / 360 * 1.5 + i * .02;
    branches.append(trace(`M${f1(P[0])} ${f1(P[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(e[0])} ${f1(e[1])}`, 'sprig', delay, .9, 'stroke:#78c398;stroke-width:1.4'),
      fillIn(bells, 'bells', delay + .7, 'fill:#fff8fd;stroke:#dcb8f2;stroke-width:.9'));
  });
  artwork.append(branches);

  // ---- the flowers ----
  const roseButtons = layout.map(({ x, y, r, kind }, index) => {
    const toneName = toneFor[kind][index % toneFor[kind].length], tone = tones[toneName];
    const scale = r / 100, sw = 1.3 / scale, delay = 2.6 + (430 - y) / 360 * 2.1 + rand() * .3;
    const placement = el('g', { transform: `translate(${f1(x)} ${f1(y)}) rotate(${Math.round(rand() * 360)}) scale(${scale.toFixed(3)})` });
    const rose = el('g', {
      class: `rose ${toneName}`, role: 'button', tabindex: '-1', 'aria-label': names[kind],
      style: `--halo:${tone.halo};--bloom-delay:${(5 + index * .05).toFixed(2)}s;--breath:${6.5 + (index % 7) * .75}s;--offset:${-index * 1.35}s`
    });
    const breathing = el('g', { class: 'rose-life' }), ink = el('g', { class: 'rose-ink' });
    recipes[kind]().forEach((d, i) => {
      ink.append(fillIn(d, 'flower-fill', delay + .3 + i * .3, `fill:${tone.fill[i]};fill-opacity:${(.3 + i * .1).toFixed(2)}`),
        trace(d, 'flower-line', delay + i * .3, .9, `stroke:${tone.line};stroke-width:${f1(sw * (1 - i * .1))}`));
    });
    if (kind === 'lily') {
      let veins = '', stamens = '', anthers = '';
      for (let j = 0; j < 6; j++) {
        const a = (j + .5) * TURN / 6;
        veins += spoke(j * TURN / 6, 12, 74); stamens += spoke(a, 0, 46); anthers += circ(Math.sin(a) * 46, -Math.cos(a) * 46, 5);
      }
      ink.append(trace(veins, 'flower-line', delay + .5, .7, `stroke:${tone.line};stroke-width:${f1(sw * .7)}`),
        trace(stamens, 'flower-line', delay + .9, .5, `stroke:${tone.fill[3]};stroke-width:${f1(sw * .7)}`),
        fillIn(anthers, 'flower-fill', delay + 1.3, 'fill:#ffd36e'));
    } else {
      ink.append(el('circle', { r: kind === 'peony' ? 9 : 8, class: 'reveal-fill', style: `fill:#ffe9a8;--fill-delay:${delay + 1.2}s` }));
    }
    breathing.append(ink);
    rose.append(breathing, el('circle', { r: 88, class: 'rose-hit' }));
    placement.append(rose);
    artwork.append(placement);
    return rose;
  });

  // ---- baby's breath on top (never blocks clicks on the flowers) ----
  const front = el('g', { 'aria-hidden': 'true', 'pointer-events': 'none' });
  function spray(x, y, deg, len, delay) {
    let stems = '', blooms = '';
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * .42 + (rand() - .5) * .2, l = len * (.7 + rand() * .5), ex = Math.sin(a) * l, ey = -Math.cos(a) * l;
      stems += `M0 0L${f1(ex)} ${f1(ey)}`;
      blooms += circ(ex, ey, 2.2 + rand()) + circ(ex * .6, ey * .6, 1.7);
    }
    const g = el('g', { transform: `translate(${f1(x)} ${f1(y)}) rotate(${f1(deg)})` });
    g.append(trace(stems, 'gyp', delay, .8, 'stroke:#cfe8d8;stroke-width:.7'), fillIn(blooms, 'gyp-bloom', delay + .5, 'fill:#fff'));
    front.append(g);
  }
  for (let i = 0; i < 20; i++) {                       // around the rim, fanning outwards
    const [px, py] = outline[Math.round(i / 20 * 160 + 4) % 160], a = Math.atan2(py - MID[1], px - MID[0]);
    spray(px - Math.cos(a) * 6, py - Math.sin(a) * 6, a * 180 / Math.PI + 90, 24 + rand() * 10, 4.4 + rand() * 1.4);
  }
  for (let i = 0, n = 0; i < 800 && n < 22; i++) {     // inside, only where a gap is left
    const x = 80 + rand() * 400, y = 70 + rand() * 360;
    if (!inside(x, y) || layout.some(f => Math.hypot(f.x - x, f.y - y) < f.r * .7 + 7)) continue;
    spray(x, y, (rand() - .5) * 70, 14 + rand() * 8, 4.6 + rand() * 1.4); n++;
  }
  artwork.append(front);

  svg.append(artwork);
  return roseButtons;
}
