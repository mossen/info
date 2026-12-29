import { education, person, projects, seo, skills, writing } from '../data/site';

type Node = Record<string, unknown>;

/** Publication facts taken from the journals' own listings. Papers without an entry get no author claim. */
type Paper = { authors: string[]; self: string; journal: string; volume: string; issue: string; pages: string; date: string; doi?: string; issn?: string };
const papers: Record<string, Paper> = {
  'https://www.researchgate.net/publication/310393449_A_Study_of_Ten_Popular_Android_Mobile_Cloud_Storage_Applications': {
    authors: ['Asou Aminnezhad', 'Pooya Khanmohamadi Hezaveh', 'Mohsen Khodadadi', 'Amelia Tan'],
    self: 'Mohsen Khodadadi',
    journal: 'Research Journal of Applied Sciences, Engineering and Technology',
    volume: '13',
    issue: '7',
    pages: '533-543',
    date: '2016-10',
    doi: '10.19026/rjaset.13.3013',
  },
  'https://www.arpnjournals.org/jeas/research_papers/rp_2016/jeas_0316_3817.pdf': {
    authors: ['K. V. Davoudi', 'S. M. Daud', 'M. Khodadadi', 'M. A. Oskooie', 'H. Momeni', 'M. Z. Adam'],
    self: 'M. Khodadadi',
    journal: 'ARPN Journal of Engineering and Applied Sciences',
    volume: '11',
    issue: '5',
    pages: '3375-3379',
    date: '2016-03',
    issn: '1819-6608',
  },
};

const schools: Record<string, Node> = {
  'University Putra Malaysia': { '@type': 'CollegeOrUniversity', name: 'University Putra Malaysia' },
  'Azad University, Isfahan': {
    '@type': 'CollegeOrUniversity',
    name: 'Azad University, Isfahan',
    address: { '@type': 'PostalAddress', addressLocality: 'Isfahan', addressCountry: 'IR' },
  },
};

/** The site's one JSON-LD graph. `home` is the absolute URL of the home page, with its trailing slash. */
export function buildGraph(home: string): Node {
  const personId = `${home}#person`;
  const siteId = `${home}#website`;
  const pageId = `${home}#profile`;
  const me = { '@id': personId };
  const [givenName, ...rest] = person.name.split(' ');

  const code: Node[] = projects.map((p) => ({
    '@type': 'SoftwareSourceCode',
    '@id': p.url,
    name: p.name,
    url: p.extra,
    codeRepository: p.url,
    ...('forkOf' in p ? { maintainer: me, isBasedOn: p.forkOf } : { author: me }),
  }));

  const articles: Node[] = writing.map((w) => {
    const node: Node = { '@type': w.kind, '@id': w.url, url: w.url, headline: w.title, name: w.title };
    if (w.kind === 'BlogPosting') return { ...node, author: me };
    const paper = papers[w.url];
    if (!paper) return node;
    return {
      ...node,
      author: paper.authors.map((name) => (name === paper.self ? me : { '@type': 'Person', name })),
      datePublished: paper.date,
      pagination: paper.pages,
      ...(paper.doi && { sameAs: `https://doi.org/${paper.doi}` }),
      isPartOf: {
        '@type': 'PublicationIssue',
        issueNumber: paper.issue,
        isPartOf: {
          '@type': 'PublicationVolume',
          volumeNumber: paper.volume,
          isPartOf: { '@type': 'Periodical', name: paper.journal, ...(paper.issn && { issn: paper.issn }) },
        },
      },
    };
  });

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': siteId,
        url: home,
        name: person.name,
        inLanguage: 'en-AU',
        publisher: me,
      },
      {
        '@type': 'ProfilePage',
        '@id': pageId,
        url: home,
        name: seo.title,
        description: seo.description,
        inLanguage: 'en-AU',
        isPartOf: { '@id': siteId },
        mainEntity: me,
        dateModified: new Date().toISOString().slice(0, 10),
        mentions: [...code, ...articles].map((n) => ({ '@id': n['@id'] })),
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: person.name,
        givenName,
        familyName: rest.join(' '),
        alternateName: person.handle,
        url: home,
        mainEntityOfPage: { '@id': pageId },
        jobTitle: person.jobTitle,
        description: seo.description,
        disambiguatingDescription: `${person.jobTitle} at ${person.employer} in ${person.city}, ${person.country}`,
        email: person.email,
        worksFor: { '@type': 'Organization', name: person.employer, url: 'https://www.coatesgroup.com/' },
        address: { '@type': 'PostalAddress', addressLocality: person.city, addressRegion: 'NSW', addressCountry: 'AU' },
        alumniOf: education.map((e) => schools[e.school] ?? { '@type': 'CollegeOrUniversity', name: e.school }),
        hasCredential: {
          '@type': 'EducationalOccupationalCredential',
          name: 'Project Management Professional (PMP)',
          credentialCategory: 'certification',
          recognizedBy: { '@type': 'Organization', name: 'Project Management Institute' },
        },
        knowsAbout: ['Engineering leadership', 'Micro-frontends', ...Object.values(skills).flat()],
        sameAs: [person.linkedin, person.github, person.medium],
      },
      ...code,
      ...articles,
    ],
  };
}

/** JSON for a <script> element. Escaping < means no value can close the element early. */
export const toJsonLd = (graph: Node): string => JSON.stringify(graph).replace(/</g, '\\u003c');
