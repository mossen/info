/**
 * Build-time pictures of the finished patterns, as small inline SVGs.
 * They sit under the canvases so nothing is blank before, or without, JavaScript.
 * Sizes and positions follow the same rules as src/scripts/scenes.ts.
 */
import {
  APOTHEM, CORE_SCALE, GROUT_W, LAPIS, PAL, PLAN_W, RAD, SHAPES, STAR2_SCALE, STAR2_TURN, STRAP_W,
  heroWall, lattice, tilePolygons, unit, type Kind, type Palette, type Placed, type Point,
} from './girih';

export type PosterKind = 'hero' | 'demo' | 'coates' | 'hypa' | 'nab' | 'wall' | 'agents';

/** SVG units per tile side: whole numbers are then finer than a fifth of a pixel. */
const U = 200;
const n = (v: number) => String(Math.round(v) || 0);
const u = (v: number) => n(v * U);

const pathData = (points: readonly Point[], rot: number) => {
  const [c, s] = unit(rot);
  let px = 0, py = 0;
  const steps = points.map(([x, y]) => {
    const ax = Math.round((x * c - y * s) * U), ay = Math.round((x * s + y * c) * U);
    const step = `${ax - px || 0} ${ay - py || 0}`;
    px = ax;
    py = ay;
    return step;
  });
  // Absolute start, so several shapes can share one path; the rest is relative.
  return `M${steps[0]}l${steps.slice(1).join(' ')}z`.replace(/ -/g, '-');
};

/** One tile as a reusable symbol, already turned to the angle of its lattice. */
function define(id: string, k: Kind, rot: number, p: Palette | null) {
  const body = pathData(SHAPES[k].V, rot), polys = tilePolygons(k, 54).map((g) => pathData(g, rot));
  if (!p) return `<path id="${id}" d="${body}${polys.join('')}" fill="none" stroke="${LAPIS}" stroke-width="${u(PLAN_W)}"/>`;
  const lines = `stroke="${p.strap}" stroke-width="${u(STRAP_W)}"`;
  const base = `<path d="${body}" fill="${p.base}" stroke="${p.grout}" stroke-width="${u(GROUT_W)}"/>`;
  if (k === 'b') return `<g id="${id}">${base}<path d="${polys.join('')}" fill="${p.bow}" ${lines}/></g>`;
  const [star] = polys as [string];
  const inner = tilePolygons('d', 54)[0]!;
  const scaled = (f: number) => inner.map(([x, y]): Point => [x * f, y * f]);
  return `<g id="${id}">${base}<path d="${star}" fill="${p.star}" ${lines}/>`
    + `<path d="${pathData(scaled(STAR2_SCALE), rot + STAR2_TURN)}" fill="${p.star2}"/>`
    + `<path d="${pathData(scaled(CORE_SCALE), rot)}" fill="${p.core}"/></g>`;
}
const use = (id: string, x: number, y: number) => `<use href="#${id}" x="${u(x)}" y="${u(y)}"/>`;
const svg = (cls: string, box: string, defs: string, body: string) =>
  `<svg class="${cls}" viewBox="${box}" stroke-linejoin="round" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;

/** Tiles that fill a box of w by h tile sides, centred on the origin. */
function full(cls: string, w: number, h: number, rot: number, p: Palette) {
  const reach = { d: 1.7, b: 1.1 };
  const tiles = lattice(w, h, 1, w / 2, h / 2, rot)
    .filter((q) => q.x > -reach[q.k] && q.x < w + reach[q.k] && q.y > -reach[q.k] && q.y < h + reach[q.k]);
  return svg(cls, `${u(-w / 2)} ${u(-h / 2)} ${u(w)} ${u(h)}`,
    define(`${cls}d`, 'd', rot, p) + define(`${cls}b`, 'b', rot + 36, p),
    tiles.map((q: Placed) => use(cls + q.k, q.x - w / 2, q.y - h / 2)).join(''));
}

/** Drawn around the centre of the pattern; Poster.astro places that point and sets the scale. */
function heroPart(cls: string, w: number, h: number, over: number, box: number) {
  const { s, cx, cy, tiles } = heroWall(w, h, over);
  const half = u(box / 2), ids = { 2: '', 1: 'o' } as const;
  return svg(cls, `-${half} -${half} ${u(box)} ${u(box)}`,
    define(`${cls}d`, 'd', 18, PAL.hero) + define(`${cls}b`, 'b', 54, PAL.hero)
    + define(`${cls}do`, 'd', 18, null) + define(`${cls}bo`, 'b', 54, null),
    tiles.map((q) => use(cls + q.k + ids[q.st], (q.x - cx) / s, (q.y - cy) / s)).join(''));
}

/** Side, in tile sides, of the square viewBox of posters that keep the canvas's own tile size. */
const FREE_BOX = 10;

const cluster = (cls: string, w: number, defs: string, body: string, dy = 0) => {
  const h = w / 1.12;
  return svg(cls, `${u(-w / 2)} ${u(-h / 2 - dy)} ${u(w)} ${u(h)}`, defs, body);
};

function coates() {
  const d = 2 * APOTHEM, b = unit(72);
  let defs = define('cob', 'b', 36, PAL.joint), body = '';
  for (let j = -1; j < 1; j++) for (let i = -1; i < 1; i++) body += use('cob', d * (i + 0.5 + (j + 0.5) * b[0]), d * (j + 0.5) * b[1]);
  PAL.sq.forEach((p, row) => {
    defs += define(`co${row}`, 'd', 0, p);
    for (let i = -1; i <= 1; i++) body += use(`co${row}`, d * (i + (row - 1) * b[0]), d * (row - 1) * b[1]);
  });
  return cluster('co', 13.6, defs, body);
}

function hypa() {
  const d = 2 * APOTHEM, l = d * Math.cos(36 * RAD);
  let bows = '', petals = '';
  for (let i = 0; i < 5; i++) {
    const p = unit(72 * i - 54), q = unit(72 * i - 90);
    bows += `<use href="#hyb" transform="translate(${u(l * p[0])} ${u(l * p[1])})rotate(${72 * i - 54})"/>`;
    petals += use('hyd', d * q[0], d * q[1]);
  }
  return cluster('hy', 10.6, define('hyb', 'b', 0, PAL.hypa) + define('hyd', 'd', -90, PAL.hypa) + define('hyc', 'd', -90, PAL.hypaC),
    bows + petals + use('hyc', 0, 0), 0.3);
}

export function poster(kind: PosterKind): string {
  switch (kind) {
    // Desktop is laid out at 1440 wide; tall and wide enough for other windows. Phones have a fixed tile size.
    case 'hero': return heroPart('hw', 1440, 1200, 160, FREE_BOX) + heroPart('hp', 800, 700, 0, FREE_BOX);
    case 'demo': return full('de', 11, 11.55, 0, PAL.demo);
    case 'nab': return full('na', 13, 13 / 1.12, 18, PAL.nab);
    case 'wall': return full('wa', 44, 9, 0, PAL.wall);
    case 'agents': return full('ag', 44, 9, 0, PAL.hero);
    case 'coates': return coates();
    case 'hypa': return hypa();
  }
}
