// The path of studies and jobs, drawn as a climb up a hill (ADR-0023). On phones it is a list.
import { t as tr } from '../intro/i18n.js';
import { escape } from '../ui/html.js';

/** Studies and jobs together, the oldest first. */
export function stepsOf({ work, education }) {
  return [
    ...education.map((e) => ({ kind: 'study', place: e.institution, title: e.area.includes(e.studyType) ? e.area : `${e.studyType} · ${e.area}`, period: e.period })),
    ...work.map((job) => ({ kind: 'work', place: job.company, title: job.position, note: job.context, period: job.period })),
  ].sort((a, b) => a.period.start.localeCompare(b.period.start));
}

/** Where each step goes on the hill, in percent of its width and height. The climb gets steeper. */
export function climb(count) {
  return Array.from({ length: count }, (_, i) => {
    const t = count > 1 ? i / (count - 1) : 1;
    return { x: 9 + 82 * t, y: 76 - 60 * t ** 1.2 };
  });
}

const line = (points) => points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

const dates = ({ start, end, current }) => `${start} - ${current ? tr('win.now') : end}`;

const detail = (step) => `
  <b>${escape(step.title)}</b>
  <span>${escape(step.place)}${step.note ? ` · ${escape(step.note)}` : ''} · ${escape(dates(step.period))}</span>`;

export function pathHtml(cv) {
  const steps = stepsOf(cv);
  const points = climb(steps.length);
  const ground = [{ x: 0, y: points[0].y + 5 }, ...points, { x: 100, y: points.at(-1).y - 7 }];
  const last = steps.length - 1;
  return `
    <div class="path">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path class="path-hill" d="${line(ground)} V100 H0 Z"/>
      </svg>
      <svg class="path-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${line(points)}"/></svg>
      <ol>
        ${steps.map((step, i) => `
          <li class="path-${step.kind}" style="--x:${points[i].x.toFixed(1)}%;--y:${points[i].y.toFixed(1)}%;--i:${i}">
            <button type="button" data-step="${i}" aria-pressed="${i === last}" aria-label="${escape(`${step.title}, ${step.place}, ${dates(step.period)}`)}"></button>
            <span class="path-year">${escape(step.period.start.slice(0, 4))}</span>
            <b>${escape(step.place)}</b>
            <span class="path-title">${escape(step.title)}</span>
          </li>`).join('')}
      </ol>
    </div>
    <p class="path-detail" aria-live="polite">${detail(steps[last])}</p>
    <p class="path-key"><span class="path-study">${escape(tr('path.study'))}</span><span class="path-work">${escape(tr('path.work'))}</span></p>`;
}

/** Pressing a step shows its detail under the hill. */
export function wirePath(body, cv) {
  const steps = stepsOf(cv);
  const buttons = [...body.querySelectorAll('.path button')];
  const text = body.querySelector('.path-detail');
  buttons.forEach((button) => button.addEventListener('click', () => {
    buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    text.innerHTML = detail(steps[button.dataset.step]);
  }));
}
