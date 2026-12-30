// Усі типи знаків: розміри, кольори, розкладка символів і правила введення.
// Кольори виміряно на фото справжніх знаків і звірено з межами додатка 9 до наказу МВС № 166.
//
// Поля типу (розміри в мм, координати від лівого верхнього кута):
//
//   name               назва у списку
//   vehicle            car, moto або moped
//   size               [ширина, висота]
//   background, ink    колір поля; колір символів і рамки
//   inset, borderWidth відступ рамки від краю та її товщина
//   frameRadius        радіус рамки, якщо не стандартний
//   embossedRim        рамку лише витиснуто, без фарби
//   cutCorner          зрізані нижні кути: [висота, де починається зріз, його ширина]
//   strokeRounding     радіус заокруглення кінців ліній на старих знаках
//   steel              сталевий знак, на ньому буває іржа
//   holes              отвори під кріплення, якщо не за ДСТУ 3650:2012
//
//   band, bandColor    синя смуга ліворуч
//   coatOfArms         герб на смузі замість прапора, coatPosition — його місце
//   euroBand, stars    смуга ЄС і коло зірок на ній
//   old, oldBand       блакитно-жовта смуга 2004–2015 років
//   flag               окремий прапор: [x, y, ширина, висота]
//   flagBlue, flagBorder  колір блакитної половини прапора; товщина білої облямівки
//   flagYellow         колір жовтої половини прапора чи смуги, якщо не стандартний
//   emblem             функція, що повертає емблему служби та її місце
//
//   fields             які поля показує форма
//   layout             функція: дані форми → рядки символів
//   digits             скільки цифр у номері (зазвичай 4)
//   letters            дозволені літери серії
//   seriesByRegion     серії до 2004 року, порядок як у REGIONS
//   seriesPattern      дозволені серії, hint — підказка під полем
//   seriesList         готовий список серій замість поля
//   newSeriesPattern   серії, обов'язкові для нових кодів регіонів
//   defaultSeries      серія, яку ставимо замість недозволеної
//   firstLetters       перші літери для випадкового номера
//   needsRegionNumber  потрібен регіон із цифровим кодом
//   symbols            варіанти символу ліворуч: [значення, назва]
//   allowsFeFont       можна вибрати німецький шрифт
//   allowsVanityFont   можна вибрати іменний шрифт

import { OLD_SERIES_LETTERS, SHARED_LETTERS, normalize } from './alphabet.js';
import * as series from './old-series.js';
import { FE_SCHRIFT } from './fe-schrift.js';
import { findGlyph } from '../render/fonts.js';

const WHITE = '#f1f2f3';
const BLACK = '#131215';
const RED = '#d8302c';
const GREEN = '#2f5f3a';
const YELLOW = '#efbd0a';
const OLIVE = '#85962e';
const MILITARY_BLACK = '#0b0b0d';
const POLICE_BLUE = '#1683c0';
const MILITIA_BLUE = '#2b95cb';
const MILITIA_NAVY = '#0b56c0';
const POLICE_NAVY = '#12329a';
const PALE_YELLOW = '#ddd78f';
const YELLOW_1946 = '#f3c30c';
const BLACK_1959 = '#151416';
const WHITE_1959 = '#eceded';

/** Рядок символів: центри по горизонталі, верх, висота і шрифт із render/fonts.js. */
const row = (text, centers, top, height, font) => ({ text, centers, top, height, font });

/** 1234 → 12-34 */
const withDash = (number, position = 2) => `${number.slice(0, position)}-${number.slice(position)}`;

/* ==================== Сучасні знаки, з 2015 ==================== */

const CAR = {
  vehicle: 'car',
  size: [520, 112],
  inset: 4.4,
  borderWidth: 3.4,
  band: { width: 48, height: 112, flag: [13, 20, 30, 20], label: { x: 28, top: 71, height: 20 } },
};

const SQUARE = {
  ...CAR,
  size: [300, 150],
  inset: 3.5,
  band: { width: 50, height: 75, flag: [12, 15, 30, 20], label: { x: 27, top: 45, height: 20 } },
};

const MOTO = {
  vehicle: 'moto',
  size: [220, 174],
  inset: 4.4,
  borderWidth: 3.4,
  band: { width: 48, height: 87, flag: [13, 20, 30, 20], label: { x: 28, top: 57, height: 20 } },
};

const MOPED = {
  vehicle: 'moped',
  size: [140, 114],
  inset: 1.8,
  borderWidth: 2.4,
  band: { width: 27, height: 57, flag: [6.5, 12, 17, 12], label: { x: 15.6, top: 35.5, height: 13 } },
};

const BLACK_ON_WHITE = { background: WHITE, ink: BLACK };
const GREEN_ON_WHITE = { background: WHITE, ink: GREEN };
const WHITE_ON_RED = { background: RED, ink: WHITE };
const MILITARY = { background: MILITARY_BLACK, ink: WHITE, band: null, inset: 0.9, borderWidth: 4.6 };

const CIVIL_FIELDS = ['region', 'code', 'number', 'series'];
const TRANSIT_FIELDS = ['region', 'number', 'series'];
const DEALER_FIELDS = ['dealer', 'number', 'series'];

const SHARED_PAIR = `[${SHARED_LETTERS}]{2}`;

