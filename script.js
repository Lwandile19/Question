'use strict';

const copy = {
  lead: 'So, I have a question...',
  question: 'May I officially take you out on our first date?',
  ending: "It's a date!! ♡ See you Monday, 7 December 2026."
};

const timing = {
  ready: 8000,
  hearts: 6000,
  gather: 2350,
  leadLetter: 59,
  pause: 420,
  questionLetter: 76,
  answerDelay: 350
};

const settings = {
  ambientCount: 150,
  heartCount: 430,
  maxEffects: 1100,
  pixelRatioLimit: 2
};

const root = document.querySelector('#experience');
const stage = document.querySelector('.stage');
const parallax = document.querySelector('.bouquet-parallax');
const canvas = document.querySelector('#particles');
const context = canvas.getContext('2d', { alpha: true });
const heartLayer = document.querySelector('#hearts');
const intro = document.querySelector('#intro');
const question = document.querySelector('#question');
const ending = document.querySelector('#ending');
const openHeart = document.querySelector('#open-heart');
const yes = document.querySelector('#yes');
const lead = document.querySelector('#question-lead');
const title = document.querySelector('#question-title');
const announcement = document.querySelector('#announcement');
const record = document.querySelector('#record');
const restore = document.querySelector('#restore');
const fullscreen = document.querySelector('#fullscreen');
const roses = buildBouquet(document.querySelector('#bouquet'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');

const TAU = Math.PI * 2;
const heartPath = 'M16 28C13 25 2 19 2 11.6 2 4.2 11 2 16 8.5 21 2 30 4.2 30 11.6 30 19 19 25 16 28Z';
const colors = ['#ffd0e0', '#ff82fb', '#c143d5', '#e628f4'];
const heartPositions = [
  [-.42, .18, 34, -17], [.39, .13, 23, 15],
  [-.56, .35, 19, 14], [.51, .34, 38, 17],
  [-.37, .52, 26, -15], [.39, .55, 23, 16],
  [-.62, .57, 13, -11], [.60, .49, 15, 11],
  [-.66, .24, 15, -19], [.64, .22, 17, 19],
  [-.49, .72, 14, 16], [.51, .73, 17, -16]
];

const random = (min, max) => min + Math.random() * (max - min);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (from, to, amount) => from + (to - from) * amount;
const smooth = amount => amount * amount * (3 - 2 * amount);

let width, height, stageWidth, shortLandscape;
let effects = [];
let waves = [];
let scheduled = [];
let floating = [];
let heartDots = [];
let scene = 'intro';
let started = performance.now();
let changed = started;
let previous = started;
let ready = false;
let bloomUntil = 0;
let keyboardTransition = false;
let lastTrail = 0;
let lastRising = 0;
let hoverSpark = 0;
let hoveredRose = null;
let targetX = 0, targetY = 0, mouseX = 0, mouseY = 0;
let rosePulses = new Map();

const stars = Array.from({ length: settings.ambientCount }, (_, index) => ({
  x: index < 100 ? random(-.71, .71) : random(-1.4, 1.4),
  y: random(.055, .95), phase: random(0, TAU), speed: random(.45, 1.5),
  light: random(.13, .66), size: random(.47, 1.26), color: index % 4
}));

// Pre-render the glow once so hundreds of Canvas particles can share it.
const makeSprite = (color, isHeart) => {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const draw = sprite.getContext('2d');
  if (isHeart) {
    const shape = new Path2D(heartPath);
    draw.translate(12, 11);
    draw.scale(1.25, 1.25);
    draw.strokeStyle = color;
    draw.fillStyle = color + '36';
    draw.shadowColor = color;
    draw.shadowBlur = 9;
    draw.lineWidth = 1.65;
    draw.fill(shape);
    draw.stroke(shape);
  } else {
    const glow = draw.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, color);
    glow.addColorStop(.17, color + 'bb');
    glow.addColorStop(.4, color + '43');
    glow.addColorStop(1, color + '00');
    draw.fillStyle = glow;
    draw.fillRect(0, 0, 64, 64);
  }
  return sprite;
};

const sparkSprites = colors.map(color => makeSprite(color, false));
const heartSprites = colors.map(color => makeSprite(color, true));

function resize() {
  const bounds = root.getBoundingClientRect();
  width = bounds.width;
  height = bounds.height;
  stageWidth = stage.getBoundingClientRect().width;
  shortLandscape = height <= 500 && width > height;
  const ratio = Math.min(devicePixelRatio || 1, settings.pixelRatioLimit);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}
new ResizeObserver(resize).observe(root);
resize();

function heartPoint(angle) {
  return {
    x: Math.pow(Math.sin(angle), 3),
    y: -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) / 16
  };
}

