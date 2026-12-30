// Шрифти знаків до 2015 року. Форми літер зведено за фото справжніх знаків.
//
// Гліф такий самий, як в official-fonts.js, плюс два поля:
//   complete  — path описує всю літеру, стандартні похилі частини додавати не треба;
//   diagonals — власні похилі частини замість стандартних.

import { LARGE, MEDIUM, SMALL, VANITY } from './official-fonts.js';
import { mirror, slantWidth, withMirror } from '../render/diagonals.js';

/* ---------- похилі частини, яких немає в сучасному шрифті ---------- */

const wideI = (w, h, t) =>
  mirror(w, [
    [
      [0, 0], [t, 0], [w - t, 0.7 * h], [w - t, 0], [w, 0],
      [w, h], [w - t, h], [t, 0.3 * h], [t, h], [0, h],
    ],
  ]);

/** Л: А без перекладини, з плоскою верхівкою. */
function flatTopL(w, h, t) {
  const x = 0.34 * w;
  const d = slantWidth(t, x, h);
  return [
    ...withMirror(w, [[[x, 0], [x + d, 0], [d, h], [0, h]]]),
    [[x, 0], [w - x, 0], [w - 0.8 * x, 0.2 * h], [0.8 * x, 0.2 * h]],
  ];
}

function flatTopA(w, h, t) {
  const y = 0.72 * h;
  return [
    ...flatTopL(w, h, t),
    [[0.2 * w, y - t / 2], [0.8 * w, y - t / 2], [0.8 * w, y + t / 2], [0.2 * w, y + t / 2]],
  ];
}

function flatTopD(w, fullHeight, t) {
  const h = 0.88 * fullHeight;
  const d = slantWidth(t, 0.27 * w, h);
  return withMirror(w, [
    [[0.365 * w, 0], [0.365 * w + d, 0], [0.1 * w + d, h], [0.1 * w, h]],
    [[0.365 * w, 0], [w / 2, 0], [w / 2, 0.2 * h], [0.305 * w, 0.2 * h]],
  ]);
}

/* ---------- допоміжне ---------- */

const complete = (width, path, diagonals) => ({ width, path, complete: true, diagonals });

const mapGlyphs = (font, transform) =>
  Object.fromEntries(Object.entries(font).map(([char, glyph]) => [char, transform(glyph, char)]));

const pickGlyphs = (font, pattern) =>
  Object.fromEntries(Object.entries(font).filter(([char]) => pattern.test(char)));

/* ---------- 2004–2015 ---------- */

/** Ширші B, P та E, решта як у LARGE. */
export const LARGE_2004 = {
  B: { width: 50.5 },
  E: { width: 48.5 },
  P: { width: 50.5 },
};

/** Мопедні знаки 2010–2015: цифри як у SMALL, а літери вужчі. Виміряно на знаку BB 6888 AA. */
export const MOPED_2010 = {
  ...mapGlyphs(SMALL, (glyph, char) => (/[\dI]/.test(char) ? glyph : { ...glyph, width: glyph.width * 0.8 })),
  A: { width: 23.3 },
  B: { width: 24.8 },
};

/** Звичайний шрифт 70 мм з повною абеткою. Літери, яких немає в LARGE, зменшено з MEDIUM. */
export const LARGE_FULL = {
  Ґ: { width: 41, path: VANITY.Ґ.path },
  ...mapGlyphs(pickGlyphs(MEDIUM, /[А-ЯЄІЇ]/), ({ width, path }, char) => ({
    width: (width * 70) / 76,
    path: path ?? LARGE[char]?.path,
  })),
};

/* ---------- білі знаки 1980–2004 ---------- */

export const WHITE_1980 = {
  ...MEDIUM,
  A: complete(56, '', flatTopA),
  O: { width: 55 },
  Д: complete(66, 'M-20 91H120M0 91V109M100 91V109', flatTopD),
  И: complete(54, '', wideI),
  Л: complete(55, '', flatTopL),
};

/* ---------- чорні знаки 1959–1980 ---------- */

/** Слово «ПРИЦЕП». */
export const TRAILER_1959 = mapGlyphs(WHITE_1980, (glyph) => ({ ...glyph, width: glyph.width * 1.13 }));

