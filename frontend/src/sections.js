import { renderSkills } from './screens/skills.js';
import { renderQuests } from './screens/quests.js';
import { renderRepos } from './screens/repos.js';
import { renderActivity } from './screens/activity.js';
import { renderPosts } from './screens/posts.js';

// Sections still shown as the old screens. Each one leaves this list when its window is ready.
export const sections = [
  { id: 'skills', label: 'Skills', render: renderSkills },
  { id: 'quests', label: 'Quests', render: renderQuests },
  { id: 'repos', label: 'Repos', render: renderRepos },
  { id: 'activity', label: 'Activity', render: renderActivity },
  { id: 'posts', label: 'Posts', render: renderPosts },
];