function heartSize() {
  return Math.min(stageWidth * .29, height * (shortLandscape ? .106 : .132), 122);
}

function drawSprite(sprite, x, y, size, opacity, angle = 0) {
  if (opacity <= 0 || size <= 0 || x < -size || x > width + size || y < -size || y > height + size) return;
  context.globalAlpha = clamp(opacity, 0, 1);
  if (angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.drawImage(sprite, -size / 2, -size / 2, size, size);
    context.restore();
  } else {
    context.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }
}

function drawStars(now, introAge) {
  const time = motion.matches ? 0 : now / 1000;
  const fade = motion.matches ? 1 : clamp(introAge / 1000, 0, 1);
  for (const star of stars) {
    const x = width / 2 + star.x * stageWidth + Math.sin(time * .37 + star.phase) * 6;
    const y = star.y * height + Math.cos(time * .29 + star.phase) * 5;
    const nearRose = hoveredRose && Math.hypot(x - hoveredRose.x, y - hoveredRose.y) < 83;
    const alpha = star.light * fade * (.72 + Math.sin(time * star.speed + star.phase) * .28);
    drawSprite(sparkSprites[star.color], x, y, star.size * (nearRose ? 12 : 7), alpha * (nearRose ? 1.9 : 1));
    if (star.light > .62 && star.color === 0) {
      context.globalAlpha = alpha * .66;
      context.fillStyle = colors[0];
      context.fillRect(x - .65, y - .65, 1.3, 1.3);
    }
  }
}

function makeFloating(position, index) {
  const [x, y, size, rotation] = position;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'float-heart';
  button.tabIndex = -1;
  button.setAttribute('aria-label', 'Pop floating heart');
  button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + heartPath + '"/></svg>';
  button.style.setProperty('--size', size + 'px');
  if (index % 3 === 0) button.style.setProperty('--heart-color', '#cb295a');
  heartLayer.append(button);

  const heart = {
    button, x, y, size, rotation, index, phase: random(0, TAU), speed: random(.65, 1.05),
    born: started + timing.hearts + index * 145, popped: false,
    opacity: index < 6 ? random(.54, .9) : random(.27, .5)
  };
  button.addEventListener('click', () => {
    if (heart.popped) return;
    const point = center(button);
    burst(point.x, point.y, 28, 12);
    heart.popped = true;
    heart.born = performance.now() + random(1200, 2450);
    button.style.visibility = 'hidden';
  });
  return heart;
}

