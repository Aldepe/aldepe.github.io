// Texts of the intro in English, Catalan and Spanish. The language is the one
// saved by the visitor, else the browser's, else English.

export const LANGS = ['en', 'ca', 'es'];

// Hello in several languages: he greets each visitor with one of them.
export const GREETINGS = ['¡Hola!', 'Hello!', 'Bonjour!', 'Bon dia!', 'Ciao!', 'Olá!', 'Hallo!', 'Kaixo!', 'Hej!', 'Konnichiwa!'];
const SAVED = 'aldepe.lang';

function pick() {
  const saved = localStorage.getItem(SAVED);
  if (LANGS.includes(saved)) return saved;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = tag.slice(0, 2).toLowerCase();
    if (LANGS.includes(code)) return code;
  }
  return 'en';
}

export const lang = pick();

const TEXTS = {
  en: {
    'start.hint': 'Press Enter or tap the screen',
    'start.tip': 'Click the things on the desk · or him',
    'cv': 'Skip to the CV',
    'sound.on': 'Sound: on',
    'sound.off': 'Sound: off',
    'loading': 'Loading the character',
    'quotes': [
      'If you\'re from HR: yes, I work well in a team.',
      'Proactive, solution-driven, results-oriented. There, I said it.',
      'My biggest flaw? I find it hard to leave things half done.',
      'The full CV is on the desktop. Press START.',
      'Adaptable to change: I even changed my hoodie for the occasion.',
      'If you made it this far, I already like your hiring process.',
      'Where do I see myself in five years? Solving bigger problems than these.',
    ],
    'dragon.shoo': 'Bug! Off the keyboard.',
    'dragon.pet': 'Bug likes you!',
    'sudo': 'Nice try. You are not root here.',
    'stray': 'Press Enter, I do not bite.',
    'konami': 'Old school. Respect.',
    'shout.crit': 'CRITICAL!',
    'shout.fail': 'FUMBLE!',
    'shout.lives': '+30 LIVES',
    'words.coffee': ['coffee', 'java'],
    'tip.die': 'Roll the die',
    'tip.mug': 'Buy him a coffee',
    'tip.dragon': 'Pet Bug',
    'tip.window': 'Call the storm?',
    'tip.hero': 'Say hello',
    'boot.edition': 'v2.0 · CV edition',
    'boot.lines': ['Loading profile: Álvaro Delgado', 'Mounting /experience', 'Mounting /projects', 'Connecting to GitHub', 'Warming up the JVM', 'Starting the desktop'],
    'desk.console': 'Console',
    'desk.role': 'Backend engineer · Barcelona',
    'desk.hint': 'Open an icon to start',
    'desk.commit': 'New commit',
    'desk.start': 'Start',
    'poster': ['DRAGONS', '& DEPLOYS'],
    'chat.title': 'Team chat',
    'chat.name': 'Marta',
    'chat.lines': [[0, 'Morning! How is your day going?'], [1, 'Good, full of energy. You?'], [0, 'Great. See you at the daily?'], [1, 'Sure. Let\'s focus the day.'], [0, 'By the way, yesterday\'s bug...'], [1, 'Fixed! Already in production.']],
    'chat.nudge': 'Marta sent you a nudge: the daily is starting!',
    'chat.typing': 'Marta is typing...',
    'music.title': 'Music',
    'music.track': 'Lo-fi to focus',
    'music.artist': 'AldepeOS Radio',
    'podcast.title': 'Training',
    'podcast.show': 'Podcast: AI applied to software',
    'podcast.episode': 'Episode 12 · AI agents and good practice',
    'podcast.captions': ['AI does not replace good judgement: it multiplies it.', 'Teams that learn every week move faster.', 'Review, test, improve: with AI too.'],
  },
  ca: {
    'start.hint': 'Prem Enter o toca la pantalla',
    'start.tip': 'Fes clic a les coses de la taula · o a ell',
    'cv': 'Veure el CV directe',
    'sound.on': 'So: sí',
    'sound.off': 'So: no',
    'loading': 'Carregant el personatge',
    'quotes': [
      'Si vens de Recursos Humans: sí, sé treballar en equip.',
      'Proactiu, resolutiu i orientat a resultats. Ja està, ja ho he dit.',
      'El meu pitjor defecte? Que em costa deixar les coses a mitges.',
      'El CV complet és a l\'escriptori. Prem START.',
      'Adaptable al canvi: fins i tot m\'he canviat la dessuadora per l\'ocasió.',
      'Si has arribat fins aquí, el teu procés de selecció ja m\'agrada.',
      'On em veig d\'aquí a cinc anys? Resolent problemes més grans que aquests.',
    ],
    'dragon.shoo': 'Bug! Fora del teclat.',
    'dragon.pet': 'En Bug t\'ha agafat carinyo!',
    'sudo': 'Bon intent. Aquí no ets root.',
    'stray': 'Prem Enter, que no mossego.',
    'konami': 'Vella escola. Respecte.',
    'shout.crit': 'CRÍTIC!',
    'shout.fail': 'PIFIA!',
    'shout.lives': '+30 VIDES',
    'words.coffee': ['cafe', 'cafè', 'java'],
    'tip.die': 'Tirar el dau',
    'tip.mug': 'Convidar-lo a un cafè',
    'tip.dragon': 'Acariciar en Bug',
    'tip.window': 'I si crides la tempesta?',
    'tip.hero': 'Saludar',
    'boot.edition': 'v2.0 · edició currículum',
    'boot.lines': ['Carregant perfil: Álvaro Delgado', 'Muntant /experiencia', 'Muntant /projectes', 'Connectant amb GitHub', 'Escalfant la JVM', 'Arrencant l\'escriptori'],
    'desk.console': 'Consola',
    'desk.role': 'Enginyer backend · Barcelona',
    'desk.hint': 'Obre una icona per començar',
    'desk.commit': 'Nou commit',
    'desk.start': 'Inici',
    'poster': ['DRACS', 'I DEPLOYS'],
    'chat.title': 'Xat de l\'equip',
    'chat.name': 'Marta',
    'chat.lines': [[0, 'Bon dia! Com vas avui?'], [1, 'Bé, amb ganes. I tu?'], [0, 'Genial. Ens veiem a la daily?'], [1, 'Sí, som-hi. A enfocar el dia.'], [0, 'Per cert, l\'error d\'ahir...'], [1, 'Solucionat! Ja és a producció.']],
    'chat.nudge': 'La Marta t\'ha enviat un brunzit: comença la daily!',
    'chat.typing': 'La Marta està escrivint...',
    'music.title': 'Música',
    'music.track': 'Lo-fi per concentrar-se',
    'music.artist': 'Ràdio AldepeOS',
    'podcast.title': 'Formació',
    'podcast.show': 'Pòdcast: IA aplicada al desenvolupament',
    'podcast.episode': 'Episodi 12 · Agents d\'IA i bones pràctiques',
    'podcast.captions': ['La IA no substitueix el bon criteri: el multiplica.', 'Els equips que aprenen cada setmana van més de pressa.', 'Revisar, provar, millorar: també amb IA.'],
  },
  es: {
    'start.hint': 'Pulsa Enter o toca la pantalla',
    'start.tip': 'Haz clic en las cosas de la mesa · o en él',
    'cv': 'Ver CV directo',
    'sound.on': 'Sonido: sí',
    'sound.off': 'Sonido: no',
    'loading': 'Cargando al personaje',
    'quotes': [
      'Si vienes de Recursos Humanos: sí, sé trabajar en equipo.',
      'Proactivo, resolutivo y orientado a resultados. Ya está, ya lo he dicho.',
      '¿Mi mayor defecto? Que me cuesta dejar las cosas a medias.',
      'El CV completo está en el escritorio. Pulsa START.',
      'Adaptable al cambio: hasta me he cambiado de sudadera para la ocasión.',
      'Si has llegado hasta aquí, tu proceso de selección ya me gusta.',
      '¿Dónde me veo en cinco años? Resolviendo problemas más grandes que estos.',
    ],
    'dragon.shoo': '¡Bug! Fuera del teclado.',
    'dragon.pet': '¡Bug te ha cogido cariño!',
    'sudo': 'Buen intento. Aquí no eres root.',
    'stray': 'Pulsa Enter, que no muerdo.',
    'konami': 'Vieja escuela. Respeto.',
    'shout.crit': '¡CRÍTICO!',
    'shout.fail': '¡PIFIA!',
    'shout.lives': '+30 VIDAS',
    'words.coffee': ['cafe', 'café', 'java'],
    'tip.die': 'Tirar el dado',
    'tip.mug': 'Invitarle a un café',
    'tip.dragon': 'Acariciar a Bug',
    'tip.window': '¿Y si llamas a la tormenta?',
    'tip.hero': 'Saludar',
    'boot.edition': 'v2.0 · edición currículum',
    'boot.lines': ['Cargando perfil: Álvaro Delgado', 'Montando /experiencia', 'Montando /proyectos', 'Conectando con GitHub', 'Calentando la JVM', 'Arrancando el escritorio'],
    'desk.console': 'Consola',
    'desk.role': 'Ingeniero backend · Barcelona',
    'desk.hint': 'Abre un icono para empezar',
    'desk.commit': 'Nuevo commit',
    'desk.start': 'Inicio',
    'poster': ['DRAGONES', 'Y DEPLOYS'],
    'chat.title': 'Chat del equipo',
    'chat.name': 'Marta',
    'chat.lines': [[0, '¡Buenos días! ¿Qué tal vas hoy?'], [1, 'Bien, con ganas. ¿Y tú?'], [0, 'Genial. ¿Nos vemos en la daily?'], [1, 'Sí, venga. A enfocar el día.'], [0, 'Por cierto, el fallo de ayer...'], [1, '¡Solucionado! Ya está en producción.']],
    'chat.nudge': '¡Marta te ha enviado un zumbido: empieza la daily!',
    'chat.typing': 'Marta está escribiendo...',
    'music.title': 'Música',
    'music.track': 'Lo-fi para concentrarse',
    'music.artist': 'Radio AldepeOS',
    'podcast.title': 'Formación',
    'podcast.show': 'Podcast: IA aplicada al desarrollo',
    'podcast.episode': 'Episodio 12 · Agentes de IA y buenas prácticas',
    'podcast.captions': ['La IA no sustituye al buen criterio: lo multiplica.', 'Los equipos que aprenden cada semana van más rápido.', 'Revisar, probar, mejorar: también con IA.'],
  },
};

/** The text for key in the visitor's language. {name} parts are filled from vars. */
export function t(key, vars = {}) {
  const text = TEXTS[lang][key] ?? TEXTS.en[key] ?? key;
  if (typeof text !== 'string') return text;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}
