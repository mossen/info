// Checks the built site for SEO mistakes and broken links. Run after a build:
//   node scripts/check-seo.mjs [folder]      (default: dist)
// SITE_URL and BASE_PATH come from astro.config.mjs, so set them the same way for both commands.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import config from '../astro.config.mjs';

const dist = resolve(process.argv[2] ?? 'dist');
const base = `/${config.base ?? ''}/`.replace(/\/+/g, '/');
const origin = new URL(config.site).origin;
const home = origin + base;

const errors = [];
const fail = (page, message) => errors.push(`${page}: ${message}`);

if (!existsSync(dist)) {
  console.error(`No build found at ${dist}. Run "npm run build" first.`);
  process.exit(1);
}

// ---------- small HTML helpers ----------
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (s) =>
  s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, e) => {
    if (e[0] !== '#') return entities[e] ?? all;
    return String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  });
const parseTags = (html) =>
  [...html.matchAll(/<([a-z][\w-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>]+))?)*)\s*\/?>/gi)].map((m) => {
    const attrs = {};
    for (const a of m[2].matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g))
      attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
    return { name: m[1].toLowerCase(), attrs };
  });

const files = readdirSync(dist, { recursive: true }).map((f) => join(dist, String(f))).filter((f) => statSync(f).isFile());
const pages = new Map();
// Google Search Console's verification file (google<code>.html) is a token, not a page.
const isPage = (f) => f.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(relative(dist, f));
for (const file of files.filter(isPage)) {
  const html = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  // Script and style text can hold things that look like tags, so read tags without it.
  const tags = parseTags(html.replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2>)/gi, '$1$3'));
  pages.set(file, { html, tags, ids: new Set(tags.map((t) => t.attrs.id).filter(Boolean)) });
}
if (!pages.size) fail(relative(process.cwd(), dist), 'no HTML pages');

/** File in dist for a path on the site, or null when it is outside the base or missing. */
function fileFor(pathname) {
  if (!pathname.startsWith(base)) return null;
  const target = join(dist, decodeURIComponent(pathname.slice(base.length)));
  return [target, join(target, 'index.html')].find((f) => existsSync(f) && statSync(f).isFile()) ?? null;
}
const urlOf = (file) => home + relative(dist, file).split('\\').join('/').replace(/index\.html$/, '').replace(/\.html$/, '/');