function moveHearts(now) {
  const age = now - changed;
  const swirl = scene === 'question' && age < timing.gather && !motion.matches;
  for (const heart of floating) {
    const born = motion.matches && !heart.popped ? started : heart.born;
    if (now < born) {
      heart.button.style.visibility = 'hidden';
      continue;
    }
    heart.popped = false;
    const drift = motion.matches ? 0 : now * .001 * heart.speed;
    const phase = heart.phase + drift;
    let x = width / 2 + heart.x * stageWidth * (width < 550 ? .77 : 1);
    let y = heart.y * height;
    const rotation = heart.rotation + Math.sin(phase) * (motion.matches ? 0 : 11);
    if (swirl) {
      const life = age / timing.gather;
      const angle = Math.atan2((y - height * .43) * .7, x - width / 2) + TAU * smooth(life);
      const distance = Math.hypot(x - width / 2, (y - height * .43) * .7);
      const orbit = Math.sin(life * Math.PI);
      x = lerp(x, width / 2 + Math.cos(angle) * distance * 1.2, orbit);
      y = lerp(y, height * .43 + Math.sin(angle) * distance * 1.35, orbit);
    }
    const swing = motion.matches ? 0 : 1;
    const margin = Math.max(22, heart.size * .65);
    x = clamp(x + Math.sin(phase) * 7 * swing, margin, width - margin);
    y = clamp(y + Math.cos(phase) * 12 * swing, margin, height - margin);
    const alpha = (motion.matches ? 1 : clamp((now - born) / 1000, 0, 1)) * heart.opacity;
    heart.button.style.visibility = 'visible';
    heart.button.style.opacity = alpha * (.88 + Math.sin(phase * .8) * .12);
    heart.button.tabIndex = alpha > .15 ? 0 : -1;
    heart.button.style.setProperty('--hx', x + 'px');
    heart.button.style.setProperty('--hy', y + 'px');
    heart.button.firstElementChild.style.transform = `rotate(${rotation}deg) scale(${1 + Math.sin(phase) * .08 * swing})`;
  }
}

function center(element) {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function addEffect(x, y, vx, vy, options) {
  const { lifetime, size, heart = false, gravity = .04, color = 1 } = options;
  effects.push({ x, y, vx, vy, lifetime, size, heart, gravity, color, age: 0, angle: random(-.5, .5) });
}

function burst(x, y, count, hearts, power = 1) {
  if (motion.matches) return;
  for (let i = 0; i < count; i++) {
    const angle = random(0, TAU);
    const speed = random(.35, 3.7) * power;
    const heart = i < hearts;
    addEffect(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - .45, {
      lifetime: random(480, 1300), size: heart ? random(12, 29) : random(5, 13),
      heart, gravity: heart ? .014 : .035, color: i % colors.length
    });
  }
}

function drawEffects(elapsed) {
  if (effects.length > settings.maxEffects) effects.splice(0, effects.length - settings.maxEffects);
  const step = elapsed / 16.67;
  let alive = 0;
  for (const effect of effects) {
    effect.age += elapsed;
    if (effect.age >= effect.lifetime) continue;
    effects[alive++] = effect;
    effect.x += effect.vx * step;
    effect.y += effect.vy * step;
    effect.vy += effect.gravity * step;
    effect.vx *= Math.pow(.989, step);
    const life = effect.age / effect.lifetime;
    const fade = Math.min(1, (1 - life) * 2);
    const sprites = effect.heart ? heartSprites : sparkSprites;
    drawSprite(sprites[effect.color], effect.x, effect.y, effect.size * (1 - life * .62),
      fade * .88, effect.heart ? effect.angle + life * .28 : 0);
  }
  effects.length = alive;
}

function createParticleHeart() {
  heartDots = Array.from({ length: settings.heartCount }, (_, index) => {
    const point = heartPoint(index / settings.heartCount * TAU + random(-.015, .015));
    const ring = index % 3 !== 0;
    const fill = ring ? random(.95, 1.035) : Math.sqrt(random(.025, .94));
    return {
      x: point.x * fill, y: point.y * fill, ring,
      fromX: random(-1.9, 1.9), fromY: random(-.71, .80), wave: random(0, TAU),
      phase: random(0, TAU), delay: random(0, .33), size: random(3, 11),
      light: ring ? random(.36, .92) : random(.15, .48), color: index % 4
    };
  });
}

function drawParticleHeart(now) {
  if (scene === 'intro') return;
  const reduce = motion.matches;
  const age = now - changed;
  const gather = scene === 'question' && !reduce ? clamp(age / timing.gather, 0, 1) : 1;
  const seconds = reduce ? 0 : (now - started) / 1000;
  const beat = 1 + Math.pow(Math.max(0, Math.sin(seconds * 2.2)), 6) * .047;
  const radius = heartSize() * beat;
  const cy = height * (shortLandscape ? .405 : .435);
  const cx = width / 2;
  const halo = context.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.65);
  halo.addColorStop(0, '#d3225e30');
  halo.addColorStop(.57, '#9e204924');
  halo.addColorStop(1, '#9e204900');
  context.globalAlpha = gather * (scene === 'ending' ? .76 : 1);
  context.fillStyle = halo;
  context.fillRect(cx - radius * 2, cy - radius * 2, radius * 4, radius * 4);
  for (const dot of heartDots) {
    const progress = smooth(clamp((gather - dot.delay) / (1 - dot.delay), 0, 1));
    const curve = Math.sin(progress * Math.PI) * radius;
    const wander = reduce ? 0 : Math.sin(seconds * 2.1 + dot.phase);
    const x = cx + lerp(dot.fromX * stageWidth * .45, dot.x * radius, progress) + Math.cos(dot.wave) * curve + wander * .95;
    const y = cy + lerp(dot.fromY * height * .65, dot.y * radius, progress) + Math.sin(dot.wave) * curve;
    const light = dot.light * (.83 + wander * .17) * Math.min(1, gather * 3.4) * (scene === 'ending' ? .72 : 1);
    drawSprite(sparkSprites[dot.color], x, y, dot.size, light);
    if (dot.ring && dot.size > 8.5) {
      context.globalAlpha = light * .82;
      context.fillStyle = colors[0];
      context.fillRect(x, y, 1, 1);
    }
  }
}

