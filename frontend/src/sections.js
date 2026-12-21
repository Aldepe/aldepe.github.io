import { renderPlayer } from './screens/player.js';
import { renderSkills } from './screens/skills.js';
import { renderQuests } from './screens/quests.js';
import { renderRepos } from './screens/repos.js';
import { renderActivity } from './screens/activity.js';
import { renderPosts } from './screens/posts.js';

// Menu entries. The id is also the route: #/repos
export const sections = [
  { id: 'player', label: 'Player', render: renderPlayer },
  { id: 'skills', label: 'Skills', render: renderSkills },
  { id: 'quests', label: 'Quests', render: renderQuests },
  { id: 'repos', label: 'Repos', render: renderRepos },
  { id: 'activity', label: 'Activity', render: renderActivity },
  { id: 'posts', label: 'Posts', render: renderPosts },
];
