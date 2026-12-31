// What each window shows. The key is also the route (#/about) and names the title in i18n.js.
import aboutPhoto from './assets/about.webp';
import { content, RECOMMENDATIONS } from './content.js';
import { FEATURED, PRIVATE, UNIVERSITY, picture, titleOf } from './projects.js';
import { carousel } from './carousel.js';
import { pathHtml, wirePath } from './path.js';
import { load } from '../api.js';
import { lang, t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';

const when = ({ start, end, current }) => `${start} - ${current ? tr('win.now') : end}`;
// Each block rises in a little after the one before.
const rise = (i, name = '') => `class="${name} rise" style="--i:${i}"`;

// Small line drawings for the cards.
const SHAPES = {
  mail: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 7l9 6 9-6"/>',
  person: '<circle cx="12" cy="9" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>',
  code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
  pin: '<path d="M12 21s-6-6.2-6-11a6 6 0 0112 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  summit: '<path d="M2.5 19.5L9.6 8l4 6.2 2.4-3.4 5.5 8.7z"/><path d="M9.6 8V2.8l5 2-5 2"/>',
  bulb: '<path d="M9.4 18.4h5.2M10.4 21.4h3.2"/><path d="M12 2.8a6 6 0 00-3.7 10.7c.8.7 1.2 1.4 1.2 2.4h5c0-1 .4-1.7 1.2-2.4A6 6 0 0012 2.8z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M16 8l-2.4 5.6L8 16l2.4-5.6z"/>',
};
const glyph = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SHAPES[name]}</svg>`;

async function renderAbout(body) {
  const { basics, languages } = await load(`resume.${lang}`);
  const [hello, ...more] = content.about;
  body.innerHTML = `
    <figure ${rise(0, 'about-photo')}><img src="${aboutPhoto}" alt=""></figure>
    <div ${rise(1, 'about-head')}>
      <h3>${escape(basics.name)}</h3>
      <p class="about-role">${escape(basics.headline)}</p>
      <p class="about-city">${escape(basics.city)}</p>
    </div>
    <p ${rise(2, 'about-text')}>${escape(hello)}</p>
    <ul class="traits">
      ${content.traits.map(([shape, name, text], i) => `<li ${rise(i + 3, `trait ${shape}`)}><i>${glyph(shape)}</i><h4>${escape(name)}</h4><p>${escape(text)}</p></li>`).join('')}
    </ul>
    ${more.map((text, i) => `<p ${rise(i + 6, 'about-text')}>${escape(text)}</p>`).join('')}
    <p ${rise(more.length + 6)}>${languages.map((l) => `<span class="chip">${escape(l.language)} · ${escape(l.fluency)}</span>`).join(' ')}</p>
    <p ${rise(more.length + 7, 'about-links')}>
      <a class="aero" href="#/cv">${escape(tr('about.more'))}</a>
      <a class="aero sun" href="#/contact">${escape(tr('bar.contact'))}</a>
    </p>`;
}

/** What I'm looking for: role, how, where, and when I can start (ADR-0018). */
async function renderLooking(body) {
  const { lead, available, roles, modes, places } = content.looking;
  const group = (i, key, items) => `
    <section ${rise(i, 'looking-group')}><h4>${escape(tr(key))}</h4>
      <p>${items.map((x) => `<span class="chip">${escape(x)}</span>`).join('')}</p></section>`;
  body.innerHTML = `
    <p ${rise(0, 'looking-now')}><span class="looking-dot"></span>${escape(available)}</p>
    <p ${rise(1, 'contact-lead')}>${escape(lead)}</p>
    ${group(2, 'looking.roles', roles)}
    ${group(3, 'looking.modes', modes)}
    ${group(4, 'looking.places', places)}
    <p ${rise(5)}><a class="aero sun looking-go" href="#/contact">${escape(tr('bar.contact'))}</a></p>`;
}

/** What others say, with a link to the full letter. */
async function renderRecs(body) {
  body.innerHTML = RECOMMENDATIONS.map((r, i) => `
    <article ${rise(i, 'rec')}>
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
    <p ${rise(0, 'contact-lead')}>${escape(tr('contact.lead'))}</p>
    <ul class="contact-cards">
      ${cards.map((c, i) => `
        <li ${rise(i + 1)}>
          <span class="contact-orb${c.main ? ' sun' : ''}">${glyph(c.shape)}</span>
          <span class="contact-text"><b>${escape(c.name)}</b><span>${escape(c.value)}</span></span>
          <span class="contact-actions">
            ${c.href ? `<a class="aero${c.main ? ' sun' : ''}" href="${escape(c.href)}"${c.main ? '' : ' target="_blank"'} rel="noopener me">${escape(c.action)}</a>` : ''}
            ${c.main ? `<button type="button" class="aero contact-copy" data-copy="${escape(c.value)}">${escape(tr('contact.copy'))}</button>` : ''}
          </span>
        </li>`).join('')}
    </ul>
    <p class="contact-privacy"><a href="privacy/#${lang}">${escape(tr('contact.privacy'))}</a></p>`;
  // Many people use webmail, where the mail link opens nothing: copying the address always works.
  body.querySelector('.contact-copy').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    let copied = true;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
    } catch {
      copied = false;
    }
    button.textContent = tr(copied ? 'contact.copied' : 'contact.notCopied');
    button.classList.toggle('done', copied);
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
  const section = (i, key, html) => `<section ${rise(i, 'cv-part')}><h4>${escape(tr(key))}</h4>${html}</section>`;
  body.innerHTML = `
    <header ${rise(0, 'cv-head')}>
      <h3>${escape(basics.name)}</h3>
      <p class="cv-role">${escape(basics.headline)}</p>
      <p class="cv-reach">${escape(basics.city)} · <a href="mailto:${escape(basics.email)}">${escape(basics.email)}</a>
        ${basics.profiles.map((p) => ` · <a href="${escape(p.url)}" target="_blank" rel="noopener me">${escape(p.network)}</a>`).join('')}</p>
    </header>
    ${section(1, 'cv.path', pathHtml(cv))}
    ${section(2, 'cv.summary', `<p>${escape(basics.summary)}</p>`)}
    ${section(3, 'cv.experience', cv.work.map((job) => `
      <article class="cv-job">
        <div class="cv-job-top">
          <span><b>${escape(job.position)}</b><span class="muted">${escape(job.company)}${job.context ? ` · ${escape(job.context)}` : ''}</span></span>
          <span class="cv-when">${escape(when(job.period))}</span>
        </div>
        <ul>${job.highlights.map((h) => `<li>${escape(h)}</li>`).join('')}</ul>
      </article>`).join(''))}
    ${section(4, 'cv.education', `<ul class="timeline">${cv.education.map((e) => `
      <li><b>${escape(e.studyType)}</b> · ${escape(e.area)}
        <span class="muted">${escape(e.institution)} · ${escape(when(e.period))}</span></li>`).join('')}</ul>`)}
    ${section(5, 'cv.skills', `<dl class="cv-skills">${cv.skills.map((g) => `
      <dt>${escape(g.name)}</dt><dd>${g.keywords.map((k) => `<span class="chip">${escape(k)}</span>`).join('')}</dd>`).join('')}</dl>`)}
    ${section(6, 'cv.projects', `<ul class="cv-projects">${cv.projects.map((p) => `
      <li>${p.url ? `<a href="${escape(p.url)}" target="_blank" rel="noopener">${escape(p.name)}</a>` : `<b>${escape(p.name)}</b>`} · ${escape(p.description)}</li>`).join('')}</ul>`)}
    ${section(7, 'win.languages', `<p>${cv.languages.map((l) => `<span class="chip">${escape(l.language)} · ${escape(l.fluency)}</span>`).join(' ')}</p>`)}`;
  wirePath(body, cv);
}

/** What is said about a project. Without links when its code is private. */
const projectText = ({ title, description, chips, note, live, url, web }) => `
  <h3>${escape(title)}</h3>
  <p>${escape(description ?? '')}</p>
  <p class="project-foot">
    ${chips.map((chip) => `<span class="chip">${escape(chip)}</span>`).join(' ')}
    <span class="muted">${escape(note)}</span>
  </p>
  ${live || url ? `<p class="project-links">
    ${live ? `<a class="aero sun" href="${escape(live)}" target="_blank" rel="noopener">${escape(tr('projects.live'))}</a>` : ''}
    <a class="aero" href="${escape(url)}" target="_blank" rel="noopener">${escape(tr(web ? 'projects.codeApi' : 'projects.code'))}</a>
    ${web ? `<a class="aero" href="${escape(web.url)}" target="_blank" rel="noopener">${escape(tr('projects.codeWeb'))}</a>` : ''}
  </p>` : ''}`;

/** My projects: the main ones in a carousel, the university ones as a short list. */
async function renderProjects(body) {
  const repos = await load(`code/repositories.${lang}`);
  if (!repos.length) {
    body.innerHTML = `<p class="win-note">${escape(tr('win.empty'))}</p>`;
    return;
  }
  const byName = new Map(repos.map((r) => [r.name, r]));
  const month = (iso) => new Date(iso).toLocaleDateString(lang, { month: 'short', year: 'numeric' });
  const cards = Object.keys(FEATURED).filter((name) => byName.has(name)).flatMap((name) => {
    const r = byName.get(name);
    const web = byName.get(FEATURED[name].web);
    return [
      {
        name, title: titleOf(name, lang), description: r.description, chips: [r.language, web?.language].filter(Boolean),
        note: `${tr('projects.updated')}: ${month(r.lastPush)}`, live: FEATURED[name].live, url: r.url, web,
      },
      ...PRIVATE.filter((p) => p.after === name).map((p) => ({
        name: p.name, title: p.title[lang], description: p.description[lang], chips: p.tech, note: tr('projects.private'),
      })),
    ];
  });
  const university = UNIVERSITY.filter((name) => byName.has(name)).map((name) => byName.get(name));
  carousel(body, cards.map((card) => ({ ...card, image: picture(card.name), link: card.live ?? card.url })), projectText);
  body.insertAdjacentHTML('beforeend', `
    <p ${rise(3, 'project-lead')}>${escape(tr('projects.lead'))}</p>
    ${university.length ? `
    <section ${rise(4, 'project-uni')}>
      <h4>${escape(tr('projects.uni'))}</h4>
      <ul>${university.map((r) => `
        <li><a href="${escape(r.url)}" target="_blank" rel="noopener">${escape(r.name.replace(/_/g, ' '))}</a>
          ${r.language ? `<span class="chip">${escape(r.language)}</span>` : ''}
          <span>${escape(r.description ?? '')}</span></li>`).join('')}</ul>
    </section>` : ''}`);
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
        <section ${rise(i, 'tech-group')}>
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
    <p ${rise(cv.skills.length, 'muted')}>${escape(tr('tech.codeNote'))}</p>
    <ul ${rise(cv.skills.length + 1, 'tech-code')}>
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
};