function fireworks(x, y, radius, now) {
  if (motion.matches) return;
  for (let index = 0; index < 99; index++) {
    const point = heartPoint(index / 99 * TAU);
    const size = radius * random(.87, 1.12) / 40;
    const heart = index % 13 === 0;
    addEffect(x + point.x * 4, y + point.y * 4, point.x * size, point.y * size - .19, {
      lifetime: random(970, 1880), size: heart ? random(14, 25) : random(6, 15),
      heart, gravity: .015, color: index % 4
    });
  }
  waves.push({ x, y, radius, started: now });
}

function drawWaves(now) {
  waves = waves.filter(wave => now - wave.started < 1420);
  for (const wave of waves) {
    const life = (now - wave.started) / 1420;
    const radius = wave.radius * (.19 + (1 - Math.pow(1 - life, 2)) * 1.15);
    context.save();
    context.translate(wave.x, wave.y);
    context.scale(radius / 16, radius / 16);
    context.translate(-16, -15);
    context.globalAlpha = (1 - life) * .72;
    context.strokeStyle = '#ffa1e9';
    context.shadowColor = '#db5eb3';
    context.shadowBlur = 13;
    context.lineWidth = 13 / radius;
    context.stroke(new Path2D(heartPath));
    context.restore();
  }
}

function showIntro() {
  ready = true;
  root.classList.add('ready');
  intro.inert = false;
  roses.forEach(rose => rose.setAttribute('tabindex', '0'));
}

function ask(event) {
  if (scene !== 'intro' || !ready) return;
  keyboardTransition = event.detail === 0;
  const point = center(openHeart);
  burst(point.x, point.y, 57, 18, 1.15);
  scene = 'question';
  changed = performance.now();
  root.dataset.scene = scene;
  intro.inert = true;
  question.hidden = false;
  createParticleHeart();
}

function revealQuestion(age) {
  const revealAge = motion.matches ? Infinity : age - timing.gather + 270;
  if (revealAge < 0) return;
  const leadCount = Math.floor(revealAge / timing.leadLetter) + 1;
  const mainAge = revealAge - copy.lead.length * timing.leadLetter - timing.pause;
  const questionCount = Math.max(0, Math.floor(mainAge / timing.questionLetter) + 1);
  const leadText = copy.lead.slice(0, leadCount);
  const questionText = copy.question.slice(0, questionCount);
  if (lead.textContent !== leadText) lead.textContent = leadText;
  if (title.textContent !== questionText) title.textContent = questionText;
  if (yes.hidden && mainAge >= copy.question.length * timing.questionLetter + timing.answerDelay) {
    yes.hidden = false;
    announcement.textContent = copy.lead + ' ' + copy.question;
    if (keyboardTransition) yes.focus({ preventScroll: true });
  }
}

