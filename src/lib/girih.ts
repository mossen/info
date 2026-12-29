/**
 * Girih geometry. Pure maths, no DOM, so the browser canvases and the
 * build-time SVG posters draw exactly the same pattern.
 *
 * Two tiles are used, both with sides of length 1: a decagon ('d') and a
 * bowtie ('b'). One rule makes any two neighbours join: every line crosses the
 * edge of its tile at the midpoint, at an angle both tiles agree on.
 */
export type Point = readonly [number, number];
export type Kind = 'd' | 'b';
export interface Edge { m: Point; t: Point; n: Point }
export interface Shape { V: readonly Point[]; E: readonly Edge[] }
export interface Placed { k: Kind; i: number; j: number; x: number; y: number; r: number }
export interface HeroTile extends Placed { /** 2 is laid, 1 is only drawn on the wall */ st: 1 | 2; dist: number }
export interface Palette { base: string; star: string; star2: string; core: string; bow: string; strap: string; grout: string }

export const RAD = Math.PI / 180;
/** Apothem of the decagon, and its circumradius (the golden ratio). */
export const APOTHEM = 1.5388418;
export const RADIUS = 1.618034;
const S5 = Math.sin(72 * RAD);
const Q = 0.190983;

export const LAPIS = '#122a63', TURQ = '#35c2b8', WHITE = '#ffffff', SAFFRON = '#f4b62b', GLAZE = '#dff3f0';
export const NAB_GROUND = '#a9dcd7';

/** Line widths, as a fraction of the tile side. */
export const GROUT_W = 0.03, STRAP_W = 0.085, PLAN_W = 0.028;
/** The two shapes inside each star are the star again: turned and scaled. */
export const STAR2_TURN = 18, STAR2_SCALE = 0.6, CORE_SCALE = 0.3;

export const unit = (deg: number): Point => [Math.cos(deg * RAD), Math.sin(deg * RAD)];
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const hash = (i: number, j: number) => {
  const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const edges = (V: readonly Point[]): Edge[] => V.map((p, i) => {
  const q = V[(i + 1) % V.length]!;
  const t: Point = [q[0] - p[0], q[1] - p[1]];
  return { m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], t, n: [-t[1], t[0]] };
});
const DV = Array.from({ length: 10 }, (_, k): Point => {
  const [x, y] = unit(36 * k - 18);
  return [x * RADIUS, y * RADIUS];
});
const BV: Point[] = [[S5, -0.5], [S5, 0.5], [0, Q], [-S5, 0.5], [-S5, -0.5], [0, -Q]];
export const SHAPES: Record<Kind, Shape> = { d: { V: DV, E: edges(DV) }, b: { V: BV, E: edges(BV) } };

/** Which edges the lines run between: one ring in the decagon, one loop in each half of the bowtie. */
const RINGS: Record<Kind, ReadonlyArray<ReadonlyArray<readonly [number, number]>>> = {
  d: [DV.map((_, i) => [i, (i + 1) % 10] as const)],
  b: [[[0, 1], [1, 5], [5, 0]], [[3, 4], [4, 2], [2, 3]]],
};

/** Where the line entering edge e at angle a meets the line entering edge f at angle b. */
export function meet(e: Edge, a: number, f: Edge, b: number): Point {
  const ca = Math.cos(a * RAD), sa = Math.sin(a * RAD), cb = Math.cos(b * RAD), sb = Math.sin(b * RAD);
  const dx = e.t[0] * ca + e.n[0] * sa, dy = e.t[1] * ca + e.n[1] * sa;
  const gx = -f.t[0] * cb + f.n[0] * sb, gy = -f.t[1] * cb + f.n[1] * sb;
  const den = dx * gy - dy * gx;
  if (Math.abs(den) < 1e-4) return [(e.m[0] + f.m[0]) / 2, (e.m[1] + f.m[1]) / 2];
  const k = ((f.m[0] - e.m[0]) * gy - (f.m[1] - e.m[1]) * gx) / den;
  return [e.m[0] + dx * k, e.m[1] + dy * k];
}

/** The line polygons of a tile, in tile units. Pass one angle, or one per edge. */
export function tilePolygons(k: Kind, angle: number | ArrayLike<number>): Point[][] {
  const E = SHAPES[k].E;
  const at = (i: number) => (typeof angle === 'number' ? angle : angle[i]!);
  return RINGS[k].map((ring) => {
    const g: Point[] = [];
    for (const [i, j] of ring) {
      let a = at(i), b = at(j);
      // Two of a bowtie's lines are almost parallel near 54 degrees. The slightest difference
      // between their angles would send the point where they meet far off the tile.
      if (k === 'b') a = b = (a + b) / 2;
      g.push(E[i]!.m, meet(E[i]!, a, E[j]!, b));
    }
    return g;
  });
}

/** Every tile that touches a w by h area, on a lattice through (ox, oy). s is the tile side. */
export function lattice(w: number, h: number, s: number, ox: number, oy: number, rot: number): Placed[] {
  const out: Placed[] = [];
  const d = 2 * APOTHEM * s, a = unit(rot), b = unit(rot + 72), pad = 2 * s, n = Math.ceil((w + h) / d) + 2;
  const put = (k: Kind, i: number, j: number, x: number, y: number, r: number) => {
    if (x > -pad && y > -pad && x < w + pad && y < h + pad) out.push({ k, i, j, x, y, r });
  };
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = ox + d * (i * a[0] + j * b[0]), y = oy + d * (i * a[1] + j * b[1]);
    put('d', i, j, x, y, rot);
    put('b', i, j, x + (d * (a[0] + b[0])) / 2, y + (d * (a[1] + b[1])) / 2, rot + 36);
  }
  return out;
}

/** The hero wall: laid on the right (on top on phones), then outlines, then bare. */
export function heroWall(w: number, h: number, over = 0): { s: number; cx: number; cy: number; tiles: HeroTile[] } {
  const wide = w > 800, s = wide ? clamp(w / 27, 36, 62) : 34;
  const cx = wide ? w * 0.8 : w * 0.5, cy = wide ? h * 0.5 : 210;
  const tiles: HeroTile[] = [];
  for (const q of lattice(w + over, h, s, cx, cy, 18)) {
    const g = (hash(q.i, q.j + (q.k === 'b' ? 50 : 0)) - 0.5) * 3.4 * s;
    const e = wide ? q.x - w * 0.61 + g : 330 - q.y + g * 0.5;
    const lim = wide ? q.x - RADIUS * s > w * 0.51 : q.y + RADIUS * s < 440;
    if (!lim || e <= -3.4 * s) continue;
    tiles.push({ ...q, st: e > 0 ? 2 : 1, dist: Math.hypot(q.x - cx, q.y - cy) });
  }
  return { s, cx, cy, tiles };
}

const L = LAPIS, T = TURQ, W = WHITE, Y = SAFFRON, P = GLAZE;
const pal = (base: string, star: string, star2: string, core: string, bow: string, strap: string): Palette =>
  ({ base, star, star2, core, bow, strap, grout: base });
export const PAL = {
  hero: pal(L, T, W, Y, Y, W),
  demo: pal(T, L, W, Y, W, L),
  bad: pal(Y, W, Y, L, W, L),
  wall: pal(T, W, L, Y, Y, L),
  sq: [pal(T, W, T, L, W, L), pal(Y, W, Y, L, W, L), pal(W, T, W, L, W, L)] as const,
  joint: pal(P, W, W, W, L, L),
  hypa: pal(L, W, Y, L, T, W),
  hypaC: pal(W, L, T, W, L, L),
  nab: pal(L, W, T, Y, Y, W),
};
