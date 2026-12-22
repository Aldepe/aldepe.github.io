// What each window shows. The key is also the route: #/player
import photoUrl from '../intro/assets/photo.webp';
import { load } from '../api.js';
import { lang, t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';

const when = ({ start, end, current }) => `${start} - ${current ? tr('win.now') : end}`;
// Each block rises in a little after the one before.
const rise = (i) => `class="rise" style="--i:${i}"`;

async function renderPlayer(body) {
  const { basics, languages, education } = await load(`resume.${lang}`);
  body.innerHTML = `
    <div class="player-head" ${rise(0)}>
      <img class="player-photo" src="${photoUrl}" alt="">
      <div>
        <h3>${escape(basics.name)}</h3>
        <p class="player-role">${escape(basics.headline)}</p>
        <p class="player-city">${escape(basics.city)}</p>
      </div>
    </div>
    <p class="player-summary" ${rise(1)}>${escape(basics.summary)}</p>
    <h4 ${rise(2)}>${escape(tr('win.languages'))}</h4>
    <p ${rise(2)}>${languages.map((l) => `<span class="chip">${escape(l.language)} · ${escape(l.fluency)}</span>`).join(' ')}</p>
    <h4 ${rise(3)}>${escape(tr('win.training'))}</h4>
    <ul class="timeline" ${rise(3)}>
      ${education.map((e) => `
        <li><b>${escape(e.studyType)}</b> · ${escape(e.area)}
          <span class="muted">${escape(e.institution)} · ${escape(when(e.period))}</span></li>`).join('')}
    </ul>
    <h4 ${rise(4)}>${escape(tr('win.contact'))}</h4>
    <p class="contact" ${rise(4)}>
      ${basics.profiles.map((p) => `<a class="aero" href="${escape(p.url)}" rel="me">${escape(p.network)}</a>`).join('')}
      <a class="aero green" href="mailto:${escape(basics.email)}">Email</a>
    </p>`;
}

export const VIEWS = {
  player: { title: 'Player', render: renderPlayer },
};
