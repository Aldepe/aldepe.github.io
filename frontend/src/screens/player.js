import { load } from '../api.js';
import { escape, period } from '../ui/html.js';
import { typeInto } from '../ui/typewriter.js';

export async function renderPlayer(level) {
  const { basics, languages, education } = await load('resume');

  level.innerHTML = `
    <div class="player">
      <div class="avatar" aria-hidden="true"><div class="robot"></div></div>
      <dl class="card">
        <dt>Name</dt><dd>${escape(basics.name)}</dd>
        <dt>Class</dt><dd>${escape(basics.headline)}</dd>
        <dt>Base</dt><dd>${escape(basics.city)}</dd>
        <dt>Speaks</dt><dd>${languages.map((l) => `${escape(l.language)} (${escape(l.fluency)})`).join(', ')}</dd>
      </dl>
    </div>
    <p class="summary"></p>
    <h2 class="label">Training</h2>
    <ul class="list">
      ${education.map((e) => `
        <li><b>${escape(e.studyType)}</b>, ${escape(e.area)}
          <span class="muted">· ${escape(e.institution)} · ${escape(period(e.period))}</span></li>`).join('')}
    </ul>
    <h2 class="label">Contact</h2>
    <ul class="links">
      ${basics.profiles.map((p) => `<li><a href="${escape(p.url)}" rel="me">${escape(p.network)}</a></li>`).join('')}
      <li><a href="mailto:${escape(basics.email)}">Email</a></li>
    </ul>`;

  typeInto(level.querySelector('.summary'), basics.summary);
}