function celebrate() {
  if (scene !== 'question' || yes.hidden) return;
  const now = performance.now();
  const point = center(yes);
  burst(point.x, point.y, 68, 24, 1.2);
  scene = 'ending';
  changed = now;
  root.dataset.scene = scene;
  question.hidden = true;
  ending.hidden = false;
  announcement.textContent = copy.ending;
  root.classList.add('bloom');
  bloomUntil = now + 1600;

  const spread = Math.min(width * .41, Math.max(245, stageWidth * .69));
  const size = Math.min(stageWidth * .20, 105);
  scheduled = [
    [0, -.64, .36, .93], [160, .67, .32, 1], [390, 0, .47, 1.35],
    [580, -.78, .60, .74], [760, .82, .59, .89],
    [1130, -.36, .22, .67], [1320, .45, .21, .70],
    [1840, -.57, .47, .80], [2130, .53, .41, .75]
  ].map(([delay, x, y, scale]) => ({
    at: now + delay, x: width / 2 + x * spread, y: height * y, size: size * scale
  }));
}

function risingHeart(now) {
  if (motion.matches || scene !== 'ending' || now - changed < 180 || now - lastRising < 165) return;
  lastRising = now;
  const finale = now - changed < 3600;
  const count = finale ? 4 : 1;
  for (let index = 0; index < count; index++) {
    addEffect(width / 2 + random(-.64, .64) * stageWidth, height + 8, random(-.46, .46), random(-2.15, -1.15), {
      lifetime: random(1600, 4900), size: random(12, 25), heart: true, gravity: 0, color: index % 4
    });
  }
}

function replay() {
  const now = performance.now();
  started = changed = previous = now;
  ready = false;
  scene = 'intro';
  effects = [];
  waves = [];
  scheduled = [];
  heartDots = [];
  rosePulses.clear();
  hoveredRose = null;
  targetX = targetY = mouseX = mouseY = 0;
  lastTrail = lastRising = hoverSpark = bloomUntil = 0;
  keyboardTransition = false;
  root.classList.remove('ready', 'bloom');
  root.classList.add('resetting');
  root.dataset.scene = scene;
  intro.inert = true;
  question.hidden = ending.hidden = yes.hidden = true;
  lead.textContent = title.textContent = announcement.textContent = '';
  roses.forEach(rose => {
    rose.classList.remove('active', 'pulse');
    rose.setAttribute('tabindex', '-1');
  });
  heartLayer.replaceChildren();
  floating = heartPositions.map(makeFloating);
  parallax.style.setProperty('--mx', '0px');
  parallax.style.setProperty('--my', '0px');
  context.clearRect(0, 0, width, height);
  void root.offsetWidth;
  root.classList.remove('resetting');
  if (motion.matches) showIntro();
}

function interactRose(rose) {
  if (!ready) return;
  const point = center(rose);
  burst(point.x, point.y, 43, 15);
  rose.classList.add('pulse');
  rosePulses.set(rose, performance.now() + 240);
}

for (const rose of roses) {
  rose.addEventListener('pointerenter', () => {
    if (!ready) return;
    rose.classList.add('active');
    hoveredRose = { element: rose, ...center(rose) };
  });
  rose.addEventListener('pointerleave', () => {
    rose.classList.remove('active');
    if (hoveredRose?.element === rose) hoveredRose = null;
  });
  rose.addEventListener('click', () => interactRose(rose));
  rose.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
      event.preventDefault();
      interactRose(rose);
    }
  });
}

root.addEventListener('pointermove', event => {
  if (motion.matches) return;
  targetX = (event.clientX / width - .5) * 15;
  targetY = (event.clientY / height - .5) * 11;
  const now = performance.now();
  if (now - lastTrail < 52) return;
  lastTrail = now;
  addEffect(event.clientX, event.clientY, random(-.18, .18), random(-.53, -.25), {
    lifetime: random(430, 680), size: random(12, 21), heart: true, gravity: 0, color: 1
  });
}, { passive: true });
root.addEventListener('pointerleave', () => { targetX = targetY = 0; });
root.addEventListener('pointerup', event => {
  if (event.pointerType === 'mouse') return;
  targetX = targetY = 0;
  if (ready && !event.target.closest('button, .rose')) burst(event.clientX, event.clientY, 8, 4, .34);
}, { passive: true });

