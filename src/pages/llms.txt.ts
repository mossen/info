import type { APIRoute } from 'astro';
import { education, person, projects, roles, seo, skills, writing } from '../data/site';

export const GET: APIRoute = ({ site }) => {
  const home = new URL(import.meta.env.BASE_URL.replace(/\/*$/, '/'), site).href;
  const body = `# ${person.name}

> ${seo.description}

${person.name} (${person.handle} on GitHub and Medium) is a ${person.jobTitle.toLowerCase()} at ${person.employer} in ${person.city}, ${person.country}.

## Profiles and contact

- [Website](${home})
- [LinkedIn](${person.linkedin})
- [GitHub](${person.github})
- [Medium](${person.medium})
- Email: ${person.email}

## Career

${roles.map((r) => `- ${r.org}: ${r.role}, ${r.when}, ${r.place}`).join('\n')}

## Skills

${Object.entries(skills).map(([group, list]) => `- ${group}: ${list.join(', ')}`).join('\n')}

## Open source

${projects.map((p) => `- [${p.name}](${p.url}): [${p.extraLabel}](${p.extra})`).join('\n')}

## Writing and research

${writing.map((w) => `- [${w.title}](${w.url}): ${w.where}`).join('\n')}

## Education

${education.map((e) => `- ${e.degree}, ${e.school}, ${e.year}`).join('\n')}
- PMP certified project manager
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
