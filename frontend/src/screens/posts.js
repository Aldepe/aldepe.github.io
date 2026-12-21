import { load } from '../api.js';
import { escape, shortDate } from '../ui/html.js';

export async function renderPosts(level) {
  const posts = await load('posts');

  if (posts.length === 0) {
    level.innerHTML = '<p>No posts yet.</p><p class="muted blink">Insert coin and come back later</p>';
    return;
  }

  level.innerHTML = `
    <ul class="repos">
      ${posts.map((p, i) => `
        <li class="repo" style="animation-delay:${i * 0.1}s">
          <p class="muted">${shortDate(p.publishedAt)}</p>
          <p>${escape(p.excerpt)}</p>
          <p><a href="${escape(p.url)}">Read on LinkedIn</a></p>
        </li>`).join('')}
    </ul>`;
}
