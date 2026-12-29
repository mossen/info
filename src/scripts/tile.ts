import {
  CORE_SCALE, GROUT_W, PLAN_W, RAD, SHAPES, STAR2_SCALE, STAR2_TURN, STRAP_W, tilePolygons,
  type Kind, type Palette, type Point,
} from '../lib/girih';

/** One angle for the whole wall, or an angle for each place on it. */
export type Angle = number | ((x: number, y: number) => number);
export interface TileOptions { plan?: string; z?: number; spin?: number; dx?: number; dy?: number }

const toPath = (points: readonly Point[]) => {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
};
const outlines: Partial<Record<Kind, Path2D>> = {};
export const outline = (k: Kind) => (outlines[k] ??= toPath(SHAPES[k].V));

/** When every edge has the same angle, all tiles of a kind share one set of paths. */
const same: Partial<Record<Kind, { angle: number; paths: Path2D[] }>> = {};
const shared = (k: Kind, angle: number) => {
  let hit = same[k];
  if (hit?.angle !== angle) hit = same[k] = { angle, paths: tilePolygons(k, angle).map(toPath) };
  return hit.paths;
};
const scratch = new Float64Array(10);

export function tile(
  c: CanvasRenderingContext2D, k: Kind, x: number, y: number, s: number, rot: number,
  th: Angle, p: Palette, o: TileOptions = {},
) {
  let paths: Path2D[];
  if (typeof th === 'number') paths = shared(k, th);
  else {
    const cr = Math.cos(rot * RAD) * s, sr = Math.sin(rot * RAD) * s;
    // The angle depends only on where the edge is, so both neighbours get the same one.
    SHAPES[k].E.forEach(({ m }, i) => { scratch[i] = th(x + m[0] * cr - m[1] * sr, y + m[0] * sr + m[1] * cr); });
    paths = tilePolygons(k, scratch).map(toPath);
  }
  const z = s * (o.z ?? 1), body = outline(k);
  c.save();
  c.translate(x + (o.dx ?? 0), y + (o.dy ?? 0));
  c.rotate((rot + (o.spin ?? 0)) * RAD);
  c.scale(z, z);
  c.lineJoin = 'round';
  if (o.plan) {
    c.strokeStyle = o.plan;
    c.lineWidth = PLAN_W;
    c.stroke(body);
    for (const g of paths) c.stroke(g);
  } else {
    c.fillStyle = p.base;
    c.fill(body);
    c.strokeStyle = p.grout;
    c.lineWidth = GROUT_W;
    c.stroke(body);
    c.strokeStyle = p.strap;
    c.lineWidth = STRAP_W;
    for (const g of paths) {
      c.fillStyle = k === 'd' ? p.star : p.bow;
      c.fill(g);
      c.stroke(g);
      if (k === 'd') {
        c.rotate(STAR2_TURN * RAD);
        c.scale(STAR2_SCALE, STAR2_SCALE);
        c.fillStyle = p.star2;
        c.fill(g);
        c.rotate(-STAR2_TURN * RAD);
        c.scale(CORE_SCALE / STAR2_SCALE, CORE_SCALE / STAR2_SCALE);
        c.fillStyle = p.core;
        c.fill(g);
      }
    }
  }
  c.restore();
}
