// Only the Latin subset: enough for English and Spanish.
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/vt323/latin-400.css';
import './styles/base.css';
import './styles/screens.css';
import { startApp } from './app.js';

startApp(document.getElementById('app'));