const HINT_TRAILER = 'Для причепів серія починається з X, F або C, наприклад XF';
const HINT_ELECTRIC = 'Перша літера Y, Z, U або Q';

const TRAILER_SERIES = {
  seriesPattern: new RegExp(`^(${SHARED_PAIR}|X[FGJLNRSUVYZ]|F[FGJLNRSUVYZ]|C[FGJLNRSUY])$`),
  hint: HINT_TRAILER,
};

const ELECTRIC_SERIES = {
  seriesPattern: /^(U[A-PR-UXY]|Q[A-UXY]|[ZY][A-PR-VX-Z])$/,
  defaultSeries: 'ZE',
  firstLetters: 'YZUQ',
  hint: HINT_ELECTRIC,
};

const TAXI_SERIES = 'AD AF AG AJ AL AN AR AS AU AV BD BF TD TF TG TJ TL TN TR TS'.split(' ');
const ELECTRIC_TAXI_SERIES = 'AY AZ BG BJ BL BN BQ BR TU TV TY TZ'.split(' ');

/* FE-Schrift має інші ширини, тому на довгих знаках у нього свої центри */
const layoutLong = (d) => [
  row(d.code, d.feFont ? [87, 140] : [82.5, 140], 21, 70, 'large'),
  row(d.number, d.feFont ? [205, 255, 305, 355] : [206, 252, 298, 344], 21, 70, 'large'),
  row(d.series, d.feFont ? [420, 473] : [411, 469], 21, 70, 'large'),
];

const layoutSquare = (d) => [
  row(d.code, [91, 127.5], 17, 40, 'small'),
  row(d.series, [216.5, 252.5], 17, 40, 'small'),
  row(d.number, [103.5, 149.5, 195, 238.5], 74.5, 58, 'medium'),
];

const layoutMoto = (d) => [
  row(d.code, [109, 145], 17.5, 40, 'small'),
  row(d.number, [78, 110.5, 142.5, 175], 67, 40, 'small'),
  row(d.series, [109, 145], 116.5, 40, 'small'),
];

const layoutMoped = (topRow, d) => [
  row(topRow, [44, 68.5, 95, 120.5], 20, 30, 'small'),
  row(d.number, [45.5, 69, 92, 114.5], 64, 30, 'small'),
];

const layoutTransit = (d) => [
  row(d.regionNumber, [77, 113], 41, 50, 'small'),
  row(d.series, [182, 245], 21, 70, 'large'),
  row(d.number, [322, 373, 424, 473], 21, 70, 'large'),
];

const layoutMotoTransit = (d) => [
  row(d.regionNumber, [116.5, 141], 21, 30, 'small'),
  row(d.number, [81, 112.5, 144.5, 176.5], 63, 40, 'small'),
  row(d.series, [111.5, 147.5], 114, 40, 'small'),
];

const glyphWidth = (char, font, feFont) => {
  if (char === ' ') return 22;
  return ((feFont && FE_SCHRIFT[char]) || findGlyph(font, char))?.width || 0;
};

/** Напис іменного знака: пропорційний набір по центру вільного поля; довгий зменшуємо. */
function layoutFreeText({ text, feFont, vanityFont }, center = 278, maxWidth = 434) {
  const font = feFont || vanityFont ? 'vanity' : 'largeFull';
  const widths = [...text].map((char) => glyphWidth(char, font, feFont));
  const lettersWidth = widths.reduce((sum, width) => sum + width, 0);
  const gap = Math.max(7, Math.min(12, (maxWidth - lettersWidth) / Math.max(1, widths.length - 1)));
  const totalWidth = widths.reduce((sum, width) => sum + width + gap, -gap);
  const scale = Math.min(1, maxWidth / Math.max(totalWidth, 1));

  let x = center - (totalWidth * scale) / 2;
  const centers = widths.map((width) => {
    const middle = x + (width * scale) / 2;
    x += (width + gap) * scale;
    return middle;
  });
  return [row(text, centers, 21 + (70 * (1 - scale)) / 2, 70 * scale, font)];
}

