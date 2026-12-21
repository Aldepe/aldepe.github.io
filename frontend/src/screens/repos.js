import { load } from '../api.js';
import { escape, shortDate } from '../ui/html.js';

export async function renderRepos(level) {
  const repositories = await load('code/repositories');

  level.innerHTML = `
    <ul class="repos">
      ${repositories.map((r, i) => `
        <li class="repo" style="animation-delay:${i * 0.1}s">
          <h2><a href="${escape(r.url)}">${escape(r.name)}</a></h2>
          <p>${escape(r.description ?? '')}</p>
          <p class="muted">
            ${r.language ? `<span class="tag">${escape(r.language)}</span>` : ''}
            Stars ${r.stars} · Last push ${shortDate(r.lastPush)}
          </p>
        </li>`).join('')}
    </ul>`;
}
