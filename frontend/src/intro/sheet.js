import { load } from '../api.js';
import { escape } from '../ui/html.js';
import { play } from './audio.js';
import { lang, t } from './i18n.js';

// His character sheet, in role-playing style. The facts come from the CV
// (api/v1/resume.json, or resume.ca.json and resume.es.json); only the gear
// and the game words are added.

// A skill level read as a role-playing score, out of 20.
const SCORE = { EXPERT: 18, ADVANCED: 16, INTERMEDIATE: 13, BEGINNER: 10 };

let sheet = null;

function years(work) {
  const first = Math.min(...work.map((w) => Number(w.period.start.slice(0, 4))));
  return new Date().getFullYear() - first;
}

function render({ basics, work, education, skills, languages }) {
  const when = (p) => `${p.start.slice(0, 4)} – ${p.current ? t('sheet.now') : p.end.slice(0, 4)}`;
  return `
    <header>
      <p class="kicker">${t('sheet.title')}</p>
      <h2>${escape(basics.name)}</h2>
      <p>${t('sheet.class')}: <b>${escape(basics.headline)}</b> · ${t('sheet.origin')}: <b>${escape(basics.city)}</b> · ${t('sheet.level')}: <b>${years(work)}</b></p>
    </header>
    <h3>${t('sheet.attributes')}</h3>
    <section class="stats">${skills.map((s) => `
      <div class="stat">
        <span class="v">${SCORE[s.level] ?? 10}</span>
        <span class="bar"><i style="--w:${((SCORE[s.level] ?? 10) / 20) * 100}%"></i></span>
        <span class="n">${escape(s.name)} <em>${t(`level.${s.level}`)}</em></span>
        <small>${s.keywords.map(escape).join(', ')}</small>
      </div>`).join('')}
    </section>
    <div class="cols">
      <section><h3>${t('sheet.quests')}</h3><ul>${work.map((w) => `
        <li><b>${escape(w.company)}</b> · ${escape(w.position)} <em>${when(w.period)}</em></li>`).join('')}</ul></section>
      <section><h3>${t('sheet.education')}</h3><ul>${education.map((e) => `
        <li><b>${escape(e.studyType)}</b> · ${escape(e.area)} · ${escape(e.institution)} <em>${e.period.end?.slice(0, 4) ?? ''}</em></li>`).join('')}</ul>
        <h3>${t('sheet.languages')}</h3><ul><li>${languages.map((l) => `${escape(l.language)} (${escape(l.fluency)})`).join(' · ')}</li></ul></section>
      <section><h3>${t('sheet.gear')}</h3><ul>${t('sheet.items').map((i) => `<li>${escape(i)}</li>`).join('')}</ul></section>
    </div>`;
}

export async function openSheet() {
  if (sheet) return;
  play('pop');
  sheet = document.createElement('div');
  sheet.className = 'sheet-back';
  sheet.innerHTML = `<article class="sheet" role="dialog" aria-modal="true" aria-label="${t('sheet.title')}">
    <button class="close" type="button" aria-label="${t('sheet.close')}">×</button><div class="body"></div></article>`;
  document.body.append(sheet);
  const body = sheet.querySelector('.body');
  sheet.querySelector('.sheet').animate(
    [{ transform: 'scale(0.6) rotate(-4deg)', opacity: 0 }, { transform: 'scale(1.03) rotate(1deg)', opacity: 1, offset: 0.7 }, { transform: 'scale(1) rotate(0)', opacity: 1 }],
    { duration: 380, easing: 'ease-out' },
  );
  sheet.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (e.target === sheet || e.target.closest('.close')) closeSheet();
  });
  sheet.querySelector('.close').focus();
  try {
    body.innerHTML = render(await load(lang === 'en' ? 'resume' : `resume.${lang}`));
  } catch {
    body.innerHTML = `<p>${t('sheet.error')}</p>`;
  }
}

export const sheetOpen = () => sheet !== null;

export function closeSheet() {
  sheet?.remove();
  sheet = null;
}