const MODERN_TYPES = {
  std: {
    ...CAR,
    ...BLACK_ON_WHITE,
    ...TRAILER_SERIES,
    name: 'Звичайний',
    fields: CIVIL_FIELDS,
    allowsFeFont: true,
    layout: layoutLong,
  },
  square: {
    ...SQUARE,
    ...BLACK_ON_WHITE,
    name: 'Американський формат',
    fields: CIVIL_FIELDS,
    allowsFeFont: true,
    layout: layoutSquare,
  },
  ev: {
    ...CAR,
    ...GREEN_ON_WHITE,
    ...ELECTRIC_SERIES,
    name: 'Електромобіль',
    fields: CIVIL_FIELDS,
    allowsFeFont: true,
    layout: layoutLong,
  },
  sqev: {
    ...SQUARE,
    ...GREEN_ON_WHITE,
    ...ELECTRIC_SERIES,
    name: 'Електромобіль, американський формат',
    fields: CIVIL_FIELDS,
    allowsFeFont: true,
    layout: layoutSquare,
  },
  taxi: {
    ...CAR,
    background: YELLOW,
    ink: BLACK,
    name: 'Таксі та автобуси',
    fields: ['region', 'code', 'number', 'seriesSelect'],
    seriesList: TAXI_SERIES,
    layout: layoutLong,
  },
  etaxi: {
    ...CAR,
    background: YELLOW,
    ink: GREEN,
    name: 'Електротаксі та електробуси',
    fields: ['region', 'code', 'number', 'seriesSelect'],
    seriesList: ELECTRIC_TAXI_SERIES,
    layout: layoutLong,
  },

  mstd: {
    ...MOTO,
    ...BLACK_ON_WHITE,
    name: 'Звичайний',
    fields: CIVIL_FIELDS,
    seriesPattern: new RegExp(`^(${SHARED_PAIR}|[JL][A-PR-VX-Z])$`),
    newSeriesPattern: /^[JL]/,
    defaultSeries: 'LA',
    firstLetters: 'JL',
    hint: 'Нові серії починаються з J або L',
    layout: layoutMoto,
  },
  mev: {
    ...MOTO,
    ...GREEN_ON_WHITE,
    name: 'Електромотоцикл',
    fields: CIVIL_FIELDS,
    seriesPattern: /^[RS][A-PR-VX-Z]$/,
    defaultSeries: 'SA',
    firstLetters: 'RS',
    hint: 'Перша літера R або S',
    layout: layoutMoto,
  },

  pstd: {
    ...MOPED,
    ...BLACK_ON_WHITE,
    name: 'Звичайний',
    fields: CIVIL_FIELDS,
    seriesPattern: new RegExp(`^(${SHARED_PAIR}|[DG][A-PR-VX-Z]|O[DFGJLNQRSUY])$`),
    newSeriesPattern: /^([DG]|O[DFGJLNQRSUY])/,
    defaultSeries: 'DA',
    firstLetters: 'DG',
    hint: 'Нові серії починаються з D, G або O',
    layout: (d) => layoutMoped(d.code + d.series, d),
  },
  pev: {
    ...MOPED,
    ...GREEN_ON_WHITE,
    name: 'Електромопед',
    fields: CIVIL_FIELDS,
    seriesPattern: /^(N[A-PR-UXY]|V[A-PR-VX-Z]|F[ABCDEHIKMOPT]|H[DFGJLNQRSUY]|[KM][DFGJLNQRSUY])$/,
    defaultSeries: 'VA',
    firstLetters: 'NV',
    hint: 'Перша літера N, V, F, H, K або M',
    layout: (d) => layoutMoped(d.code + d.series, d),
  },
};

const TRANSIT_TYPES = {
  temp: {
    ...CAR,
    ...WHITE_ON_RED,
    name: 'Разові поїздки',
    fields: TRANSIT_FIELDS,
    needsRegionNumber: true,
    layout: layoutTransit,
  },
  deal: { ...CAR, ...WHITE_ON_RED, name: 'Від автосалону', fields: DEALER_FIELDS, layout: layoutTransit },
  mtemp: {
    ...MOTO,
    ...WHITE_ON_RED,
    name: 'Разові поїздки',
    fields: TRANSIT_FIELDS,
    needsRegionNumber: true,
    layout: layoutMotoTransit,
  },
  mdeal: {
    ...MOTO,
    ...WHITE_ON_RED,
    name: 'Від автосалону',
    fields: DEALER_FIELDS,
    layout: layoutMotoTransit,
  },
  ptemp: {
    ...MOPED,
    ...WHITE_ON_RED,
    name: 'Разові поїздки',
    fields: TRANSIT_FIELDS,
    needsRegionNumber: true,
    layout: (d) => layoutMoped(d.regionNumber + d.series, d),
  },
  pdeal: {
    ...MOPED,
    ...WHITE_ON_RED,
    name: 'Від автосалону',
    fields: DEALER_FIELDS,
    layout: (d) => layoutMoped(d.regionNumber + d.series, d),
  },
};

const DIPLOMATIC_TYPES = {
  dip: {
    ...CAR,
    background: OLIVE,
    ink: WHITE,
    name: 'Новий, з 2026',
    fields: ['status', 'country', 'number'],
    digits: 3,
    layout: (d) => {
      const statusCenters = d.feFont ? [81, 134] : [79, 139];
      return [
        row(d.status, d.status.length > 1 ? statusCenters : [112], 21, 70, 'large'),
        row(d.country, d.feFont ? [196, 246, 296] : [211, 256.5, 302], 21, 70, 'large'),
        row(d.number, d.feFont ? [376, 426, 476] : [376, 422.5, 469], 21, 70, 'large'),
      ];
    },
  },
  dipo: {
    ...CAR,
    ...BLACK_ON_WHITE,
    band: null,
    name: 'Старий, до 2026',
    fields: ['country', 'number'],
    digits: 3,
    layout: (d) => [
      row('DP', d.feFont ? [72, 125] : [67, 130], 21, 70, 'large'),
      row(d.country, d.feFont ? [193, 243, 293] : [202, 249, 296], 21, 70, 'large'),
      row(d.number, d.feFont ? [361, 411, 461] : [360, 407, 454], 21, 70, 'large'),
    ],
  },
  dipsq: {
    ...MOTO,
    background: OLIVE,
    ink: WHITE,
    name: 'Дипломатичний, з 2026',
    fields: ['status', 'country', 'number'],
    digits: 3,
    layout: (d) => [
      row(d.status, d.status.length > 1 ? [108, 143.5] : [126], 17, 40, 'small'),
      row(d.country, [96, 125, 154], 67, 40, 'small'),
      row(d.number, [96, 125, 154], 116.5, 40, 'small'),
    ],
  },
};

