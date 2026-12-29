#!/usr/bin/env python3
"""Draws the share image and icons in public/. Only needed when the name, role or colours change.

    npm ci
    pip install playwright pillow
    python3 scripts/make-images.py

Uses Google Chrome. Set CHROME_PATH if it is not at /usr/bin/google-chrome.
"""
import base64
import io
import math
import os
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
FONTS = ROOT / "node_modules" / "@fontsource-variable"
LAPIS, TURQ, WHITE, SAFFRON = "#122a63", "#35c2b8", "#ffffff", "#f4b62b"

NAME = ("Mohsen", "Khodadadi")
ROLE = "Lead engineer in Sydney"


def font_face(family: str, slug: str) -> str:
    data = (FONTS / slug / "files" / f"{slug}-latin-wght-normal.woff2").read_bytes()
    uri = base64.b64encode(data).decode()
    return (
        f"@font-face{{font-family:'{family}';font-weight:100 900;"
        f"src:url(data:font/woff2;base64,{uri}) format('woff2')}}"
    )


# ---------- share image: the same tiles as the hero of the site ----------
PATTERN_JS = r"""
const RAD = Math.PI / 180, S5 = Math.sin(72 * RAD), Q = 0.190983, A = 1.5388418, R = 1.618034;
const u = (d) => [Math.cos(d * RAD), Math.sin(d * RAD)];
const L = '#122a63', T = '#35c2b8', W = '#ffffff', Y = '#f4b62b', ANGLE = 54;
const mk = (V) => V.map((p, i) => {
  const q = V[(i + 1) % V.length], t = [q[0] - p[0], q[1] - p[1]];
  return { m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], t, n: [-t[1], t[0]] };
});
const DV = Array.from({ length: 10 }, (_, k) => u(36 * k - 18).map((c) => c * R));
const BV = [[S5, -0.5], [S5, 0.5], [0, Q], [-S5, 0.5], [-S5, -0.5], [0, -Q]];
const SH = { d: { V: DV, E: mk(DV) }, b: { V: BV, E: mk(BV) } };
const HALF = [[[0, 1], [1, 5], [5, 0]], [[3, 4], [4, 2], [2, 3]]];
const meet = (e, f) => {
  const ca = Math.cos(ANGLE * RAD), sa = Math.sin(ANGLE * RAD);
  const dx = e.t[0] * ca + e.n[0] * sa, dy = e.t[1] * ca + e.n[1] * sa;
  const gx = -f.t[0] * ca + f.n[0] * sa, gy = -f.t[1] * ca + f.n[1] * sa;
  const den = dx * gy - dy * gx;
  if (Math.abs(den) < 1e-4) return [(e.m[0] + f.m[0]) / 2, (e.m[1] + f.m[1]) / 2];
  const k = ((f.m[0] - e.m[0]) * gy - (f.m[1] - e.m[1]) * gx) / den;
  return [e.m[0] + dx * k, e.m[1] + dy * k];
};
const path = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
const hash = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
function tile(c, k, x, y, s, rot, plan) {
  const sh = SH[k];
  c.save(); c.translate(x, y); c.rotate(rot * RAD); c.scale(s, s); c.lineJoin = 'round';
  path(c, sh.V);
  if (plan) { c.strokeStyle = L; c.lineWidth = 0.028; c.stroke(); }
  else { c.fillStyle = L; c.fill(); c.strokeStyle = L; c.lineWidth = 0.03; c.stroke(); }
  const polys = k === 'd'
    ? [sh.E.flatMap((e, i) => [e.m, meet(e, sh.E[(i + 1) % 10])])]
    : HALF.map((h) => h.flatMap(([i, j]) => [sh.E[i].m, meet(sh.E[i], sh.E[j])]));
  polys.forEach((g) => {
    path(c, g);
    if (!plan) { c.fillStyle = k === 'd' ? T : Y; c.fill(); }
    c.strokeStyle = plan ? L : W; c.lineWidth = plan ? 0.028 : 0.085; c.stroke();
    if (k === 'd' && !plan) {
      const f = 0.6, cs = Math.cos(18 * RAD), sn = Math.sin(18 * RAD);
      path(c, g.map((q) => [(q[0] * cs - q[1] * sn) * f, (q[0] * sn + q[1] * cs) * f])); c.fillStyle = W; c.fill();
      path(c, g.map((q) => [q[0] * 0.3, q[1] * 0.3])); c.fillStyle = Y; c.fill();
    }
  });
  c.restore();
}
function draw(cv, w, h, s, cx, cy, solidFrom, planFrom) {
  const c = cv.getContext('2d'), d = 2 * A * s, a = u(18), b = u(90), n = Math.ceil((w + h) / d) + 2;
  const put = (k, i, j, x, y, r) => {
    const g = (hash(i, j + (k === 'b' ? 50 : 0)) - 0.5) * 2.2 * s, e = x - solidFrom + g;
    if (e > 0 && x - R * s > planFrom) return tile(c, k, x, y, s, r, false);
    // Outlined, not yet laid, tiles: kept clear of the name and role.
    const clear = y + R * s < 156 || y - R * s > 446 || x - R * s > planFrom;
    if (clear && e > -(k === 'd' ? 4.6 : 3) * s) tile(c, k, x, y, s, r, true);
  };
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = cx + d * (i * a[0] + j * b[0]), y = cy + d * (i * a[1] + j * b[1]);
    put('d', i, j, x, y, 18);
    put('b', i, j, x + d * (a[0] + b[0]) / 2, y + d * (a[1] + b[1]) / 2, 54);
  }
}
"""

