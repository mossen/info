# CLAUDE.md

How to run, edit and publish this site: Mohsen Khodadadi's portfolio, a static site built with [Astro](https://astro.build).

## Run it

You need Node 22.23.4 or newer.

```sh
npm ci
npm run dev                  # open the address it prints
npm run build                # type check, then build into dist/
npm run preview              # look at the build
npm run check:seo            # check the build: links, metadata, sitemap
```

## Edit it

| To change | Edit |
| --- | --- |
| Page title, description, contact links, roles, skills, projects, writing | `src/data/site.ts` |
| The text of a section | the matching file in `src/components/` |
| Colours, type, layout | `src/styles/global.css` |
| Structured data for search engines | `src/lib/schema.ts` |
| Share image and icons | `scripts/make-images.py`, then run it (needs Python, Playwright, Pillow and Chrome) |

If you change your job title or city, run `make-images.py` again after editing the text in it, and update `public/site.webmanifest`.

## Publish on Cloudflare Pages

Cloudflare builds and publishes the site each time `main` is pushed. First-time setup, in the Cloudflare dashboard:

1. Create a **Pages** project (not a Worker) and connect the `mossen/info` repository.
2. Name it `mohsenkhodadadi`. The name becomes the address: `mohsenkhodadadi.pages.dev`.
3. Set the production branch to `main`, the build command to `npm run deploy:build` and the output directory to `dist`.
4. Deploy. No environment variables are needed: `.node-version` sets the Node version.

If Cloudflare gives the project a different address, change `site` in `astro.config.mjs` and the link in `README.md`, then push. Canonical links, the sitemap and the share image all use that address.

`npm run deploy:build` runs the type check, the build and the SEO checks. If any of them fails, nothing is published.

`public/_headers` sets caching and security headers. Publish on one host only: a second copy, such as GitHub Pages, competes with this one in search.

## Move to your own domain

1. In the Pages project, open **Custom domains** and add the domain. Cloudflare sets up DNS and HTTPS if the domain is on the same account; otherwise it shows the records to add.
2. Change `site` in `astro.config.mjs` and the link in `README.md` to the new address, then push.
3. Redirect the `pages.dev` address to the domain with a **Bulk Redirect**, so search engines see one site.

## After launch

1. In [Google Search Console](https://search.google.com/search-console), add a **URL prefix** property for `https://mohsenkhodadadi.pages.dev/`. To verify it, put the HTML file Google gives you in `public/` and push.
2. Submit `sitemap-index.xml` there, then use **URL inspection** to request indexing of the home page.
3. Link to the site from your LinkedIn contact info, your GitHub profile and its README, and your Medium bio. The site already links to all three, and links in both directions help search engines see one person.
4. Check the page in the [Rich Results Test](https://search.google.com/test/rich-results) and the [Schema validator](https://validator.schema.org).
