/** Demo trip LAX → The Line Hotel (Koreatown), ported from the prototype. */

import type { MealKey } from '@/features/meals/meals';
import { cuisineKeys } from '@/features/places/cuisines';
import type { Category, Place } from '@/features/places/types';
import type { LatLon } from '@/lib/geo';

import { makeRoute } from './route';

export const DEMO_CITY = 'Los Angeles';
export const DEMO_DESTINATION_ID = 'd17';
/** Cruise speed of the simulated car, in m/s (~49 km/h). */
export const DEMO_SPEED = 13.5;

const DEMO_POINTS: readonly LatLon[] = [
  [33.9447, -118.409],
  [33.9455, -118.404],
  [33.9456, -118.399],
  [33.9456, -118.3966],
  [33.9534, -118.3966],
  [33.96, -118.3966],
  [33.9601, -118.385],
  [33.9603, -118.3704],
  [33.97, -118.3704],
  [33.98, -118.3706],
  [33.989, -118.3708],
  [34.0, -118.3716],
  [34.01, -118.3735],
  [34.023, -118.376],
  [34.0345, -118.3768],
  [34.048, -118.3766],
  [34.056, -118.3765],
  [34.0628, -118.3765],
  [34.0627, -118.37],
  [34.0625, -118.3613],
  [34.0624, -118.3555],
  [34.0622, -118.3443],
  [34.062, -118.33],
  [34.0618, -118.318],
  [34.0617, -118.309],
  [34.0615, -118.3003],
];

const DEMO_STREETS: readonly (readonly [number, string])[] = [
  [0, 'World Way · LAX'],
  [3, 'Sepulveda Blvd'],
  [5, 'Manchester Blvd'],
  [7, 'La Cienega Blvd'],
  [17, 'Wilshire Blvd'],
];

export const DEMO_ROUTE = makeRoute(DEMO_POINTS, DEMO_STREETS);

interface DemoPoi {
  id: string;
  name: string;
  cat: Category;
  lat: number;
  lon: number;
  desc: string;
  meals?: MealKey[];
  price?: number;
  cuisine?: string;
  ck?: string[];
  tags?: string[];
  iconic?: boolean;
  kids?: boolean;
  wiki?: string;
}

