// Checks that a published site works: node scripts/check-site.js https://aldepe.github.io/
// Used after each publish and every hour by the monitor.
const site = process.argv[2];
const TRIES = 3;
const PAUSE = 20_000;
const MAX_AGE_HOURS = 24;
const MAX_SECONDS = 3;

const get = async (path, status = 200) => {
  // The extra parameter avoids an old copy from the cache.
  const response = await fetch(`${site}${path}?check=${Date.now()}`, { signal: AbortSignal.timeout(15_000) });
  if (response.status !== status) throw new Error(`answered ${response.status}, expected ${status}`);
  return response;
};
const need = (ok, problem) => {
  if (!ok) throw new Error(problem);
};

const CHECKS = {
  'home page and its scripts': async () => {
    const html = await (await get('')).text();
    need(html.includes('Álvaro Delgado'), 'the name is missing');
    const scripts = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((match) => match[1]);
    need(scripts.length > 0, 'no scripts found');
    for (const file of scripts) await get(file);
  },
  'home page speed': async () => {
    const start = performance.now();
    await (await get('')).text();
    const seconds = (performance.now() - start) / 1000;
    need(seconds < MAX_SECONDS, `took ${seconds.toFixed(1)} s`);
  },
  'CV in three languages': async () => {
    for (const lang of ['en', 'ca', 'es']) {
      const cv = await (await get(`api/v1/resume.${lang}.json`)).json();
      need(cv.work.length > 0, `no jobs in ${lang}`);
    }
  },
  'projects': async () => {
    need((await (await get('api/v1/code/repositories.en.json')).json()).length > 0, 'the list is empty');
  },
  'data is recent': async () => {
    const { generatedAt } = await (await get('api/meta.json')).json();
    const hours = (Date.now() - new Date(generatedAt)) / 3_600_000;
    need(hours < MAX_AGE_HOURS, `it is ${hours.toFixed(0)} hours old, the scheduled publish may be failing`);
  },
  '3D character': () => get('intro/hero-lite.bin'),
  'files for search engines': async () => {
    for (const file of ['robots.txt', 'sitemap.xml', 'llms.txt', 'og.jpg']) await get(file);
  },
  'page not found': () => get('does-not-exist', 404),
};

let failed = 0;
for (const [name, check] of Object.entries(CHECKS)) {
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    try {
      await check();
      console.log(`ok    ${name}`);
      break;
    } catch (error) {
      if (attempt < TRIES) await new Promise((resolve) => setTimeout(resolve, PAUSE));
      else {
        failed++;
        console.log(`FAIL  ${name}: ${error.message}`);
      }
    }
  }
}
process.exitCode = failed ? 1 : 0;