const SERVICE_TYPES = {
  pol: {
    ...CAR,
    background: POLICE_BLUE,
    ink: WHITE,
    band: { width: 57, height: 112 },
    bandColor: POLICE_NAVY,
    coatOfArms: true,
    coatPosition: { x: 33.5, y: 32, height: 30 },
    name: 'Національна поліція',
    fields: ['region', 'number'],
    needsRegionNumber: true,
    allowsFeFont: true,
    emblem: () => ({ name: 'P', x: 147, y: 56, size: 76 }),
    layout: (d) => [
      row(d.regionNumber, [24, 43], 65, 30, 'small'),
      row(d.number, [264.5, 320, 375.5, 433], 18, 76, 'medium'),
    ],
  },
  dept: {
    ...CAR,
    ...BLACK_ON_WHITE,
    name: 'ДСНС, ДПСУ, НГУ, СБУ, УДО',
    fields: ['service', 'region', 'code', 'number'],
    digits: 3,
    needsRegionNumber: true,
    allowsFeFont: true,
    emblem: (d) => ({ name: d.service, x: 465, y: 56, size: 70 }),
    layout: (d) => [
      row(d.code, [82.7, 140], 21, 70, 'large'),
      row(d.number, [212, 261, 314], 21, 70, 'large'),
      row(d.service, [386], 21, 70, 'large'),
    ],
  },
  mil: {
    ...CAR,
    ...MILITARY,
    name: 'Збройні Сили України',
    fields: ['number', 'military'],
    layout: (d) => [
      row(d.number, [76, 126, 177, 229], 18, 76, 'medium'),
      row(d.military, [382, 448], 18, 76, 'medium'),
    ],
  },
  polsq: {
    ...MOTO,
    background: POLICE_BLUE,
    ink: WHITE,
    band: { width: 48, height: 87 },
    bandColor: POLICE_NAVY,
    coatOfArms: true,
    coatPosition: { x: 27.5, y: 27.5, height: 25 },
    name: 'Національна поліція',
    fields: ['region', 'number'],
    needsRegionNumber: true,
    allowsFeFont: true,
    emblem: () => ({ name: 'P', x: 130, y: 47.5, size: 65 }),
    layout: (d) => [
      row(d.regionNumber, [19.5, 35.5], 52, 25, 'small'),
      row(d.number, [70, 108, 147.5, 186], 95, 50, 'medium'),
    ],
  },
  deptsq: {
    ...MOTO,
    ...BLACK_ON_WHITE,
    name: 'ДСНС, ДПСУ, НГУ, СБУ, УДО',
    fields: ['service', 'region', 'code', 'number'],
    digits: 3,
    needsRegionNumber: true,
    allowsFeFont: true,
    emblem: (d) => ({ name: d.service, x: 148, y: 136.5, size: 40 }),
    layout: (d) => [
      row(d.code, [110, 148], 17.5, 40, 'small'),
      row(d.number, [98, 129, 160], 67, 40, 'small'),
      row(d.service, [104], 116.5, 40, 'small'),
    ],
  },
  mmil: {
    ...MOTO,
    ...MILITARY,
    holes: [[110, 15], [25, 95], [195, 95]],
    name: 'Збройні Сили України',
    fields: ['number', 'military'],
    layout: (d) => [
      row(d.number, [45.4, 86.8, 129, 174.4], 23, 58, 'medium'),
      row(d.military, [89, 136.5], 100.5, 58, 'medium'),
    ],
  },
};

/** Таких знаків в Україні немає, їх придумано для ігор. */
const EURO_TYPES = {
  euro: {
    ...CAR,
    ...BLACK_ON_WHITE,
    ...TRAILER_SERIES,
    euroBand: true,
    name: 'Звичайний',
    fields: CIVIL_FIELDS,
    allowsFeFont: true,
    layout: layoutLong,
  },
  eurosq: {
    ...SQUARE,
    ...BLACK_ON_WHITE,
    euroBand: true,
    stars: { y: 25.5, radius: 12 },
    name: 'Американський формат',
    fields: CIVIL_FIELDS,
    allowsFeFont: true,
    layout: layoutSquare,
  },
  euroown: {
    ...CAR,
    ...BLACK_ON_WHITE,
    euroBand: true,
    name: 'Іменний',
    fields: ['text'],
    allowsFeFont: true,
    allowsVanityFont: true,
    layout: (d) => layoutFreeText(d),
  },
};

/* ==================== 2004–2015 ==================== */

const CAR_2004 = {
  ...CAR,
  ...BLACK_ON_WHITE,
  old: true,
  band: null,
  inset: 1.2,
  borderWidth: 4.2,
  frameRadius: 8.5,
};

const layoutLong2004 = (d) => [
  row(d.code, [82.7, 139.8], 21, 70, 'large2004'),
  row(d.number, [206, 252, 298, 344.5], 21, 70, 'large2004'),
  row(d.series, [411, 467.5], 21, 70, 'large2004'),
];

