// What each window shows. The key is also the route (#/about) and names the title in i18n.js.
import photoUrl from '../intro/assets/photo.webp';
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
    <div class="about-head" ${rise(0)}>
      <img class="about-photo" src="${photoUrl}" alt="">
      <div>
        <h3>${escape(basics.name)}</h3>
        <p class="about-role">${escape(basics.headline)}</p>
        <p class="about-city">${escape(basics.city)}</p>
      </div>
    </div>
    <p class="about-summary" ${rise(1)}>${escape(basics.summary)}</p>
    <h4 ${rise(2)}>${escape(tr('win.languages'))}</h4>
    <p ${rise(2)}>${languages.map((l) => `<span class="chip">${escape(l.language)} · ${escape(l.fluency)}</span>`).join(' ')}</p>`;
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
          ${c.href ? `<a class="aero${c.main ? ' sun' : ''}" href="${escape(c.href)}" rel="me">${escape(c.action)}</a>` : ''}
        </li>`).join('')}
    </ul>`;
}

export const VIEWS = {
  about: { render: renderAbout },
  contact: { render: renderContact, width: 560, height: 480 },
};