function checkRef(label, ref, pageFile, { absoluteIsOurs = false } = {}) {
  const pageUrl = urlOf(pageFile);
  if (!ref) return fail(label, 'empty link or source');
  if (/^(mailto:|tel:|data:|blob:)/i.test(ref)) return;
  if (/^(https?:)?\/\//i.test(ref) && !(absoluteIsOurs && ref.startsWith(home))) return;
  let url;
  try {
    url = new URL(ref, pageUrl);
  } catch {
    return fail(label, `invalid URL "${ref}"`);
  }
  const file = ref.startsWith('#') ? pageFile : fileFor(url.pathname);
  if (!file) return fail(label, `"${ref}" does not resolve under ${base}`);
  const hash = decodeURIComponent(url.hash.slice(1));
  const target = pages.get(file);
  if (hash && hash !== 'top' && target && !target.ids.has(hash)) fail(label, `no element with id "${hash}" for "${ref}"`);
}

// ---------- each page ----------
const indexable = [];
for (const [file, { html, tags, ids }] of pages) {
  const label = relative(dist, file);
  const all = (name, test = () => true) => tags.filter((t) => t.name === name && test(t.attrs));
  const meta = (key) => all('meta', (a) => a.name === key || a.property === key).map((t) => t.attrs.content ?? '');
  const noindex = meta('robots').some((c) => /\bnoindex\b/.test(c));

  const h1 = all('h1').length;
  if (h1 !== 1) fail(label, `${h1} h1 elements, expected 1`);
  if (!all('html')[0]?.attrs.lang) fail(label, 'html has no lang');

  const titles = [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
  // An inline SVG may have its own <title>, so only the one in <head> counts.
  const headEnd = html.search(/<\/head>|<body/i);
  const headTitles = titles.filter((m) => m.index < headEnd).map((m) => decode(m[1]).trim());
  if (headTitles.length !== 1 || !headTitles[0]) fail(label, `${headTitles.length} titles, expected 1`);
  else if (headTitles[0].length > 60) fail(label, `title is ${headTitles[0].length} characters, at most 60`);

  const seenIds = tags.map((t) => t.attrs.id).filter(Boolean);
  for (const id of ids) if (seenIds.filter((x) => x === id).length > 1) fail(label, `id "${id}" is used more than once`);
  for (const { attrs } of all('img')) if (!('alt' in attrs)) fail(label, `image without alt: ${attrs.src}`);

  for (const { name, attrs } of tags) {
    if ('href' in attrs) checkRef(label, attrs.href, file, { absoluteIsOurs: name === 'link' });
    if ('src' in attrs) checkRef(label, attrs.src, file);
    if (attrs.srcset) for (const part of attrs.srcset.split(/,\s+/)) checkRef(label, part.trim().split(/\s+/)[0], file);
  }
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  for (const m of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)/g)) checkRef(label, m[1] ?? m[2] ?? m[3], file);

  const canonicals = all('link', (a) => a.rel === 'canonical').map((t) => t.attrs.href);
  const jsonLd = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);

  if (noindex) {
    if (canonicals.length) fail(label, 'noindex page has a canonical');
    if (jsonLd.length) fail(label, 'noindex page has JSON-LD');
    continue;
  }

  indexable.push(urlOf(file));
  const descriptions = meta('description');
  const length = descriptions[0]?.length ?? 0;
  if (descriptions.length !== 1) fail(label, `${descriptions.length} descriptions, expected 1`);
  else if (length < 120 || length > 160) fail(label, `description is ${length} characters, expected 120-160`);

  if (canonicals.length !== 1 || canonicals[0] !== urlOf(file))
    fail(label, `canonical is ${canonicals.join(', ') || 'missing'}, expected ${urlOf(file)}`);
  if (meta('og:url')[0] !== urlOf(file)) fail(label, `og:url is ${meta('og:url')[0] ?? 'missing'}`);

  for (const key of ['og:image', 'twitter:image']) {
    const image = meta(key)[0];
    if (!image?.startsWith(home)) {
      fail(label, `${key} is ${image ?? 'missing'}, expected an address under ${home}`);
      continue;
    }
    const imageFile = fileFor(new URL(image).pathname);
    if (!imageFile) fail(label, `${key} file is missing: ${image}`);
    else if (key === 'og:image' && imageFile.endsWith('.png')) {
      const png = readFileSync(imageFile);
      const size = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
      const stated = `${meta('og:image:width')[0]}x${meta('og:image:height')[0]}`;
      if (size !== stated) fail(label, `og:image is ${size} but the page says ${stated}`);
    }
  }

  if (!jsonLd.length) fail(label, 'no JSON-LD');
  for (const text of jsonLd) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      fail(label, `JSON-LD does not parse: ${e.message}`);
      continue;
    }
    // A node with only @id points at another node; anything else with an @id defines one.
    const defined = new Set();
    const used = new Set();
    const walk = (v) => {
      if (Array.isArray(v)) return v.forEach(walk);
      if (!v || typeof v !== 'object') return;
      if (v['@id']) (Object.keys(v).length === 1 ? used : defined).add(v['@id']);
      Object.values(v).forEach(walk);
    };
    walk(data);
    for (const id of used) if (!defined.has(id)) fail(label, `JSON-LD points to "${id}", which is not in the graph`);
  }
}

// ---------- sitemap ----------
const locs = (file) => [...readFileSync(file, 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => decode(m[1]));
const indexFile = join(dist, 'sitemap-index.xml');
if (!existsSync(indexFile)) fail('sitemap-index.xml', 'missing');
else {
  const listed = [];
  for (const loc of locs(indexFile)) {
    const file = loc.startsWith(home) ? fileFor(new URL(loc).pathname) : null;
    if (file) listed.push(...locs(file));
    else fail('sitemap-index.xml', `"${loc}" does not resolve`);
  }
  for (const url of indexable) if (!listed.includes(url)) fail('sitemap', `${url} is not listed`);
  for (const url of listed) if (!indexable.includes(url)) fail('sitemap', `${url} is listed but is not an indexable page`);
}

if (errors.length) {
  console.error(`SEO check failed for ${home}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`SEO check passed for ${home}: ${pages.size} pages, ${indexable.length} indexable.`);
