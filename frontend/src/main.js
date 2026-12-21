// Only the Latin subset: enough for English and Spanish.
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/vt323/latin-400.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/robot.css';
import './styles/effects.css';
import './styles/player.css';
import './styles/skills.css';
import './styles/quests.css';
import './styles/activity.css';
import { addBackdrop } from './effects/backdrop.js';
import { addCrt } from './effects/crt.js';
import { boot } from './effects/boot.js';
import { startApp } from './app.js';

addBackdrop();
addCrt();
startApp(document.getElementById('app'));
boot();