export const DIGITS_1959 = {
  ...MEDIUM,
  0: { width: 48 },
  1: complete(27, 'M-14 5L55-4M55-9V109M-20 100H120'),
  2: { width: 49 },
  3: complete(48, 'M5 17A46 23.5 0 0 1 50 0A45 23 0 0 1 50 46H38M50 46A50 27 0 0 1 50 100A50 27 0 0 1 2 81'),
  4: complete(53, 'M87 109V0H76L0 71H125'),
  5: { width: 49 },
  6: complete(50, 'M0 73A50 27 0 1 0 100 73A50 27 0 1 0 0 73C0 48 30 24 58-12'),
  7: { width: 49 },
  8: { width: 48 },
  9: complete(50, 'M100 27A50 27 0 1 0 0 27A50 27 0 1 0 100 27C100 52 70 76 42 112'),
  '-': { width: 23 },
};

export const LETTERS_1959 = {
  ...mapGlyphs(pickGlyphs(WHITE_1980, /[^\d-]/), (glyph, char) => ({
    ...glyph,
    width: glyph.width * 0.79 + (char === 'I' ? -1.4 : 0),
    path: glyph.path ?? LARGE[char].path,
  })),
  A: complete(39, 'M-3 109L29 0H71L103 109M15 66H85'),
  B: complete(41, 'M0-9V109M-9 0H70A25 23 0 0 1 70 46H0M70 46A30 27 0 0 1 70 100H-9'),
  C: { width: 41, path: LARGE.C.path },
  O: { width: 42.5 },
  Д: complete(46, 'M19 88L30 0H70L81 88M-20 88H120M0 88V109M100 88V109'),
  Ж: { width: 43, path: MEDIUM.Ж.path },
  Л: { width: 42, path: MEDIUM.Л.path },
  У: complete(40, VANITY.У.path),
};

/* ---------- жовті знаки 1946–1959 ---------- */

export const DIGITS_1946 = {
  0: complete(43, 'M0 14Q0 0 22 0H78Q100 0 100 14V86Q100 100 78 100H22Q0 100 0 86Z'),
  1: complete(33, 'M-20 0H52M52-9V109M-20 100H120'),
  2: complete(43, 'M0 19V14Q0 0 22 0H78Q100 0 100 14V30Q100 39 88 47L-6 106M-20 100H120'),
  3: complete(43, 'M0 17V14Q0 0 22 0H76Q96 0 96 13V34Q96 47 74 47H34M74 47Q100 47 100 61V86Q100 100 78 100H22Q0 100 0 86V83'),
  4: { width: 45 },
  5: complete(43, 'M112 0H4V44H78Q100 44 100 58V86Q100 100 78 100H22Q0 100 0 86V83'),
  6: complete(43, 'M100 17V14Q100 0 78 0H22Q0 0 0 14V86Q0 100 22 100H78Q100 100 100 86V57Q100 43 78 43H0'),
  7: { width: 44 },
  8: complete(43, 'M22 0H78Q96 0 96 14V34Q96 46 78 46H22Q4 46 4 34V14Q4 0 22 0ZM22 46H78Q100 46 100 60V86Q100 100 78 100H22Q0 100 0 86V60Q0 46 22 46Z'),
  9: complete(43, 'M0 83V86Q0 100 22 100H78Q100 100 100 86V14Q100 0 78 0H22Q0 0 0 14V43Q0 57 22 57H100'),
  '-': { width: 24 },
};

export const LETTERS_1946 = {
  ...mapGlyphs(pickGlyphs(VANITY, /\D/), ({ width, path }) => ({ width: width * 0.86 + 1.5, path })),
  A: complete(41, LETTERS_1959.A.path),
  I: complete(9, LARGE.I.path),
  Д: complete(44, LETTERS_1959.Д.path),
  З: complete(43, DIGITS_1946[3].path),
  И: complete(40, '', wideI),
  У: complete(36, 'M-8-12L50 60M-14 100H20L108-24'),
  Ф: complete(44, 'M50-9V109M22 13H78Q100 13 100 29V61Q100 77 78 77H22Q0 77 0 61V29Q0 13 22 13Z'),
  Э: { width: 38, path: 'M0 21A38 22 0 0 1 38 0H62A38 22 0 0 1 100 22V78A38 22 0 0 1 62 100H38A38 22 0 0 1 0 79M100 48H30' },
};
