// What each window shows. The key is also the route (#/about) and names the title in i18n.js.
import aboutPhoto from './assets/about.webp';
import { content, RECOMMENDATIONS } from './content.js';
import { FEATURED, UNIVERSITY, picture, titleOf } from './projects.js';
import { load } from '../api.js';
import { lang, t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';

const when = ({ start, end, current }) => `${start} - ${current ? tr('win.now') : end}`;
// Each block rises in a little after the one before.
const rise = (i) => `class="rise" style="--i:${i}"`;

// Small line drawings for the contact cards.
const SHAPES = {
  mail: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 7l9 6 9-6"/>',
  person: '<circle cx="12" cy="9" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>',
  code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
  pin: '<path d="M12 21s-6-6.2-6-11a6 6 0 0112 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
};
const glyph = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SHAPES[name]}</svg>`;

async function renderAbout(body) {
  const { basics, languages } = await load(`resume.${lang}`);
  body.innerHTML = `
    <figure class="about-photo" ${rise(0)}><img src="${aboutPhoto}" alt=""></figure>
    <div class="about-head" ${rise(1)}>
      <h3>${escape(basics.name)}</h3>
      <p class="about-role">${escape(basics.headline)}</p>
      <p class="about-city">${escape(basics.city)}</p>
    </div>
    ${content.about.map((text, i) => `<p class="about-text" ${rise(i + 2)}>${escape(text)}</p>`).join('')}
    <p ${rise(content.about.length + 2)}>${languages.map((l) => `<span class="chip">${escape(l.language)} · ${escape(l.fluency)}</span>`).join(' ')}</p>
    <p class="about-links" ${rise(content.about.length + 3)}>
      <a class="aero" href="#/cv">${escape(tr('about.more'))}</a>
      <a class="aero sun" href="#/contact">${escape(tr('bar.contact'))}</a>
    </p>`;
}

/** What I'm looking for: role, how, where, and when I can start (ADR-0018). */
async function renderLooking(body) {
  const { lead, available, roles, modes, places } = content.looking;
  const group = (i, key, items) => `
    <section class="looking-group" ${rise(i)}><h4>${escape(tr(key))}</h4>
      <p>${items.map((x) => `<span class="chip">${escape(x)}</span>`).join('')}</p></section>`;
  body.innerHTML = `
    <p class="looking-now" ${rise(0)}><span class="looking-dot"></span>${escape(available)}</p>
    <p class="contact-lead" ${rise(1)}>${escape(lead)}</p>
    ${group(2, 'looking.roles', roles)}
    ${group(3, 'looking.modes', modes)}
    ${group(4, 'looking.places', places)}
    <p ${rise(5)}><a class="aero sun looking-go" href="#/contact">${escape(tr('bar.contact'))}</a></p>`;
}

/** What others say, with a link to the full letter. */
async function renderRecs(body) {
  body.innerHTML = RECOMMENDATIONS.map((r, i) => `
    <article class="rec" ${rise(i)}>
      ${r.quotes[lang].map((q, n) => `<blockquote class="rise" style="--i:${i + n + 1}">${escape(q)}</blockquote>`).join('')}
      <footer>
        <span class="contact-orb">${glyph('person')}</span>
        <span class="contact-text"><b>${escape(r.name)}</b><span>${escape(r.role[lang])} · ${escape(r.company)}</span></span>
        ${r.letter ? `<a class="aero" href="${escape(r.letter)}" target="_blank" rel="noopener">${escape(content.recs.letter)}</a>` : ''}
        ${r.linkedin ? `<a class="aero" href="${escape(r.linkedin)}" target="_blank" rel="noopener">${escape(content.recs.linkedin)}</a>` : ''}
      </footer>
      ${content.recs.from[r.original] ? `<p class="muted">${escape(content.recs.from[r.original])}</p>` : ''}
    </article>`).join('');
}

async function renderContact(body) {
  const { basics } = await load(`resume.${lang}`);
  const site = (network) => basics.profiles.find((p) => p.network === network);
  const cards = [
    { shape: 'mail', name: 'Email', value: basics.email, href: `mailto:${basics.email}`, action: tr('contact.email'), main: true },
    ...[['LinkedIn', 'person', 'contact.profile'], ['GitHub', 'code', 'contact.code']]
      .filter(([network]) => site(network))
      .map(([network, shape, action]) => ({ shape, name: network, value: site(network).username, href: site(network).url, action: tr(action) })),
    { shape: 'pin', name: tr('contact.city'), value: basics.city },
  ];
  body.innerHTML = `
    <p class="contact-lead" ${rise(0)}>${escape(tr('contact.lead'))}</p>
    <ul class="contact-cards">
      ${cards.map((c, i) => `
        <li ${rise(i + 1)}>
          <span class="contact-orb${c.main ? ' sun' : ''}">${glyph(c.shape)}</span>
          <span class="contact-text"><b>${escape(c.name)}</b><span>${escape(c.value)}</span></span>
          <span class="contact-actions">
            ${c.href ? `<a class="aero${c.main ? ' sun' : ''}" href="${escape(c.href)}" rel="me">${escape(c.action)}</a>` : ''}
            ${c.main ? `<button type="button" class="aero contact-copy" data-copy="${escape(c.value)}">${escape(tr('contact.copy'))}</button>` : ''}
          </span>
        </li>`).join('')}
    </ul>`;
  // Many people use webmail, where the mail link opens nothing: copying the address always works.
  body.querySelector('.contact-copy').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    await navigator.clipboard?.writeText(button.dataset.copy).catch(() => {});
    button.textContent = tr('contact.copied');
    button.classList.add('done');
    setTimeout(() => {
      button.textContent = tr('contact.copy');
      button.classList.remove('done');
    }, 2000);
  });
}

/** The whole CV, laid out like the paper one. */
async function renderCv(body) {
  const cv = await load(`resume.${lang}`);
  const { basics } = cv;
  const section = (i, key, html) => `<section class="cv-part" ${rise(i)}><h4>${escape(tr(key))}</h4>${html}</section>`;
  body.innerHTML = `
    <header class="cv-head" ${rise(0)}>
      <h3>${escape(basics.name)}</h3>
      <p class="cv-role">${escape(basics.headline)}</p>
      <p class="cv-reach">${escape(basics.city)} · <a href="mailto:${escape(basics.email)}">${escape(basics.email)}</a>
        ${basics.profiles.map((p) => ` · <a href="${escape(p.url)}" rel="me">${escape(p.network)}</a>`).join('')}</p>
    </header>
    ${section(1, 'cv.summary', `<p>${escape(basics.summary)}</p>`)}
    ${section(2, 'cv.experience', cv.work.map((job) => `
      <article class="cv-job">
        <div class="cv-job-top">
          <span><b>${escape(job.position)}</b><span class="muted">${escape(job.company)}${job.context ? ` · ${escape(job.context)}` : ''}</span></span>
          <span class="cv-when">${escape(when(job.period))}</span>
        </div>
        <ul>${job.highlights.map((h) => `<li>${escape(h)}</li>`).join('')}</ul>
      </article>`).join(''))}
    ${section(3, 'cv.education', `<ul class="timeline">${cv.education.map((e) => `
      <li><b>${escape(e.studyType)}</b> · ${escape(e.area)}
        <span class="muted">${escape(e.institution)} · ${escape(when(e.period))}</span></li>`).join('')}</ul>`)}
    ${section(4, 'cv.skills', `<dl class="cv-skills">${cv.skills.map((g) => `
      <dt>${escape(g.name)}</dt><dd>${g.keywords.map((k) => `<span class="chip">${escape(k)}</span>`).join('')}</dd>`).join('')}</dl>`)}
    ${section(5, 'cv.projects', `<ul class="cv-projects">${cv.projects.map((p) => `
      <li><a href="${escape(p.url)}">${escape(p.name)}</a> · ${escape(p.description)}</li>`).join('')}</ul>`)}
    ${section(6, 'win.languages', `<p>${cv.languages.map((l) => `<span class="chip">${escape(l.language)} · ${escape(l.fluency)}</span>`).join(' ')}</p>`)}`;
}

/** My repositories: the main ones as cards with a picture, the university ones as a short list. */
async function renderProjects(body) {
  const repos = await load(`code/repositories.${lang}`);
  const byName = new Map(repos.map((r) => [r.name, r]));
  const month = (iso) => new Date(iso).toLocaleDateString(lang, { month: 'short', year: 'numeric' });
  const featured = Object.keys(FEATURED).filter((name) => byName.has(name)).map((name) => byName.get(name));
  const university = UNIVERSITY.filter((name) => byName.has(name)).map((name) => byName.get(name));
  body.innerHTML = `
    <p class="contact-lead" ${rise(0)}>${escape(tr('projects.lead'))}</p>
    ${featured.map((r, i) => {
      const live = FEATURED[r.name].live;
      const img = picture(r.name);
      return `
      <article class="project" ${rise(i + 1)}>
        ${img ? `<a class="project-shot" href="${escape(live ?? r.url)}" target="_blank" rel="noopener"><img src="${img}" alt="" loading="lazy"></a>` : ''}
        <div class="project-text">
          <h4>${escape(titleOf(r.name, lang))}</h4>
          <p>${escape(r.description ?? '')}</p>
          <p class="project-foot">
            ${r.language ? `<span class="chip">${escape(r.language)}</span>` : ''}
            <span class="muted">${escape(tr('projects.updated'))}: ${escape(month(r.lastPush))}</span>
          </p>
          <p class="project-links">
            ${live ? `<a class="aero sun" href="${escape(live)}" target="_blank" rel="noopener">${escape(tr('projects.live'))}</a>` : ''}
            <a class="aero" href="${escape(r.url)}" target="_blank" rel="noopener">${escape(tr('projects.code'))}</a>
          </p>
        </div>
      </article>`;
    }).join('')}
    ${university.length ? `
    <section class="project-uni" ${rise(featured.length + 1)}>
      <h4>${escape(tr('projects.uni'))}</h4>
      <ul>${university.map((r) => `
        <li><a href="${escape(r.url)}" target="_blank" rel="noopener">${escape(r.name.replace(/_/g, ' '))}</a>
          ${r.language ? `<span class="chip">${escape(r.language)}</span>` : ''}
          <span>${escape(r.description ?? '')}</span></li>`).join('')}</ul>
    </section>` : ''}`;
}

/** My latest public LinkedIn posts, downloaded by the daily job (ADR-0018). */
async function renderPosts(body) {
  const [{ basics }, posts] = await Promise.all([load(`resume.${lang}`), load('posts')]);
  const profile = basics.profiles.find((p) => p.network === 'LinkedIn');
  const day = (iso) => new Date(iso).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' });
  const follow = profile ? `<a class="aero" href="${escape(profile.url)}" target="_blank" rel="noopener me">${escape(tr('posts.profile'))}</a>` : '';
  body.innerHTML = `
    <header class="posts-head" ${rise(0)}>
      <span class="contact-orb">${glyph('person')}</span>
      <span class="contact-text"><b>${escape(basics.name)}</b><span>${escape(basics.headline)}</span></span>
      ${follow}
    </header>
    <p class="contact-lead" ${rise(1)}>${escape(tr(posts.length ? 'posts.lead' : 'posts.empty'))}</p>
    ${posts.map((p, i) => `
      <article class="post" ${rise(i + 2)}>
        <time datetime="${escape(p.publishedAt)}">${escape(day(p.publishedAt))}</time>
        <p class="post-text">${escape(p.excerpt)}</p>
        <p class="post-links"><a class="aero" href="${escape(p.url)}" target="_blank" rel="noopener">${escape(tr('posts.read'))}</a></p>
      </article>`).join('')}`;
}

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];

/** What I work with: each group with its level, and the jobs where the CV mentions it. */
async function renderTech(body) {
  const [cv, code] = await Promise.all([load(`resume.${lang}`), load('code/languages').catch(() => [])]);
  const usedAt = (group) => {
    const words = group.keywords.map((k) => k.toLowerCase());
    return [...new Set(cv.work
      .filter((job) => words.some((k) => `${job.position} ${job.highlights.join(' ')}`.toLowerCase().includes(k)))
      .map((job) => job.company))];
  };
  body.innerHTML = `
    <div class="tech-groups">
      ${cv.skills.map((g, i) => {
        const rank = LEVELS.indexOf(g.level) + 1;
        const where = usedAt(g);
        return `
        <section class="tech-group" ${rise(i)}>
          <div class="tech-top">
            <h4>${escape(g.name)}</h4>
            ${rank ? `<span class="tech-level" title="${escape(tr('tech.level')[rank - 1])}">
              ${[1, 2, 3, 4].map((n) => `<i class="${n <= rank ? 'on' : ''}"></i>`).join('')}
              <span>${escape(tr('tech.level')[rank - 1])}</span></span>` : ''}
          </div>
          <p>${g.keywords.map((k) => `<span class="chip">${escape(k)}</span>`).join('')}</p>
          ${where.length ? `<p class="muted">${escape(tr('tech.used'))}: ${where.map(escape).join(', ')}</p>` : ''}
        </section>`;
      }).join('')}
    </div>
    ${code.length ? `
    <h4 ${rise(cv.skills.length)}>${escape(tr('tech.code'))}</h4>
    <p class="muted" ${rise(cv.skills.length)}>${escape(tr('tech.codeNote'))}</p>
    <ul class="tech-code" ${rise(cv.skills.length + 1)}>
      ${code.map((l, i) => `
        <li><span>${escape(l.language)}</span><span class="tech-bar"><i style="--w:${Math.max(2, l.percent)}%;--d:${i * 0.1}s"></i></span><span class="muted">${l.percent}%</span></li>`).join('')}
    </ul>` : ''}`;
}

export const VIEWS = {
  about: { render: renderAbout },
  looking: { render: renderLooking },
  recs: { render: renderRecs },
  cv: { render: renderCv },
  projects: { render: renderProjects },
  tech: { render: renderTech },
  contact: { render: renderContact },
  posts: { render: renderPosts },
};
