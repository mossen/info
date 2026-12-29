import { scenes, state, type Name, type Scene } from './scenes';

interface View {
  name: Name;
  el: HTMLCanvasElement;
  scene: Scene;
  /** Size the page gave the canvas, in CSS pixels. */
  w: number;
  h: number;
  near: boolean;
  on: boolean;
  dirty: boolean;
  t0: number | null;
}

/** A beat of bare wall before the first tile is laid. */
const HERO_WAIT = 150;
/** Long enough ago that every opening has finished. */
const LONG_AGO = 60_000;

const views: View[] = [];
let motion: MediaQueryList | undefined;
let raf = 0, last = 0, drew = 0;
/** Running averages, in ms: script time per drawn frame, and time between frames. */
let cost = 0, gap = 16, steady = 0;
let maxRatio = 2, every = 1, count = 0;
/** Set once a lower resolution was not enough; stays on, so the pace doesn't flip back and forth. */
let slow = false;

let paused = false;
const still = () => paused || (motion?.matches ?? false);
const demoBusy = () => state.demoTh !== state.angle || state.rogueK !== +state.rogue;
const moving = (v: View) => v.on && (v.name === 'demo' ? demoBusy() : !still());
const wanted = (v: View) => v.w > 0 && ((v.dirty && v.near) || moving(v));

export function kick() {
  if (!raf && !document.hidden && views.some(wanted)) raf = requestAnimationFrame(frame);
}

/** Ask for one redraw of a canvas even when nothing is moving. */
export function refresh(name: Name) {
  for (const v of views) if (v.name === name) v.dirty = true;
  kick();
}

/** Move a towards b by share k per 60 Hz frame, whatever the real frame rate is. */
const toward = (a: number, b: number, k: number, dt: number, snap: number) => {
  const next = still() ? b : a + (b - a) * (1 - Math.pow(1 - k, dt * 0.06));
  return Math.abs(b - next) < snap ? b : next;
};

function pace(now: number) {
  const dt = now - last;
  last = now;
  // A long gap means the loop was asleep, not slow.
  if (dt > 250) { steady = 0; return; }
  gap += (dt - gap) * 0.1;
  if (++steady < 40) return;
  if (gap > 26) {
    if (maxRatio > 1.25 && devicePixelRatio > 1.25) { maxRatio = 1.25; steady = 0; gap = 16; }
    else slow = true;
  }
  every = slow || cost > 9 ? 2 : cost < 5 ? 1 : every;
}

function frame(now: number) {
  raf = 0;
  if (document.hidden) return;
  pace(now);
  // Slow devices draw every second frame; 120 Hz screens are held to about 60.
  const urgent = views.some((v) => v.dirty && v.near);
  if (!urgent && (++count % every || now - drew < 10)) return kick();
  const dt = Math.min(100, now - drew), begin = performance.now();
  drew = now;

  // Decided first: the demo still needs drawing in the frame that reaches its target.
  // A first draw also lays out the tiles, so only one canvas gets its first draw per frame.
  const fresh = views.find((v) => wanted(v) && !v.scene.w);
  const due = views.filter((v) => wanted(v) && (v.scene.w || v === fresh));
  const { ptr } = state;
  state.demoTh = toward(state.demoTh, state.angle, 0.12, dt, 0.02);
  state.rogueK = toward(state.rogueK, +state.rogue, 0.09, dt, 0.002);
  ptr.k = still() ? 0 : toward(ptr.k, +ptr.on, 0.06, dt, 0.001);

  for (const v of due) draw(v, now);
  cost += (performance.now() - begin - cost) * 0.1;
  kick();
}

function draw(v: View, now: number) {
  const { el, scene } = v, r = Math.min(maxRatio, devicePixelRatio || 1);
  const bw = Math.round(v.w * r), bh = Math.round(v.h * r);
  if (el.width !== bw || el.height !== bh) { el.width = bw; el.height = bh; }
  if (scene.w !== v.w || scene.h !== v.h) { scene.w = v.w; scene.h = v.h; scene.memo = undefined; }
  if (v.name === 'hero' && state.ptr.on) aim(el);
  scene.still = still();
  scene.age = scene.still ? Infinity : v.t0 === null ? 0 : (now - v.t0) / 1000;
  scene.t = now / 1000;
  scene.c.setTransform(bw / v.w, 0, 0, bh / v.h, 0, 0);
  scene.c.clearRect(0, 0, v.w, v.h);
  scenes[v.name](scene);
  if (!el.parentElement!.hasAttribute('data-live')) el.parentElement!.setAttribute('data-live', '');
  v.dirty = false;
}

const mouse = { x: 0, y: 0 };
function aim(el: HTMLCanvasElement) {
  const r = el.getBoundingClientRect();
  state.ptr.x = mouse.x - r.left;
  state.ptr.y = mouse.y - r.top;
}

function followPointer(hero: HTMLCanvasElement) {
  const area = hero.parentElement!;
  const leave = () => { state.ptr.on = false; };
  // Only listens, never captures or cancels, so touch scrolling is left alone.
  area.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    state.ptr.on = true;
  }, { passive: true });
  area.addEventListener('pointerleave', leave);
  area.addEventListener('pointercancel', leave);
}

/** Redraw everything after motion is switched off or on. */
function settle() {
  for (const v of views) {
    // Openings that were already shown finished are not played back.
    if (!still() && v.el.parentElement!.hasAttribute('data-live')) v.t0 = performance.now() - LONG_AGO;
    v.dirty = true;
  }
  kick();
}

export function setPaused(on: boolean) {
  paused = on;
  settle();
}

export function start() {
  const byEl = new Map<Element, View>();
  for (const el of document.querySelectorAll<HTMLCanvasElement>('canvas[data-pattern]')) {
    const name = el.dataset.pattern as Name;
    const c = name in scenes ? el.getContext('2d') : null;
    if (!c) continue; // the poster stays
    const v: View = {
      name, el, w: 0, h: 0, near: false, on: false, dirty: true,
      t0: name === 'hero' ? performance.now() + HERO_WAIT : null,
      scene: { c, w: 0, h: 0, age: 0, t: 0, still: false },
    };
    views.push(v);
    byEl.set(el, v);
    if (name === 'hero') followPointer(el);
  }
  if (!views.length) return;

  motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', settle);

  const size = new ResizeObserver((entries) => {
    for (const { target, contentRect: { width, height } } of entries) {
      const v = byEl.get(target)!;
      if (v.w === width && v.h === height) continue;
      v.w = width;
      v.h = height;
      v.dirty = true;
    }
    kick();
  });
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) byEl.get(e.target)!.near = e.isIntersecting;
    kick();
  }, { rootMargin: '400px 0px' });
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = byEl.get(e.target)!;
      v.on = e.isIntersecting;
      if (e.intersectionRatio >= 0.295) v.t0 ??= performance.now();
    }
    kick();
  }, { threshold: [0, 0.3] });
  for (const { el } of views) { size.observe(el); near.observe(el); seen.observe(el); }
  document.addEventListener('visibilitychange', kick);
}
