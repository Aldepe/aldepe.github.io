import { renderPlayer } from './screens/player.js';
import { renderSkills } from './screens/skills.js';
import { renderQuests } from './screens/quests.js';

// Menu entries. The id is also the route: #/repos
export const sections = [
  { id: 'player', label: 'Player', render: renderPlayer },
  { id: 'skills', label: 'Skills', render: renderSkills },
  { id: 'quests', label: 'Quests', render: renderQuests },
  { id: 'repos', label: 'Repos' },
  { id: 'activity', label: 'Activity' },
  { id: 'posts', label: 'Posts' },
];