OG_HTML = f"""<!doctype html><meta charset="utf-8"><style>
{font_face('Kufam', 'kufam')}{font_face('Vazirmatn', 'vazirmatn')}
*{{margin:0;box-sizing:border-box}}
body{{width:1200px;height:630px;background:{TURQ};color:{LAPIS};position:relative;overflow:hidden}}
canvas{{position:absolute;inset:0}}
div{{position:absolute;left:68px;top:0;height:630px;display:flex;flex-direction:column;justify-content:center}}
h1{{font:800 104px/1.04 Kufam;letter-spacing:-.03em;margin-left:-5px}}
p{{font:600 38px/1.3 Vazirmatn;margin-top:26px}}
</style><canvas width="1200" height="630"></canvas>
<div><h1>{NAME[0]}<br>{NAME[1]}</h1><p>{ROLE}</p></div>
<script>{PATTERN_JS}
draw(document.querySelector('canvas'), 1200, 630, 52, 958, 315, 800, 668);</script>"""


# ---------- icon: one ten-sided tile and its star, as plain SVG ----------
def star(cx, cy, r, angle, turn=0.0):
    """Ten-pointed girih star. Points sit on the edge midpoints of a decagon whose
    apothem is r; lines leave each edge at `angle`, so the inner corners follow from it."""
    a = math.radians(90 - angle)
    inner = r * math.sin(a) / math.sin(math.radians(162) - a)
    pts = []
    for i in range(20):
        rad, t = (r if i % 2 == 0 else inner), math.radians(18 * i - 90 + turn)
        pts.append(f"{cx + rad * math.cos(t):.2f} {cy + rad * math.sin(t):.2f}")
    return "M" + "L".join(pts) + "Z"


def icon_svg(size=64, corner=14):
    c = size / 2
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">'
        f'<rect width="{size}" height="{size}" rx="{corner}" fill="{LAPIS}"/>'
        f'<path d="{star(c, c, size * .45, 66)}" fill="{WHITE}"/>'
        f'<path d="{star(c, c, size * .2, 54, 18)}" fill="{SAFFRON}"/></svg>\n'
    )


def main():
    PUBLIC.mkdir(exist_ok=True)
    (PUBLIC / "favicon.svg").write_text(icon_svg())
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROME_PATH", "/usr/bin/google-chrome"), args=["--no-sandbox"]
        )
        page = browser.new_page(viewport={"width": 1200, "height": 630})
        page.set_content(OG_HTML)
        page.evaluate("document.fonts.ready")
        og = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
        og.quantize(256, dither=Image.Dither.NONE).save(PUBLIC / "og.png", optimize=True)

        def icon(px, corner):
            page.set_viewport_size({"width": px, "height": px})
            page.set_content(
                f"<style>*{{margin:0}}svg{{display:block;width:{px}px;height:{px}px}}</style>{icon_svg(corner=corner)}"
            )
            return Image.open(io.BytesIO(page.screenshot(omit_background=True))).convert("RGBA")

        # Phones round the corners themselves, so these are full squares.
        for px, name in ((180, "apple-touch-icon"), (192, "icon-192"), (512, "icon-512")):
            icon(px, 0).convert("RGB").save(PUBLIC / f"{name}.png", optimize=True)
        sizes = [icon(px, 14) for px in (48, 32, 16)]
        sizes[0].save(PUBLIC / "favicon.ico", sizes=[(48, 48), (32, 32), (16, 16)], append_images=sizes[1:])
        browser.close()


if __name__ == "__main__":
    main()