const SQUARE_2004 = {
  ...CAR_2004,
  size: [300, 150],
  oldBand: { width: 48, split: 75, coat: { x: 27, y: 28.5, height: 29 }, labelShift: [2.5, 37] },
  name: 'Американський формат',
  fields: CIVIL_FIELDS,
};

const TYPES_2004 = {
  old: {
    ...CAR_2004,
    name: 'Звичайний',
    fields: CIVIL_FIELDS,
    layout: layoutLong2004,
  },
  oldtaxi: {
    ...CAR_2004,
    background: YELLOW,
    flagYellow: YELLOW,
    name: 'Таксі та автобуси',
    fields: CIVIL_FIELDS,
    defaultSeries: 'AA',
    layout: layoutLong2004,
  },
  oldsq: {
    ...SQUARE_2004,
    layout: (d) => [
      row(d.code, [85.4, 128.8], 16.5, 40, 'small'),
      row(d.series, [214.9, 258], 16.5, 40, 'small'),
      row(d.number, [109.6, 153, 196.6, 238.9], 77.5, 57, 'medium'),
    ],
  },
  oldsqb: {
    ...SQUARE_2004,
    name: 'Американський формат, великі літери',
    layout: (d) => [
      row(d.code, [80.7, 130.6], 13, 57, 'large2004'),
      row(d.series, [204.1, 254.2], 13, 57, 'large2004'),
      row(d.number, [104.7, 147.5, 190.4, 233.4], 77.5, 57, 'medium'),
    ],
  },
  mold: {
    ...CAR_2004,
    vehicle: 'moto',
    size: [220, 174],
    inset: 0.5,
    frameRadius: 8,
    oldBand: { width: 48.5, split: 86.5, coat: { x: 28, y: 39.4, height: 30 }, labelShift: [1, 59.4] },
    name: 'Звичайний',
    fields: CIVIL_FIELDS,
    defaultSeries: 'AA',
    layout: (d) => [
      row(d.code, [109.4, 146], 15.3, 40, 'small'),
      row(d.number, [69.3, 106.5, 142.8, 178.6], 66.5, 40, 'small'),
      row(d.series, [109.4, 146], 120.4, 40, 'small'),
    ],
  },
  // мопеди почали реєструвати лише з 1 січня 2010 року, раніших знаків у них немає
  pold: {
    ...CAR_2004,
    vehicle: 'moped',
    size: [140, 114],
    inset: 1,
    borderWidth: 3.5,
    frameRadius: 5.5,
    strokeRounding: 1.2,
    oldBand: {
      width: 27,
      split: 57.3,
      coat: { x: 15.8, y: 26.6, height: 21 },
      labelShift: [1.9, 19],
      labelScale: [0.574, 0.738],
      labelStroke: 1.8,
    },
    name: 'Звичайний, 2010–2015',
    fields: CIVIL_FIELDS,
    defaultSeries: 'AA',
    layout: (d) => [
      row(d.code + d.series, [39.9, 65.4, 94.8, 119.9], 17.4, 30, 'moped2010'),
      row(d.number, [44.9, 68.1, 91.3, 114.7], 67.5, 30, 'moped2010'),
    ],
  },
};

const VANITY_TYPES = {
  own: {
    ...CAR,
    ...BLACK_ON_WHITE,
    band: { width: 48, height: 56 },
    coatOfArms: true,
    name: 'Сучасний',
    fields: ['region', 'symbol', 'text'],
    symbols: [
      ['coat', 'Герб і код регіону'],
      ['flag', 'Прапор і код регіону'],
      ['ua', 'Прапор і UA, без коду'],
    ],
    needsRegionNumber: true,
    allowsFeFont: true,
    allowsVanityFont: true,
    layout: (d) => [
      ...(d.symbol === 'ua' ? [] : [row(d.regionNumber, [20, 40], 63, 30, 'small')]),
      ...layoutFreeText(d),
    ],
  },
  oldown: {
    ...CAR_2004,
    name: 'Старий, 2004–2015',
    fields: ['region', 'symbol', 'text'],
    symbols: [
      ['oldflag', 'Прапор і код регіону, як на справжніх'],
      ['oldua', 'Блакитно-жовта смуга з гербом'],
    ],
    needsRegionNumber: true,
    allowsFeFont: true,
    layout: (d) =>
      d.symbol === 'oldua'
        ? layoutFreeText(d)
        : [row(d.regionNumber, [33, 55.5], 64, 31, 'small'), ...layoutFreeText(d, 291, 418)],
  },
};

/* ==================== Білі знаки 1980–2004 ==================== */

const WHITE_LONG = {
  ...BLACK_ON_WHITE,
  vehicle: 'car',
  size: [520, 112],
  inset: 0.6,
  borderWidth: 3.4,
  frameRadius: 8,
  strokeRounding: 1.9,
  band: null,
};

const WHITE_TWO_ROW = { ...WHITE_LONG, size: [288, 228], holes: [[144, 16], [34, 116], [254, 116]] };
const WHITE_MOTO = {
  ...WHITE_LONG,
  vehicle: 'moto',
  size: [220, 174],
  holes: [[110, 15], [25, 95], [195, 95]],
};
const TRAILER_SHAPE = { inset: 3.4, borderWidth: 3.6, cutCorner: [101, 62] };

