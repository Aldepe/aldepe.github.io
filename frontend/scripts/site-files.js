// What search engines and AI assistants read. Many of them do not run JavaScript, so the CV is
// also written into the page as text and structured data. It all comes from data/resume.json.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { escape } from '../src/ui/html.js';

export const SITE = 'https://aldepe.github.io/';
const RESUME = fileURLToPath(new URL('../../data/resume.json', import.meta.url));

const period = ({ startDate, endDate }) => `${startDate} - ${endDate ?? 'now'}`;

/** The person behind the page, in the vocabulary of schema.org. */
export function structuredData({ basics, work, education, skills, languages }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: SITE,
    name: basics.name,
    inLanguage: ['en', 'ca', 'es'],
    mainEntity: {
      '@type': 'Person',
      name: basics.name,
      url: SITE,
      image: `${SITE}og.jpg`,
      jobTitle: basics.label,
      description: basics.summary,
      email: `mailto:${basics.email}`,
      address: { '@type': 'PostalAddress', addressLocality: basics.location.city, addressCountry: basics.location.countryCode },
      sameAs: basics.profiles.map((profile) => profile.url),
      knowsAbout: [...new Set(skills.flatMap((group) => group.keywords))],
      knowsLanguage: languages.map((item) => item.language),
      alumniOf: [...new Set(education.map((item) => item.institution))]
        .map((name) => ({ '@type': 'EducationalOrganization', name })),
      hasOccupation: work.map((job) => ({
        '@type': 'Role',
        startDate: job.startDate,
        ...(job.endDate && { endDate: job.endDate }),
        hasOccupation: { '@type': 'Occupation', name: job.position, description: `${job.name}. ${job.highlights.join(' ')}` },
      })),
    },
  };
}

/** The CV as plain HTML, for anyone without JavaScript. */
export function plainCv({ basics, work, education, skills, languages, projects }) {
  const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
  const link = (url, text) => `<a href="${escape(url)}">${escape(text)}</a>`;
  return `<main>
    <h1>${escape(basics.name)}</h1>
    <p>${escape(basics.label)} · ${escape(basics.location.city)}</p>
    <p>${[link(`mailto:${basics.email}`, basics.email), ...basics.profiles.map((p) => link(p.url, p.network))].join(' · ')}</p>
    <p>${escape(basics.summary)}</p>
    <h2>Experience</h2>
    ${work.map((job) => `<h3>${escape(job.position)}, ${escape(job.name)}</h3><p>${escape(period(job))}</p>${list(job.highlights.map(escape))}`).join('')}
    <h2>Education</h2>
    ${list(education.map((e) => escape(`${e.area}, ${e.institution} (${period(e)})`)))}
    <h2>Skills</h2>
    ${list(skills.map((g) => escape(`${g.name}: ${g.keywords.join(', ')}`)))}
    <h2>Projects</h2>
    ${list(projects.map((p) => `${p.url ? link(p.url, p.name) : escape(p.name)}: ${escape(p.description)}`))}
    <h2>Languages</h2>
    ${list(languages.map((l) => escape(`${l.language}: ${l.fluency}`)))}
  </main>`;
}

/** A short guide to the site for AI assistants (llmstxt.org). */
export function llms({ basics, work, projects }) {
  return `# ${basics.name}

> ${basics.label}. ${basics.location.city}. ${basics.summary}

## Experience

${work.map((job) => `- ${job.position}, ${job.name} (${period(job)})`).join('\n')}

## Projects

${projects.map((p) => `- ${p.url ? `[${p.name}](${p.url})` : p.name}: ${p.description}`).join('\n')}

## Data

- [CV in English](${SITE}api/v1/resume.en.json)
- [CV in Catalan](${SITE}api/v1/resume.ca.json)
- [CV in Spanish](${SITE}api/v1/resume.es.json)
- [API documentation](${SITE}docs/)

## Contact

- Email: ${basics.email}
${basics.profiles.map((p) => `- ${p.network}: ${p.url}`).join('\n')}
`;
}

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`;

// The sections live after the # of the address, so for a search engine they are all one page.
export const sitemap = (day) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', 'docs/', 'privacy/'].map((path) => `  <url><loc>${SITE}${path}</loc><lastmod>${day}</lastmod></url>`).join('\n')}
</urlset>
`;

/** Vite plugin that adds all of the above to the build. */
export function siteFiles() {
  const resume = JSON.parse(readFileSync(RESUME, 'utf8'));
  return {
    name: 'site-files',
    transformIndexHtml(html) {
      // "<" is escaped so that no text can close the script tag.
      const data = JSON.stringify(structuredData(resume)).replaceAll('<', '\\u003c');
      return html
        .replace('<!-- structured data -->', () => `<script type="application/ld+json">${data}</script>`)
        .replace('<!-- plain cv -->', () => plainCv(resume));
    },
    generateBundle() {
      const files = {
        'robots.txt': robots(),
        'sitemap.xml': sitemap(new Date().toISOString().slice(0, 10)),
        'llms.txt': llms(resume),
      };
      for (const [fileName, source] of Object.entries(files)) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}
