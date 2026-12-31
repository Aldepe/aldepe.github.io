// Texts written for the site itself, in English, Catalan and Spanish: the longer
// About me, what I'm looking for (ADR-0018) and the recommendations.
import { lang } from '../intro/i18n.js';

export const CONTENT = {
  en: {
    about: [
      "Hi, I'm Álvaro. I'm a computer engineer: I studied Computer Engineering at La Salle Barcelona and then did a master's in Software Development and Architecture there.",
      "Since 2023 I have been building software for banks, on projects for CaixaBank and Unicaja. It is a demanding place to work: things have to work all the time, and when something breaks you have to find out why, fast.",
      'What sets me apart is that I enjoy working with the business side. I sit down with the people who will use what I build, understand what they really need and turn it into something that works. On my last project I was the main technical contact with the client: I gathered what they asked for, shaped it and saw it through to the end.',
      'I like to own things from start to finish, to learn quickly and to leave the work better than I found it.',
    ],
    // What I am like, each with something that shows it.
    traits: [
      ['summit', 'Perseverance', "I did my master's while working. If something does not work the first time, I keep going until it does."],
      ['bulb', 'Imagination', "In my free time I invent things: a virtual tabletop to play D&D with my friends, an app for my parents' poultry shop or this website."],
      ['compass', 'Curiosity', 'I like to know how everything works. That is why there is Java, Angular, Python and Flutter in my projects.'],
    ],
    looking: {
      lead: 'I am looking for my next team. If you think I could fit in yours, let\'s talk.',
      available: 'Available now',
      roles: ['Java backend', 'BPM / IBM BAW', 'Open to other development roles'],
      modes: ['Remote', 'Hybrid', 'On site'],
      places: ['Barcelona', 'Anywhere in Spain', 'Abroad', 'Happy to relocate'],
    },
    recs: {
      from: { es: 'Translated from Spanish.' },
      letter: 'Read the full letter (PDF, in Spanish)',
      linkedin: 'See it on LinkedIn',
    },
  },
  ca: {
    about: [
      "Hola, sóc l'Álvaro. Sóc enginyer informàtic: vaig estudiar Enginyeria Informàtica a La Salle Barcelona i després hi vaig fer el màster en Desenvolupament i Arquitectura de Programari.",
      "Des del 2023 faig programari per a bancs, en projectes per a CaixaBank i Unicaja. És un entorn exigent: les coses han de funcionar sempre, i quan alguna cosa falla cal trobar-ne ràpidament el perquè.",
      "El que més em defineix és que m'agrada treballar amb la part de negoci. M'assec amb les persones que faran servir el que construeixo, entenc què necessiten de debò i ho converteixo en alguna cosa que funciona. En el meu últim projecte vaig ser el contacte tècnic principal amb el client: recollia el que demanaven, ho concretava i ho portava fins al final.",
      "M'agrada fer-me càrrec de les coses de principi a fi, aprendre amb rapidesa i deixar la feina millor de com me la vaig trobar.",
    ],
    traits: [
      ['summit', 'Perseverança', 'Vaig fer el màster mentre treballava. Si alguna cosa no surt a la primera, continuo fins a trobar la solució.'],
      ['bulb', 'Imaginació', 'En el meu temps lliure invento coses: una taula de rol per als meus amics, una app per a la polleria dels meus pares o aquesta web.'],
      ['compass', 'Curiositat', "M'agrada saber com funciona tot. Per això als meus projectes hi ha Java, Angular, Python i Flutter."],
    ],
    looking: {
      lead: 'Busco el meu proper equip. Si creus que puc encaixar en el teu, en parlem.',
      available: 'Disponible ara',
      roles: ['Backend Java', 'BPM / IBM BAW', 'Obert a altres llocs de desenvolupament'],
      modes: ['Remot', 'Híbrid', 'Presencial'],
      places: ['Barcelona', 'Tot Espanya', "A l'estranger", 'Disposat a canviar de ciutat'],
    },
    recs: {
      from: { es: 'Traduït del castellà.', en: 'Traduït de l\'anglès.' },
      letter: 'Llegeix la carta completa (PDF, en castellà)',
      linkedin: 'Veure-ho a LinkedIn',
    },
  },
  es: {
    about: [
      'Hola, soy Álvaro. Soy ingeniero informático: estudié Ingeniería Informática en La Salle Barcelona y después hice allí el máster en Desarrollo y Arquitectura de Software.',
      'Desde 2023 hago software para bancos, en proyectos para CaixaBank y Unicaja. Es un entorno exigente: las cosas tienen que funcionar siempre, y cuando algo falla hay que encontrar rápidamente el porqué.',
      'Lo que más me define es que me gusta trabajar con la parte de negocio. Me siento con las personas que van a usar lo que construyo, entiendo qué necesitan de verdad y lo convierto en algo que funciona. En mi último proyecto fui el contacto técnico principal con el cliente: recogía lo que pedían, lo aterrizaba y lo llevaba hasta el final.',
      'Me gusta hacerme cargo de las cosas de principio a fin, aprender con rapidez y dejar el trabajo mejor de lo que me lo encontré.',
    ],
    traits: [
      ['summit', 'Perseverancia', 'Hice el máster mientras trabajaba. Si algo no sale a la primera, sigo hasta dar con la solución.'],
      ['bulb', 'Imaginación', 'En mi tiempo libre invento cosas: una mesa de rol para mis amigos, una app para la pollería de mis padres o esta web.'],
      ['compass', 'Curiosidad', 'Me gusta saber cómo funciona todo. Por eso en mis proyectos hay Java, Angular, Python y Flutter.'],
    ],
    looking: {
      lead: 'Busco mi próximo equipo. Si crees que puedo encajar en el tuyo, hablemos.',
      available: 'Disponible ya',
      roles: ['Backend Java', 'BPM / IBM BAW', 'Abierto a otros puestos de desarrollo'],
      modes: ['Remoto', 'Híbrido', 'Presencial'],
      places: ['Barcelona', 'Toda España', 'Extranjero', 'Dispuesto a cambiar de ciudad'],
    },
    recs: {
      from: { en: 'Traducido del inglés.' },
      letter: 'Leer la carta completa (PDF)',
      linkedin: 'Verlo en LinkedIn',
    },
  },
};

