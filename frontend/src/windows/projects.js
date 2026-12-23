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

export const UNIVERSITY = ['car_app', 'cucumber-lasalle-cantame', 'Practice_P1', 'Modelos_de_Desarrollo_Software'];

export const titleOf = (name, lang) => {
  const title = FEATURED[name]?.title;
  return (typeof title === 'object' ? title[lang] : title) ?? name;
};

export { picture };