const FIELDS_1995 = ['region', 'code', 'number'];
const FIELDS_WITH_LETTER = [...FIELDS_1995, 'letter'];

const UKRAINE_1992 = {
  steel: true,
  seriesByRegion: series.UKRAINE_1992,
  letters: `${OLD_SERIES_LETTERS}І`,
  fields: FIELDS_WITH_LETTER,
};
const USSR_1980 = {
  steel: true,
  seriesByRegion: series.USSR_1980,
  letters: OLD_SERIES_LETTERS,
  fields: FIELDS_WITH_LETTER,
};

/** а 1234 КИ */
const layoutPrivate = (d) => [
  row(d.letter, [57.8], 35, 58, 'white1980'),
  row(d.number, [126, 185, 245.6, 300], 17.6, 76, 'white1980'),
  row(d.code, [377, 454.5], 17.6, 76, 'white1980'),
];

/** 1234 КИА */
const layoutState = (d) => [
  row(d.number, [56, 115.5, 177, 238], 17.6, 76, 'white1980'),
  row(d.code + d.letter, [326, 395, 460.6], 17.6, 76, 'white1980'),
];

const layoutStateTwoRow = (d) => [
  row(d.number, [51, 111, 179, 237.6], 22.6, 76, 'white1980'),
  row(d.code + d.letter, [78, 152, 219.7], 128.4, 76, 'white1980'),
];

const layoutTrailer = (d) => [
  row(d.number, [56.7, 115, 175, 234.7], 25.6, 76, 'white1980'),
  row(d.code, [113.5, 182], 128, 76, 'white1980'),
];

/** Мотоциклетний знак має той самий рисунок, але цифри 58 мм замість 76. */
const MOTO_SCALE = 0.763;
const layoutStateMoto = (d) =>
  layoutStateTwoRow(d).map(({ text, centers, top, height, font }) =>
    row(text, centers.map((x) => x * MOTO_SCALE), top * MOTO_SCALE, height * MOTO_SCALE, font),
  );

/** Прапор, UA і риска ліворуч на знаках 1993–1995. */
const FLAG_1993 = [22, 20.5, 50, 29.5];
const labelUa1993 = [
  row('UA', [34.5, 57.5], 65, 29, 'white1980'),
  row('|', [78.6], 17, 77, 'white1980'),
];

const LONG_1995 = {
  ...WHITE_LONG,
  strokeRounding: 1.4,
  flag: [20.5, 21, 49, 29],
  fields: FIELDS_1995,
  digits: 5,
  seriesByRegion: series.UKRAINE_1995,
  layout: (d) => [
    row(d.regionNumber, [33.5, 57], 65, 29, 'white1980'),
    row(withDash(d.number, 3), [104.7, 154, 208.7, 249, 287, 343], 17.6, 76, 'white1980'),
    row(d.code, [409, 476], 17.6, 76, 'white1980'),
  ],
};

const TYPES_1995 = {
  u95: { ...LONG_1995, name: 'Звичайний' },
  u95y: { ...LONG_1995, background: YELLOW, flagYellow: PALE_YELLOW, name: 'Таксі та автобуси' },
  u95q: {
    ...WHITE_TWO_ROW,
    strokeRounding: 1.4,
    inset: 3.4,
    borderWidth: 3.6,
    flag: [45, 125, 49, 30],
    name: 'Дворядний, на вантажівки',
    fields: FIELDS_1995,
    digits: 5,
    seriesByRegion: series.UKRAINE_1995,
    layout: (d) => [
      row(d.number, [43, 94, 145, 195, 245.5], 26, 76, 'white1980'),
      row(d.regionNumber, [58, 82.5], 171, 30, 'white1980'),
      row(d.code, [147, 211], 125, 76, 'white1980'),
    ],
  },
  u95p: {
    ...WHITE_TWO_ROW,
    ...TRAILER_SHAPE,
    strokeRounding: 1.4,
    name: 'Причіп',
    fields: FIELDS_1995,
    digits: 5,
    seriesByRegion: series.UKRAINE_1995,
    layout: (d) => [
      row(d.number, [43.5, 94, 146, 196, 246.6], 25, 76, 'white1980'),
      row(d.code, [113.5, 176], 128, 76, 'white1980'),
    ],
  },
  m95: {
    ...WHITE_MOTO,
    strokeRounding: 1.4,
    inset: 3.4,
    name: 'Звичайний',
    fields: FIELDS_WITH_LETTER,
    letters: 'АВЕІКМНОРСТХ',
    seriesByRegion: series.UKRAINE_1995,
    layout: (d) => [
      row(d.number, [50, 86, 138, 174], 19, 58, 'white1980'),
      row(d.code + d.letter, [60, 111, 162], 99.5, 58, 'white1980'),
    ],
  },
};

const layoutStateWithFlag = (d) => [
  ...labelUa1993,
  row(d.number, [120, 170, 219, 267], 17.6, 76, 'white1980'),
  row(d.code + d.letter, [325, 390, 455], 17.6, 76, 'white1980'),
];