function toggleRecording() {
  const active = root.classList.toggle('recording');
  record.setAttribute('aria-pressed', active);
  restore.hidden = !active;
  if (!active && document.activeElement === restore) record.focus({ preventScroll: true });
}

const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
async function toggleFullscreen() {
  const active = fullscreenElement();
  const action = active
    ? document.exitFullscreen || document.webkitExitFullscreen
    : root.requestFullscreen || root.webkitRequestFullscreen;
  if (!action) {
    announcement.textContent = 'Fullscreen is unavailable in this browser.';
    return;
  }
  try {
    await action.call(active ? document : root);
  } catch {
    announcement.textContent = 'Fullscreen is unavailable in this window.';
  }
}
function syncFullscreen() {
  const active = Boolean(fullscreenElement());
  fullscreen.setAttribute('aria-pressed', active);
  fullscreen.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Fullscreen');
  fullscreen.title = active ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
}
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenchange', syncFullscreen);

document.querySelector('#replay').addEventListener('click', replay);
fullscreen.addEventListener('click', toggleFullscreen);
record.addEventListener('click', toggleRecording);
restore.addEventListener('click', toggleRecording);
openHeart.addEventListener('click', ask);
yes.addEventListener('click', celebrate);
yes.addEventListener('pointerenter', event => {
  if (event.pointerType === 'touch') return;
  const point = center(yes);
  burst(point.x, point.y, 15, 7, .44);
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'r') replay();
  if (key === 'h') toggleRecording();
  if (key === 'f') toggleFullscreen();
});
motion.addEventListener('change', () => {
  if (!motion.matches) return;
  effects = [];
  waves = [];
  scheduled = [];
  targetX = targetY = 0;
  if (scene === 'intro' && !ready) showIntro();
});

function frame(now) {
  const elapsed = clamp(now - previous, 0, 34);
  previous = now;
  const introAge = now - started;
  if (!ready && introAge >= timing.ready) showIntro();
  if (scene === 'question' && yes.hidden) revealQuestion(now - changed);
  if (bloomUntil && now > bloomUntil) {
    root.classList.remove('bloom');
    bloomUntil = 0;
  }
  for (const [rose, until] of rosePulses) {
    if (now >= until) {
      rose.classList.remove('pulse');
      rosePulses.delete(rose);
    }
  }

  if (!motion.matches && hoveredRose && now - hoverSpark > 120) {
    const point = center(hoveredRose.element);
    hoveredRose = { element: hoveredRose.element, ...point };
    hoverSpark = now;
    addEffect(point.x + random(-36, 36), point.y + random(-27, 27), random(-.15, .15), -.25,
      { lifetime: 690, size: random(5, 10), gravity: 0, color: 0 });
  }

  const follow = 1 - Math.pow(.91, elapsed / 16.67);
  mouseX = lerp(mouseX, targetX, follow);
  mouseY = lerp(mouseY, targetY, follow);
  parallax.style.setProperty('--mx', mouseX.toFixed(2) + 'px');
  parallax.style.setProperty('--my', mouseY.toFixed(2) + 'px');
  moveHearts(now);

  context.clearRect(0, 0, width, height);
  context.globalCompositeOperation = 'lighter';
  drawStars(now, introAge);
  drawParticleHeart(now);
  while (scheduled.length && scheduled[0].at <= now) {
    const firework = scheduled.shift();
    fireworks(firework.x, firework.y, firework.size, now);
  }
  risingHeart(now);
  drawEffects(elapsed);
  drawWaves(now);
  context.globalAlpha = 1;
  requestAnimationFrame(frame);
}

replay();
requestAnimationFrame(frame);