// The quotes keep the original words; the other languages are my translation.
const SALVADOR = {
  en: [
    'A technical ability, speed of learning and professional maturity above what you would expect for his level of experience.',
    'I would especially highlight his ability to understand functional and client needs, turn them into workable technical solutions and adapt quickly to the project\'s priorities.',
    'I am convinced he will be a very valuable addition to any team.',
  ],
  ca: [
    'Una capacitat tècnica, rapidesa d\'aprenentatge i maduresa professional superiors a les esperables per al seu nivell d\'experiència.',
    'Destacaria especialment la seva capacitat per comprendre les necessitats funcionals i del client, traduir-les en solucions tècniques viables i adaptar-se amb agilitat a les prioritats del projecte.',
    'Estic convençut que serà una incorporació de gran valor per a qualsevol equip.',
  ],
  es: [
    'Una capacidad técnica, rapidez de aprendizaje y madurez profesional superiores a las esperables para su nivel de experiencia.',
    'Destacaría especialmente su capacidad para comprender las necesidades funcionales y del cliente, traducirlas en soluciones técnicas viables y adaptarse con agilidad a las prioridades del proyecto.',
    'Estoy convencido de que será una incorporación de gran valor para cualquier equipo.',
  ],
};

const ALAN = {
  en: ['Alvaro has been my student and, also, he has done the final degree thesis about Internet of Things. He is brilliant and he is willing to learn new concepts and technologies'],
  ca: ['L\'Álvaro ha estat alumne meu i, a més, ha fet el treball de fi de grau sobre Internet de les Coses. És brillant i té ganes d\'aprendre conceptes i tecnologies noves.'],
  es: ['Álvaro ha sido alumno mío y, además, ha hecho el trabajo de fin de grado sobre Internet de las Cosas. Es brillante y tiene ganas de aprender conceptos y tecnologías nuevas.'],
};

export const RECOMMENDATIONS = [
  {
    name: 'Salvador Cobrero Jiménez',
    role: { en: 'Delivery Manager Spain', ca: 'Delivery Manager Spain', es: 'Delivery Manager Spain' },
    company: 'BABEL',
    date: '2026-12',
    original: 'es',
    quotes: SALVADOR,
    letter: 'docs/recomendacion-salvador-cobrero.pdf',
  },
  {
    name: 'Alan Briones Delgado',
    role: {
      en: 'My lecturer, and my supervisor when I was a teaching assistant',
      ca: 'El meu professor, i el meu supervisor quan vaig ser assistent de docència',
      es: 'Mi profesor, y mi supervisor cuando fui asistente de docencia',
    },
    company: 'La Salle BCN',
    date: '2023-05',
    original: 'en',
    quotes: ALAN,
    linkedin: 'https://www.linkedin.com/in/%C3%A1lvaro-delgado-p%C3%A9rez/details/recommendations/',
  },
];

export const content = CONTENT[lang];
