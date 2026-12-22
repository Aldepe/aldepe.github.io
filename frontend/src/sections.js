import { renderSkills } from './screens/skills.js';
import { renderQuests } from './screens/quests.js';
import { renderRepos } from './screens/repos.js';
import { renderPosts } from './screens/posts.js';

// Sections still shown as the old screens. Each one leaves this list when its window is ready.
export const sections = [
  { id: 'cv', label: 'CV', render: renderQuests },
  { id: 'tech', label: 'Technologies', render: renderSkills },
  { id: 'projects', label: 'Projects', render: renderRepos },
  { id: 'posts', label: 'LinkedIn', render: renderPosts },
];
