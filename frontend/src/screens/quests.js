import { load } from '../api.js';
import { escape, period } from '../ui/html.js';

export async function renderQuests(level) {
  const { work } = await load('resume');
  // The API sends the newest job first. The track reads left to right, oldest first.
  const quests = [...work].reverse();

  level.innerHTML = `
    <div class="track">
      <div class="track-line" aria-hidden="true"></div>
      <div class="walker robot" aria-hidden="true"></div>
      <ol class="stops">
        ${quests.map((q) => `
          <li>
            <button type="button" class="stop">
              <span class="stop-year">${escape(q.period.start.slice(0, 4))}</span>
              <span class="stop-name">${escape(q.company)}</span>
            </button>
          </li>`).join('')}
      </ol>
    </div>
    <div class="quest" aria-live="polite"></div>`;

  const buttons = [...level.querySelectorAll('.stop')];
  const walker = level.querySelector('.walker');
  const panel = level.querySelector('.quest');

  const open = (index) => {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    const stop = buttons[index].getBoundingClientRect();
    const track = level.querySelector('.track').getBoundingClientRect();
    // Across: the robot stands on top of the stop. Down (narrow screens): it waits to its left.
    const down = window.matchMedia('(max-width: 640px)').matches;
    const x = down ? stop.left - track.left - 25 : stop.left - track.left + stop.width / 2;
    const y = down ? stop.top - track.top + 14 : stop.top - track.top;
    walker.style.setProperty('--x', `${x}px`);
    walker.style.setProperty('--y', `${y}px`);
    panel.innerHTML = questPanel(quests[index]);
  };

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => open(index));
    button.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (step) {
        const next = (index + step + buttons.length) % buttons.length;
        buttons[next].focus();
        open(next);
        event.preventDefault();
      }
    });
  });

  // Start on the latest job.
  open(quests.length - 1);
}

function questPanel(quest) {
  const status = quest.period.current ? 'In progress' : 'Complete';
  return `
    <h2 class="quest-title">${escape(quest.company)} <span class="badge">${status}</span></h2>
    <p class="quest-role">${escape(quest.position)}</p>
    <p class="muted">${escape(quest.context ?? '')}${quest.context ? ' · ' : ''}${escape(period(quest.period))}</p>
    <ul class="list">
      ${quest.highlights.map((h, i) => `<li style="animation-delay:${i * 0.12}s">${escape(h)}</li>`).join('')}
    </ul>`;
}
