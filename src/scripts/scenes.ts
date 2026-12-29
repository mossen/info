import {
  APOTHEM, LAPIS, NAB_GROUND, PAL, RAD, clamp, hash, heroWall, lattice, unit,
  type HeroTile, type Placed,
} from '../lib/girih';
import { outline, tile, type Angle } from './tile';

export type Name = 'hero' | 'demo' | 'coates' | 'hypa' | 'nab' | 'wall' | 'agents';

/** What the drawings read. Controls and the pointer write to it. */
export const state = {
  angle: 54, rogue: false,
  demoTh: 54, rogueK: 0,
  ptr: { x: 0, y: 0, k: 0, on: false },
};

export interface Scene {
  c: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** Seconds since the opening began. Infinity shows the finished wall. */
  age: number;
  /** Clock for the slow breathing, in seconds. */
  t: number;
  /** Reduced motion: draw the finished state and nothing that moves. */
  still: boolean;
  /** Layout kept between frames; cleared when the size changes. */
  memo?: { s: number; tiles: Placed[] } | undefined;
}

const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 4);
const inout = (v: number) => {
  v = clamp(v);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
};

function hero(v: Scene) {
  const { c, w, h, age, t, still } = v, { ptr } = state;
  const { s, tiles } = (v.memo ??= heroWall(w, h));
  const open = 28 + 26 * inout((age - 0.5) / 2.6), r2 = (5.2 * s) ** 2;
  const sway = still ? 0 : 7 * clamp(age - 3);
  const th: Angle = still ? 54 : (x, y) => {
    const b = open + (sway && sway * Math.sin(t * 0.7 - Math.hypot(x - w * 0.8, y - h * 0.5) / 150));
    return ptr.k < 0.002 ? b : b + (32 - b) * ptr.k * Math.exp(-((x - ptr.x) ** 2 + (y - ptr.y) ** 2) / r2);
  };
  for (const q of tiles as HeroTile[]) {
    const e = ease((age - q.dist / 620) / 1.1);
    if (e > 0) tile(c, q.k, q.x, q.y, s, q.r, th, PAL.hero, q.st === 1 ? { plan: LAPIS } : { z: e, spin: (1 - e) * 72 });
  }
}

function demo(v: Scene) {
  const { c, w, h } = v, { demoTh: th, rogueK: k } = state, s = w / 11;
  v.memo ??= { s, tiles: lattice(w, h, s, w / 2, h / 2, 0) };
  for (const q of v.memo.tiles) tile(c, q.k, q.x, q.y, s, q.r, th, PAL.demo);
  if (k > 0.02) {
    c.globalAlpha = k;
    tile(c, 'd', w / 2, h / 2, s, 0, Math.max(20, th - 24 * k), PAL.bad, { spin: 9 * k });
    c.globalAlpha = 1;
  }
}

function coates({ c, w, h, age, t, still }: Scene) {
  const s = Math.min(w / 13.6, h / 10.6), d = 2 * APOTHEM * s, a = unit(0), b = unit(72), k = inout((age - 0.5) / 2.2), g = 1 - k;
  const th: Angle = still ? 54 : (x, y) => 34 + 20 * k + 4 * k * Math.sin(t * 0.8 - (x + y) / 130);
  const at = (i: number, j: number) => [w / 2 + d * (i * a[0] + j * b[0]), h / 2 + d * (i * a[1] + j * b[1])] as const;
  for (let j = -1; j < 1; j++) for (let i = -1; i < 1; i++) {
    const [x, y] = at(i + 0.5, j + 0.5), z = ease((age - 2.3 - (i + j + 2) * 0.18) / 0.8);
    if (z > 0) tile(c, 'b', x, y, s, 36, th, PAL.joint, { z, spin: (1 - z) * 90 });
  }
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const [x, y] = at(i, j);
    tile(c, 'd', x, y, s, 0, th, PAL.sq[j + 1]!, {
      dx: (j ? 0.8 * j + i * 0.12 : 1.4) * s * g,
      dy: j * 1.1 * s * g * 0.75,
      spin: g * 36 * (j || 1),
      z: 0.82 + 0.18 * k,
    });
  }
}