const TYPES_1992 = {
  u93: {
    ...WHITE_LONG,
    ...UKRAINE_1992,
    flag: FLAG_1993,
    name: 'Приватний, з прапором',
    layout: (d) => [
      ...labelUa1993,
      row(d.letter, [124], 35, 58, 'white1980'),
      row(d.number, [179, 229.5, 282, 329.6], 17.6, 76, 'white1980'),
      row(d.code, [406.6, 470], 17.6, 76, 'white1980'),
    ],
  },
  u93g: {
    ...WHITE_LONG,
    ...UKRAINE_1992,
    flag: FLAG_1993,
    name: 'Державний, з прапором',
    layout: layoutStateWithFlag,
  },
  u92: { ...WHITE_LONG, ...UKRAINE_1992, name: 'Приватний, без прапора', layout: layoutPrivate },
  u92g: { ...WHITE_LONG, ...UKRAINE_1992, name: 'Державний, без прапора', layout: layoutState },
  u92q: { ...WHITE_TWO_ROW, ...UKRAINE_1992, name: 'Державний, дворядний', layout: layoutStateTwoRow },
  u92p: {
    ...WHITE_TWO_ROW,
    ...TRAILER_SHAPE,
    steel: true,
    name: 'Причіп',
    fields: FIELDS_1995,
    seriesByRegion: series.UKRAINE_1992_TRAILER,
    layout: layoutTrailer,
  },
  u92t: {
    ...WHITE_TWO_ROW,
    size: [288, 206],
    cutCorner: [112, 69],
    holes: [[22, 22], [266, 22], [144, 186]],
    steel: true,
    name: 'Трактор',
    fields: FIELDS_1995,
    seriesByRegion: series.UKRAINE_1992_TRACTOR,
    layout: (d) => [
      row(d.number, [56.7, 115, 175, 234.7], 22, 76, 'white1980'),
      row(d.code, [112, 175], 127, 57, 'white1980'),
    ],
  },
  // тоді жовтих знаків ще не видавали, ці два придумано для ігор
  u93y: {
    ...WHITE_LONG,
    ...UKRAINE_1992,
    background: YELLOW,
    flag: FLAG_1993,
    flagYellow: PALE_YELLOW,
    name: 'Жовтий, з прапором, вигаданий',
    layout: layoutStateWithFlag,
  },
  u92y: {
    ...WHITE_LONG,
    ...UKRAINE_1992,
    background: YELLOW,
    name: 'Жовтий, без прапора, вигаданий',
    layout: layoutState,
  },
  m92: { ...WHITE_MOTO, ...UKRAINE_1992, name: 'Звичайний', layout: layoutStateMoto },
};

const TYPES_1980 = {
  s80: { ...WHITE_LONG, ...USSR_1980, name: 'Приватний', layout: layoutPrivate },
  s80g: { ...WHITE_LONG, ...USSR_1980, name: 'Державний', layout: layoutState },
  s80q: { ...WHITE_TWO_ROW, ...USSR_1980, name: 'Державний, дворядний', layout: layoutStateTwoRow },
  s80p: {
    ...WHITE_TWO_ROW,
    ...TRAILER_SHAPE,
    steel: true,
    name: 'Причіп',
    fields: FIELDS_1995,
    seriesByRegion: series.USSR_1980_TRAILER,
    layout: layoutTrailer,
  },
  m80: { ...WHITE_MOTO, ...USSR_1980, name: 'Звичайний', layout: layoutStateMoto },
};

/* ==================== Чорні та жовті знаки 1946–1980 ==================== */

const BLACK_PLATE = {
  ...WHITE_LONG,
  background: BLACK_1959,
  ink: WHITE_1959,
  inset: 5,
  borderWidth: 4,
  frameRadius: 9,
  strokeRounding: 2.1,
  embossedRim: true,
  steel: true,
  fields: FIELDS_WITH_LETTER,
  letters: OLD_SERIES_LETTERS,
  seriesByRegion: series.USSR_1959,
};

const YELLOW_PLATE = {
  ...BLACK_PLATE,
  background: YELLOW_1946,
  ink: BLACK,
  fields: FIELDS_1995,
  letters: undefined,
  seriesByRegion: series.USSR_1946,
};

const TYPES_1959 = {
  s59: {
    ...BLACK_PLATE,
    size: [470, 112],
    holes: [[147.5, 40], [327.5, 40]],
    name: 'Передній',
    layout: (d) => [
      row(withDash(d.number), [51, 105, 147.5, 190, 244], 19, 76, 'digits1959'),
      row(d.code + d.letter, [307, 364, 421], 50, 42, 'letters1959'),
    ],
  },
  s59q: {
    ...BLACK_PLATE,
    size: [290, 168],
    holes: [[145, 30], [35, 129], [255, 129]],
    name: 'Задній',
    layout: (d) => [
      row(withDash(d.number), [47, 102, 145, 188, 243], 15, 76, 'digits1959'),
      row(d.code + d.letter, [87, 144, 202], 104, 42, 'letters1959'),
    ],
  },
  s59p: {
    ...BLACK_PLATE,
    size: [290, 170],
    holes: [[145, 30], [35, 102], [255, 102]],
    name: 'Причіп',
    fields: FIELDS_1995,
    letters: undefined,
    layout: (d) => [
      row(withDash(d.number), [47, 102, 145, 188, 243], 16, 76, 'digits1959'),
      row(d.code, [38, 88], 106, 43, 'letters1959'),
      row(normalize('ПРИЦЕП'), [138.5, 164, 188, 213, 237, 261], 122, 27, 'trailer1959'),
    ],
  },
  m59: {
    ...BLACK_PLATE,
    vehicle: 'moto',
    size: [210, 132],
    inset: 3.6,
    borderWidth: 3.4,
    holes: [[107, 19], [21, 97], [189, 97]],
    name: 'Звичайний',
    layout: (d) => [
      row(withDash(d.number), [33.6, 75.6, 107, 138, 180], 11.5, 58, 'digits1959'),
      row(d.code + d.letter, [54, 105.5, 158], 76, 42, 'letters1959'),
    ],
  },
};

