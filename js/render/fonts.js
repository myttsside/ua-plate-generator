import * as historic from '../data/historic-fonts.js';
import { LARGE, MEDIUM, SMALL, VANITY } from '../data/official-fonts.js';

/**
 * Шрифти, на які посилаються рядки в plate-types.js.
 *
 * height — висота, для якої задано ширини гліфів, у мм;
 * letterStroke, digitStroke — товщина штриха літер і цифр, у мм;
 * tails — хвостики Ц, Щ, Д, Q виходять нижче рядка;
 * vanityShapes — похилі частини як в іменного шрифту.
 */
export const FONTS = {
  large: { glyphs: LARGE, height: 70, letterStroke: 10.3, digitStroke: 9.8 },
  largeFull: { glyphs: historic.LARGE_FULL, height: 70, letterStroke: 10.3, digitStroke: 9.8, tails: true },
  large2004: { glyphs: historic.LARGE_2004, height: 70, letterStroke: 10.3, digitStroke: 9.8 },
  small: { glyphs: SMALL, height: 40, letterStroke: 6.5, digitStroke: 5.8 },
  moped2010: { glyphs: historic.MOPED_2010, height: 40, letterStroke: 5.9, digitStroke: 5.9 },
  medium: { glyphs: MEDIUM, height: 76, letterStroke: 11.2, digitStroke: 11.2, tails: true },
  vanity: { glyphs: VANITY, height: 70, letterStroke: 11, digitStroke: 11, tails: true, vanityShapes: true },

  white1980: { glyphs: historic.WHITE_1980, height: 76, letterStroke: 10.8, digitStroke: 10, tails: true },
  digits1959: { glyphs: historic.DIGITS_1959, height: 76, letterStroke: 12.7, digitStroke: 12.7 },
  letters1959: { glyphs: historic.LETTERS_1959, height: 42, letterStroke: 7.2, digitStroke: 7.2, tails: true },
  trailer1959: {
    glyphs: historic.TRAILER_1959,
    height: 76,
    letterStroke: 13.2,
    digitStroke: 13.2,
    tails: true,
  },
  digits1946: { glyphs: historic.DIGITS_1946, height: 80, letterStroke: 10.4, digitStroke: 10.4 },
  letters1946: {
    glyphs: historic.LETTERS_1946,
    height: 46,
    letterStroke: 8,
    digitStroke: 8,
    tails: true,
    vanityShapes: true,
  },
};

/** Літери, яких шрифт не має, беремо з основного. */
export const findGlyph = (fontName, char) => FONTS[fontName].glyphs[char] || LARGE[char];
export const findPath = (glyph, char) => glyph.path ?? LARGE[char].path;
