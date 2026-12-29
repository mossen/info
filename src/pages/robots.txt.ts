import type { APIRoute } from 'astro';

// Crawlers read robots.txt only at the root of a domain, so this has no effect if BASE_PATH is a subfolder.
export const GET: APIRoute = ({ site }) => {
  const home = new URL(import.meta.env.BASE_URL.replace(/\/*$/, '/'), site);
  const body = ['User-agent: *', 'Allow: /', '', `Sitemap: ${new URL('sitemap-index.xml', home)}`, ''].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