function hypa({ c, w, h, age, t, still }: Scene) {
  const s = Math.min(w / 10.6, h / 9.4), d = 2 * APOTHEM * s, cx = w / 2, cy = h / 2 + 0.3 * s;
  const th: Angle = still ? 54 : (x, y) => 54 + 7 * Math.sin(t * 0.9 - Math.hypot(x - cx, y - cy) / 90);
  const grown = (from: number) => ease(age - from);
  const petal = (i: number, k?: number) => {
    const p = unit(72 * i - 90);
    tile(c, 'd', cx + d * p[0], cy + d * p[1], s, -90, th, PAL.hypa, k ? { z: k, spin: (1 - k) * 108 } : { plan: LAPIS });
  };
  for (let i = 0; i < 5; i++) petal(i);
  tile(c, 'd', cx, cy, s, -90, th, PAL.hypaC, { plan: LAPIS });
  for (let i = 0; i < 5; i++) {
    const p = unit(72 * i - 54), k = grown(3 + i * 0.16), l = d * Math.cos(36 * RAD);
    if (k > 0) tile(c, 'b', cx + l * p[0], cy + l * p[1], s, 72 * i - 54, th, PAL.hypa, { z: k, spin: (1 - k) * 90 });
  }
  for (let i = 0; i < 5; i++) {
    const k = grown(1.1 + i * 0.36);
    if (k > 0) petal(i, k);
  }
  const k = grown(0.2);
  if (k > 0) tile(c, 'd', cx, cy, s, -90, th, PAL.hypaC, { z: k, spin: (1 - k) * 108 });
}

function nab(v: Scene) {
  const { c, w, h, age, t, still } = v, s = w / 13;
  v.memo ??= { s, tiles: lattice(w, h, s, w / 2, h / 2, 18) };
  const th: Angle = still ? 54 : (x, y) => 54 + 5 * Math.sin(t * 0.8 - (x - y) / 120);
  c.fillStyle = NAB_GROUND;
  c.fillRect(0, 0, w, h);
  for (const q of v.memo.tiles) {
    // Each tile turns over once: the plain side narrows to nothing, then the patterned side opens.
    const e = inout((age - 0.5 - (q.x / w) * 2.8 - hash(q.i, q.j) * 0.7) / 0.7);
    if (e === 1) { tile(c, q.k, q.x, q.y, s, q.r, th, PAL.nab); continue; }
    c.save();
    c.translate(q.x, q.y);
    c.rotate(q.r * RAD);
    if (e < 0.5) {
      c.scale(s * (1 - 2 * e), s);
      c.fillStyle = q.k === 'd' ? '#c9ebe8' : '#8fcfc9';
      c.fill(outline(q.k));
      c.strokeStyle = '#6fb8b1';
      c.lineWidth = 0.05;
      c.stroke(outline(q.k));
    } else {
      c.scale(2 * e - 1, 1);
      c.rotate(-q.r * RAD);
      c.translate(-q.x, -q.y);
      tile(c, q.k, q.x, q.y, s, q.r, th, PAL.nab);
    }
    c.restore();
  }
}

function wall(v: Scene) {
  const { c, w, h, t, still } = v, s = clamp(w / 26, 30, 60);
  v.memo ??= { s, tiles: lattice(w, h, s, w / 2, h / 2, 0) };
  const th: Angle = still ? 54 : (x) => 54 + 13 * Math.sin(t * 0.6 - x / 230);
  for (const q of v.memo.tiles) tile(c, q.k, q.x, q.y, s, q.r, th, PAL.wall);
}

/** Work handed from tile to tile: the wall is laid from left to right, then cleared for the next job. */
function agents(v: Scene) {
  const { c, w, h, age, still } = v, s = clamp(w / 26, 30, 60);
  v.memo ??= { s, tiles: lattice(w, h, s, w / 2, h / 2, 0) };
  // Starts on the finished wall, which is what the poster shows.
  const cycle = 2 * w + 16 * s, front = still ? w + 6 * s : (w + 6 * s + (age * cycle) / 15) % cycle;
  for (const q of v.memo.tiles) {
    const k = ease((front - q.x) / (4 * s)) * (1 - inout((front - w - 8 * s - q.x) / (4 * s)));
    if (k < 1) tile(c, q.k, q.x, q.y, s, q.r, 54, PAL.hero, { plan: LAPIS });
    if (k > 0.01) tile(c, q.k, q.x, q.y, s, q.r, 54, PAL.hero, { z: k, spin: (1 - k) * 72 });
  }
}

export const scenes: Record<Name, (v: Scene) => void> = { hero, demo, coates, hypa, nab, wall, agents };