const TYPES_1946 = {
  s46: {
    ...YELLOW_PLATE,
    size: [400, 115],
    name: 'Передній',
    layout: (d) => [
      row(d.code, [53, 107.5], 17, 45, 'letters1946'),
      row(withDash(d.number), [174, 224, 265, 309, 359], 17, 80, 'digits1946'),
    ],
  },
  s46q: {
    ...YELLOW_PLATE,
    size: [280, 175],
    name: 'Задній',
    layout: (d) => [
      row(d.code, [109, 170], 18, 46, 'letters1946'),
      row(withDash(d.number), [43.6, 97.5, 142, 187, 239], 77, 80, 'digits1946'),
    ],
  },
  m46: {
    ...YELLOW_PLATE,
    vehicle: 'moto',
    size: [210, 132],
    inset: 3.6,
    borderWidth: 3.4,
    name: 'Звичайний',
    layout: (d) => [
      row(d.code, [81.6, 130], 18, 40, 'letters1946'),
      row(withDash(d.number), [35, 71, 105, 137, 176], 65.6, 46.5, 'digits1946'),
    ],
  },
};

/* ==================== Міліція, 2000–2015 ==================== */

/** Знаки МВС до появи поліції. Розміри й кольори виміряно на фото справжніх знаків Криму. */
const MILITIA_TYPES = {
  militia: {
    ...CAR,
    background: MILITIA_BLUE,
    ink: WHITE,
    band: null,
    strokeRounding: 1.4,
    flag: [25, 15.7, 46.7, 30],
    flagBlue: '#3a9fd8',
    flagYellow: '#f7b90a',
    flagBorder: 1,
    name: 'Із зіркою, 2005–2015',
    fields: ['region', 'number'],
    needsRegionNumber: true,
    emblem: () => ({ name: 'militia', x: 156.5, y: 55.8, size: 76 }),
    layout: (d) => [
      row(d.regionNumber, [36, 62], 63, 31, 'white1980'),
      row(d.number, [262.7, 320, 378, 436], 17, 77, 'white1980'),
    ],
  },
  militia2000: {
    ...LONG_1995,
    background: MILITIA_NAVY,
    ink: WHITE,
    inset: 3,
    borderWidth: 4,
    flag: [29.3, 18.3, 52.7, 35],
    flagBlue: '#1d9be0',
    flagYellow: '#fbc707',
    flagBorder: 1.9,
    name: 'Із літерами, 2000–2005',
    digits: 4,
    layout: (d) => [
      row(d.regionNumber, [42.7, 67.5], 64, 31, 'white1980'),
      row(d.number, [148, 197, 246, 296], 17.5, 77, 'white1980'),
      row(d.code, [396, 461], 17.5, 77, 'white1980'),
    ],
  },
};

/* ==================== Каталог ==================== */

/** Групи списку «Тип знака», у порядку показу. */
const GROUPS = [
  { name: 'Сучасні, з 2015', types: MODERN_TYPES },
  { name: 'Іменні', types: VANITY_TYPES },
  { name: 'Старі, 2004–2015', types: TYPES_2004 },
  { name: 'Україна, 1995–2004', types: TYPES_1995 },
  { name: 'Україна, 1992–1995', types: TYPES_1992 },
  { name: 'СРСР, 1980–1992', types: TYPES_1980 },
  { name: 'СРСР, 1959–1980', types: TYPES_1959 },
  { name: 'СРСР, 1946–1959', types: TYPES_1946 },
  { name: 'Транзитні', types: TRANSIT_TYPES },
  { name: 'Дипломатичні', types: DIPLOMATIC_TYPES },
  { name: 'Міліція, 1990–2015', types: MILITIA_TYPES },
  { name: 'Державні служби', types: SERVICE_TYPES },
  { name: 'З євросмугою', types: EURO_TYPES },
];

const DEFAULTS = {
  digits: 4,
  defaultSeries: 'AB',
  firstLetters: 'ABCEHIKMOPT',
  seriesPattern: new RegExp(`^${SHARED_PAIR}$`),
};

export const PLATE_TYPES = Object.fromEntries(
  GROUPS.flatMap(({ types }) => Object.entries(types)).map(([key, type]) => [key, { ...DEFAULTS, ...type }]),
);

/** Групи, у яких є знаки для цього транспорту: [{ name, keys }]. */
export const groupsFor = (vehicle) =>
  GROUPS.map(({ name, types }) => ({
    name,
    keys: Object.keys(types).filter((key) => types[key].vehicle === vehicle),
  })).filter(({ keys }) => keys.length);

export const groupOf = (typeKey) => GROUPS.find(({ types }) => typeKey in types).name;
