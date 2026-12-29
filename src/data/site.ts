export const person = {
  name: 'Mohsen Khodadadi',
  handle: 'mossen',
  jobTitle: 'Lead Engineer',
  employer: 'Coates Group',
  city: 'Sydney',
  country: 'Australia',
  email: 'kh.mossen@gmail.com',
  linkedin: 'https://www.linkedin.com/in/mohsen-khodadadi/',
  github: 'https://github.com/mossen',
  medium: 'https://medium.com/@mossen',
} as const;

export const seo = {
  title: 'Mohsen Khodadadi | Lead Engineer in Sydney, AI and React',
  description:
    'Mohsen Khodadadi is a lead engineer at Coates Group in Sydney. He leads teams, designs agentic AI systems and builds with Claude, React, Node.js and AWS.',
} as const;

/** Today as a decimal year, fixed when the site is built. */
const now = new Date().getFullYear() + (new Date().getMonth() + 1) / 12;

export type Role = { org: string; role: string; when: string; start: number; end: number; place: 'Sydney' | 'Malaysia' };
/** Newest first. start/end are decimal years; end is the end of the last month. */
export const roles: Role[] = [
  { org: 'Coates Group', role: 'Lead engineer', when: 'Sep 2022 to now', start: 2022.67, end: now, place: 'Sydney' },
  { org: 'HypaDrive.ai', role: 'Engineering manager, part time', when: 'Nov 2022 to Mar 2024', start: 2022.83, end: 2024.25, place: 'Sydney' },
  { org: 'NAB, with Cognizant', role: 'Lead frontend engineer', when: 'Aug 2021 to Aug 2022', start: 2021.58, end: 2022.67, place: 'Sydney' },
  { org: 'Industrie&Co, part of Accenture', role: 'Senior software engineer', when: 'Feb to Aug 2021', start: 2021.08, end: 2021.67, place: 'Sydney' },
  { org: 'The Code Company', role: 'Senior frontend developer', when: 'Sep 2020 to Feb 2021', start: 2020.67, end: 2021.17, place: 'Sydney' },
  { org: 'Archistar', role: 'Senior frontend developer', when: 'Jul to Sep 2020', start: 2020.5, end: 2020.75, place: 'Sydney' },
  { org: 'Marlin Communications', role: 'Lead developer', when: 'Nov 2017 to Jul 2020', start: 2017.83, end: 2020.58, place: 'Sydney' },
  { org: 'Gaventure Studio', role: 'Senior frontend developer', when: 'May to Nov 2017', start: 2017.33, end: 2017.92, place: 'Malaysia' },
  { org: 'Kern Technology', role: 'Senior developer', when: 'Nov 2016 to Apr 2017', start: 2016.83, end: 2017.33, place: 'Malaysia' },
  { org: '4Thirteen Media', role: 'Web developer', when: 'Mar 2014 to Oct 2016', start: 2014.17, end: 2016.83, place: 'Malaysia' },
];

/** The first group is shown largest. */
export const skills = {
  AI: ['Agentic and generative AI', 'multi-agent workflows', 'Claude Code', 'agent skills', 'OpenAI', 'LangChain', 'prompt engineering'],
  'Full stack': ['TypeScript', 'React', 'Next.js', 'Node.js', 'Vue', 'Nest.js', 'Fastify', 'GraphQL', 'Redux', 'React Query', 'Tailwind', 'Vite', 'PostgreSQL', 'DynamoDB', 'MySQL', 'Laravel', 'Java'],
  'Cloud and delivery': ['AWS', 'GCP', 'Terraform', 'Docker', 'GitHub Actions', 'LaunchDarkly', 'OpenTelemetry', 'Grafana'],
  Testing: ['Playwright', 'Cypress', 'Vitest', 'Jest', 'React Testing Library', 'TDD and BDD'],
} as const;

export const writing = [
  { title: 'React in 2025: Tools Every Front End Developer Needs to Master', url: 'https://medium.com/@mossen/react-in-2025-tools-every-front-end-developer-needs-to-master-86a7e73635fb', where: 'Medium', kind: 'BlogPosting' },
  { title: 'React dynamic useContext, useReducer and React Testing Library', url: 'https://medium.com/@mossen/react-dynamic-usecontext-usereducer-and-react-testing-library-852cdc1f20bb', where: 'Medium', kind: 'BlogPosting' },
  { title: 'A Study of Ten Popular Android Mobile Cloud Storage Applications', url: 'https://www.researchgate.net/publication/310393449_A_Study_of_Ten_Popular_Android_Mobile_Cloud_Storage_Applications', where: 'ResearchGate', kind: 'ScholarlyArticle' },
  { title: 'Improved Battery Life for Context Awareness Application in Smartphones', url: 'https://www.arpnjournals.org/jeas/research_papers/rp_2016/jeas_0316_3817.pdf', where: 'ARPN Journal, 2016 (PDF)', kind: 'ScholarlyArticle' },
] as const;

export const projects = [
  { name: 'Muse Skills', url: 'https://github.com/mossen/muse-skills', extra: 'https://mossen.github.io/muse-skills/', extraLabel: 'Browse the Muse Skills catalogue' },
  { name: 'storybook-addon-versions', url: 'https://github.com/mossen/storybook-addon-versions', extra: 'https://www.npmjs.com/package/sb-addon-versions', extraLabel: 'View sb-addon-versions on npm', forkOf: 'https://github.com/panosvoudouris/storybook-addon-versions' },
] as const;

export const education = [
  { degree: 'Master of Computer Science', school: 'University Putra Malaysia', year: 2014 },
  { degree: 'BSc Engineering of Computer Science', school: 'Azad University, Isfahan', year: 2011 },
] as const;