const POIS: readonly DemoPoi[] = [
  {
    id: 'd1',
    name: 'LAX Theme Building',
    cat: 'attraction',
    lat: 33.944,
    lon: -118.4024,
    iconic: true,
    kids: true,
    wiki: 'en:Theme Building',
    desc: 'O prédio futurista de 1961 em forma de disco voador é o símbolo do aeroporto e um ícone da arquitetura "Googie" da era espacial.',
  },
  {
    id: 'd2',
    name: 'In-N-Out Burger (LAX)',
    cat: 'food',
    lat: 33.9533,
    lon: -118.3961,
    meals: ['lunch', 'dinner', 'late', 'snack'],
    price: 1,
    kids: true,
    cuisine: 'hambúrguer',
    ck: ['street_food'],
    wiki: 'en:In-N-Out Burger',
    desc: 'Clássico californiano. Esta unidade é famosa porque os aviões passam baixinho por cima — ótima foto. Peça o Double-Double "Animal Style".',
  },
  {
    id: 'd3',
    name: "Randy's Donuts",
    cat: 'cafe',
    lat: 33.9617,
    lon: -118.3708,
    meals: ['breakfast', 'snack', 'late'],
    price: 1,
    iconic: true,
    kids: true,
    cuisine: 'donuts',
    ck: ['cafe_padaria', 'doces'],
    wiki: "en:Randy's Donuts",
    desc: 'A rosquinha gigante no telhado, de 1953, é um ícone de LA que aparece em vários filmes. Funciona 24 horas.',
  },
  {
    id: 'd4',
    name: 'Kenneth Hahn State Recreation Area',
    cat: 'park',
    lat: 34.0101,
    lon: -118.3694,
    kids: true,
    tags: ['natureza'],
    wiki: 'en:Kenneth Hahn State Recreation Area',
    desc: 'Parque nas colinas de Baldwin Hills, com trilhas, lago e vista para o centro de LA e o letreiro de Hollywood.',
  },
  {
    id: 'd5',
    name: 'Baldwin Hills Scenic Overlook',
    cat: 'viewpoint',
    lat: 34.0172,
    lon: -118.3838,
    tags: ['natureza'],
    wiki: 'en:Baldwin Hills Scenic Overlook',
    desc: 'Mirante com uma escadaria de 282 degraus e vista 360° da cidade. Imperdível no pôr do sol.',
  },
  {
    id: 'd6',
    name: 'Beverly Center',
    cat: 'shopping',
    lat: 34.0754,
    lon: -118.377,
    price: 3,
    wiki: 'en:Beverly Center',
    desc: 'Shopping com marcas de luxo e lojas de departamento na divisa com Beverly Hills.',
  },
  {
    id: 'd7',
    name: 'Petersen Automotive Museum',
    cat: 'museum',
    lat: 34.0622,
    lon: -118.3613,
    kids: true,
    tags: ['carros', 'design'],
    wiki: 'en:Petersen Automotive Museum',
    desc: 'A fachada de fitas metálicas vermelhas abriga um dos maiores museus de carros do mundo, com o "Vault" de raridades e carros de cinema.',
  },
  {
    id: 'd8',
    name: 'Academy Museum of Motion Pictures',
    cat: 'museum',
    lat: 34.0638,
    lon: -118.3611,
    tags: ['cinema', 'arte'],
    wiki: 'en:Academy Museum of Motion Pictures',
    desc: 'O museu do Oscar: história do cinema, figurinos e a esfera de vidro de Renzo Piano com terraço panorâmico.',
  },
  {
    id: 'd9',
    name: 'LACMA – Los Angeles County Museum of Art',
    cat: 'museum',
    lat: 34.0639,
    lon: -118.359,
    iconic: true,
    tags: ['arte'],
    wiki: 'en:Los Angeles County Museum of Art',
    desc: 'O maior museu de arte do oeste dos EUA. Na entrada fica a "Urban Light", com 202 postes de rua antigos — linda ao anoitecer.',
  },
  {
    id: 'd10',
    name: 'La Brea Tar Pits',
    cat: 'museum',
    lat: 34.0636,
    lon: -118.3556,
    kids: true,
    tags: ['natureza', 'historia'],
    wiki: 'en:La Brea Tar Pits',
    desc: 'Poços de piche onde ainda se escavam fósseis da Era do Gelo: mamutes e tigres-dentes-de-sabre. As crianças adoram.',
  },
  {
    id: 'd11',
    name: 'République',
    cat: 'food',
    lat: 34.0634,
    lon: -118.344,
    meals: ['breakfast', 'lunch', 'dinner'],
    price: 3,
    cuisine: 'francesa / padaria',
    ck: ['francesa', 'cafe_padaria'],
    desc: 'Padaria e bistrô francês num prédio histórico de 1928. Famoso pelo café da manhã e pelos pães — a fila anda rápido.',
  },
  {
    id: 'd12',
    name: 'The Original Farmers Market',
    cat: 'food',
    lat: 34.0719,
    lon: -118.3604,
    meals: ['breakfast', 'lunch', 'snack'],
    price: 2,
    kids: true,
    cuisine: 'mercado / variada',
    ck: ['street_food', 'cafe_padaria', 'mexicana', 'brasileira'],
    wiki: 'en:Farmers Market (Los Angeles)',
    desc: "Mercado de 1934 com dezenas de bancas: panquecas no Du-par's, donuts no Bob's, comida mexicana, brasileira e muito mais.",
  },
  {
    id: 'd13',
    name: 'The Grove',
    cat: 'shopping',
    lat: 34.0722,
    lon: -118.3574,
    price: 3,
    kids: true,
    wiki: 'en:The Grove at Farmers Market',
    desc: 'Shopping a céu aberto com bondinho, fonte dançante e lojas como Apple e Nordstrom, colado ao Farmers Market.',
  },
  {
    id: 'd14',
    name: "Canter's Deli",
    cat: 'food',
    lat: 34.0786,
    lon: -118.3615,
    meals: ['breakfast', 'lunch', 'dinner', 'late'],
    price: 2,
    cuisine: 'delicatessen judaica',
    ck: ['street_food'],
    wiki: "en:Canter's",
    desc: 'Aberta desde 1931, famosa pelo sanduíche de pastrami e pela sopa matzo ball. Funciona 24h.',
  },
  {
    id: 'd15',
    name: "Pink's Hot Dogs",
    cat: 'food',
    lat: 34.0839,
    lon: -118.3441,
    meals: ['lunch', 'dinner', 'late'],
    price: 1,
    kids: true,
    cuisine: 'cachorro-quente',
    ck: ['street_food'],
    wiki: "en:Pink's Hot Dogs",
    desc: 'Barraquinha de cachorro-quente desde 1939, frequentada por celebridades.',
  },
  {
    id: 'd16',
    name: 'The Wiltern',
    cat: 'attraction',
    lat: 34.0623,
    lon: -118.3086,
    iconic: true,
    tags: ['arquitetura', 'musica'],
    wiki: 'en:Wiltern Theatre',
    desc: 'Teatro Art Déco de 1931 com fachada verde-azulada; hoje uma das casas de show mais charmosas da cidade.',
  },
  {
    id: 'd17',
    name: 'The Line Hotel',
    cat: 'hotel',
    lat: 34.0611,
    lon: -118.3001,
    price: 3,
    desc: 'Hotel de design no coração de Koreatown — o destino desta viagem.',
  },
  {
    id: 'd18',
    name: "Park's BBQ",
    cat: 'food',
    lat: 34.0548,
    lon: -118.2918,
    meals: ['dinner'],
    price: 3,
    cuisine: 'churrasco coreano',
    ck: ['coreana', 'churrasco'],
    desc: 'Um dos churrascos coreanos mais elogiados de LA, com carnes nobres grelhadas na mesa.',
  },
  {
    id: 'd19',
    name: 'Kang Ho-dong Baekjeong',
    cat: 'food',
    lat: 34.0635,
    lon: -118.2985,
    meals: ['dinner', 'late'],
    price: 2,
    cuisine: 'churrasco coreano',
    ck: ['coreana', 'churrasco'],
    desc: 'Churrasco coreano animado, com ovo e queijo cozinhando na borda da chapa.',
  },
  {
    id: 'd20',
    name: 'Sun Nong Dan',
    cat: 'food',
    lat: 34.0637,
    lon: -118.2996,
    meals: ['lunch', 'dinner', 'late'],
    price: 2,
    cuisine: 'coreana',
    ck: ['coreana'],
    desc: 'Ensopados coreanos — o galbi-jjim com queijo maçaricado é a estrela. Aberto até tarde.',
  },
  {
    id: 'd21',
    name: 'SoFi Stadium',
    cat: 'attraction',
    lat: 33.9535,
    lon: -118.3392,
    tags: ['esportes'],
    wiki: 'en:SoFi Stadium',
    desc: 'Estádio dos Rams e Chargers e sede de grandes shows; arquitetura impressionante com teto translúcido.',
  },
  {
    id: 'd22',
    name: 'Beverly Wilshire',
    cat: 'hotel',
    lat: 34.0675,
    lon: -118.4,
    price: 4,
    wiki: 'en:Beverly Wilshire Hotel',
    desc: 'Hotel clássico de luxo em Beverly Hills, cenário de "Uma Linda Mulher".',
  },
];

export const DEMO_PLACES: readonly Place[] = POIS.map((p) => ({
  id: p.id,
  source: 'demo',
  name: p.name,
  cat: p.cat,
  lat: p.lat,
  lon: p.lon,
  meals: p.meals ?? [],
  cuisines: p.ck ?? cuisineKeys(p.cuisine ?? ''),
  cuisineLabel: p.cuisine,
  price: p.price,
  wiki: p.wiki,
  tags: p.tags ?? [],
  diet: [],
  kids: p.kids ?? false,
  iconic: p.iconic ?? false,
  desc: p.desc,
}));

/** Clock presets of the demo bar: decimal hour and label. */
export const DEMO_HOURS: readonly (readonly [number, string])[] = [
  [8, '☕ 08:00'],
  [11.75, '🍝 11:45'],
  [15.5, '🥐 15:30'],
  [19.5, '🍷 19:30'],
];
