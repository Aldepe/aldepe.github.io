import { renderPlayer } from './screens/player.js';
import { renderSkills } from './screens/skills.js';

// Menu entries. The id is also the route: #/repos
export const sections = [
  { id: 'player', label: 'Player', render: renderPlayer },
  { id: 'skills', label: 'Skills', render: renderSkills },
  { id: 'quests', label: 'Quests' },
  { id: 'repos', label: 'Repos' },
  { id: 'activity', label: 'Activity' },
  { id: 'posts', label: 'Posts' },
];
