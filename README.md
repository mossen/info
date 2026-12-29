# Mohsen Khodadadi: portfolio

The personal site of Mohsen Khodadadi, a lead engineer in Sydney who leads teams, designs agentic AI systems and still writes code.

**[Visit the site: mohsenkhodadadi.pages.dev](https://mohsenkhodadadi.pages.dev/)**

[![Home page of Mohsen Khodadadi's portfolio, with his name beside a wall of blue, white and gold star tiles](docs/preview.png)](https://mohsenkhodadadi.pages.dev/)

## The idea

The site is built around gereh (knot), the tile patterns that cover buildings in Isfahan, where Mohsen studied computer science. A handful of shapes can fill any wall because every line crosses the edge of its tile at the same point and angle. API contracts, component libraries and AI agents work the same way: agree on the edges, and each piece is free inside.

Visitors can change that shared angle, or let one tile break the rule and watch the joins around it fail.

## What's on the site

- **AI:** designing how agents hand work to each other, in products, in the development process and in teams.
- **Work:** three case studies.
  - **Coates Group:** rebuilding a legacy platform as micro-frontends, with an AI-driven development process on Claude.
  - **HypaDrive.ai:** a generative and agentic AI platform, from scratch to public launch.
  - **NAB Connect:** rebuilding a banking platform with four squads.
- **Career:** every role since 2014, drawn to scale.
- **Skills:** AI, full stack, cloud and delivery, and testing.
- **Open source:** [Muse Skills](https://github.com/mossen/muse-skills), a collection of skills for AI agents, and [storybook-addon-versions](https://github.com/mossen/storybook-addon-versions), a maintained fork updated for Storybook 7.
- **Writing and education:** articles on React, two research papers, a Master of Computer Science and PMP certification.

## How it's made

- **[Astro](https://astro.build) and TypeScript**, with no UI framework. The page is plain HTML, and all the text works without JavaScript.
- **Canvas animations** drawn from real gereh geometry in [`src/lib/girih.ts`](src/lib/girih.ts). They respect reduced-motion settings and can be paused.
- **Structured data** for search engines in [`src/lib/schema.ts`](src/lib/schema.ts), and an [SEO check](scripts/check-seo.mjs) that stops a broken build from being published.
- **Lighthouse:** 100 for performance, accessibility, best practices and SEO, on mobile and desktop (local build, December 2026).
- **Cloudflare Pages** publishes each push to `main`.

## Run it

```sh
npm ci
npm run dev
```

You need Node 22.23.4 or newer. [CLAUDE.md](CLAUDE.md) covers editing and publishing.

## Contact

[LinkedIn](https://www.linkedin.com/in/mohsen-khodadadi/) · [GitHub](https://github.com/mossen) · [Medium](https://medium.com/@mossen) · [Email](mailto:kh.mossen@gmail.com)
