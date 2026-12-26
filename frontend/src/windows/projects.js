// How each repository is shown in the Projects window. The text comes from the API;
// this only adds what the API does not know: the group, a nicer title, a live link and a picture.
const pictures = import.meta.glob('./assets/projects/*.webp', { eager: true, import: 'default' });
const picture = (name) => pictures[`./assets/projects/${name}.webp`];

export const FEATURED = {
  'aldepe.github.io': {},
  'workout-api': {},
  'workout-web': {},
  'workout-lab': {},
  'ALDEPE-VTT': { title: 'Aldepe VTT', live: 'https://aldepe.github.io/ALDEPE-VTT/' },
  'Archivo-Infernal': { title: 'Archivo Infernal' },
  'P-to-Calendario': { title: { en: 'Game night calendar', ca: 'Calendari de partides', es: 'Calendario de partidas' } },
  'Aldepe-Cards': { title: 'Aldepe Cards', live: 'https://aldepe.github.io/Aldepe-Cards/' },
  'alea-pokemon': {},
  'Habit-Tracker': {},
};

// Projects with private code. GitHub does not list them, so everything about them is here (ADR-0025).
// "after" is the repository they go behind.
export const PRIVATE = [
  {
    name: 'polleria',
    after: 'aldepe.github.io',
    title: { en: 'Poultry shop accounts', ca: 'Comptes de la polleria', es: 'Cuentas de la pollería' },
    description: {
      en: 'An app to help my parents with the accounts of their poultry shop. Each sale and expense is written down on a big keypad, from the computer or the phone, and the total of the day is always in sight. It has a Spring Boot API with hexagonal architecture, an Angular website and sign-in with a code from the phone.',
      ca: 'Una aplicació per ajudar els meus pares amb la comptabilitat de la seva polleria. Cada venda i cada despesa s\'apunta amb un teclat gran, des de l\'ordinador o el mòbil, i el total del dia sempre és a la vista. Té una API Spring Boot amb arquitectura hexagonal, una web en Angular i inici de sessió amb un codi del mòbil.',
      es: 'Una aplicación para ayudar a mis padres con la contabilidad de su pollería. Cada venta y cada gasto se apunta con un teclado grande, desde el ordenador o el móvil, y el total del día siempre está a la vista. Tiene una API Spring Boot con arquitectura hexagonal, una web en Angular e inicio de sesión con un código del móvil.',
    },
    tech: ['Java', 'Angular', 'PostgreSQL'],
  },
];

export const UNIVERSITY = ['car_app', 'cucumber-lasalle-cantame', 'Practice_P1', 'Modelos_de_Desarrollo_Software'];

export const titleOf = (name, lang) => {
  const title = FEATURED[name]?.title;
  return (typeof title === 'object' ? title[lang] : title) ?? name;
};

export { picture };
