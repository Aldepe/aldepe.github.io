import { load } from '../api.js';
import { escape } from '../ui/html.js';
import { segmentBar } from '../ui/bars.js';

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];

export async function renderSkills(level) {
  const [{ basics, skills }, languages] = await Promise.all([load('resume'), load('code/languages')]);

  level.innerHTML = `
    <div class="tree">
      <p class="tree-root">${escape(basics.name)}</p>
      <ul>
        ${skills.map((group, g) => branch(group, g)).join('')}
      </ul>
    </div>
    <h2 class="label">Public code on GitHub</h2>
    <p class="muted">Share of code in my public repositories. Most of the code I write at work is private.</p>
    <ul class="languages">
      ${languages.map((l, i) => `
        <li>
          <span>${escape(l.language)}</span>
          ${segmentBar(Math.max(1, Math.round(l.percent / 5)), 20, 1 + i * 0.15)}
          <span class="muted">${l.percent}%</span>
        </li>`).join('')}
    </ul>`;
}

function branch(group, index) {
  const rank = LEVELS.indexOf(group.level) + 1;
  const levelText = group.level ? group.level.toLowerCase() : '';
  return `
    <li class="branch" style="--delay:${index * 0.12}s">
      <p class="node">
        ${escape(group.name)}
        ${rank ? `<span class="pips" title="${levelText}">${segmentBar(rank, 4, 0.3 + index * 0.12)}<span class="level-name">${levelText}</span></span>` : ''}
      </p>
      <ul class="leaves">
        ${group.keywords.map((k) => `<li>${escape(k)}</li>`).join('')}
      </ul>
    </li>`;
}
