import { FE_SCHRIFT } from '../data/fe-schrift.js';
import { DIAGONALS } from './diagonals.js';
import { FONTS, findGlyph, findPath } from './fonts.js';

const feOutlines = Object.fromEntries(
  Object.entries(FE_SCHRIFT).map(([char, { path }]) => [char, new Path2D(path)]),
);

/** Малює символ: x — центр, top — верх, height — висота, усе в мм. */
export function drawGlyph(context, char, x, top, height, fontName, feFont = false) {
  if (feFont && FE_SCHRIFT[char]) return drawFeGlyph(context, char, x, top, height);
  if (feFont) fontName = 'vanity'; // літер, яких немає в FE-Schrift, шукаємо в найближчому за виглядом

  const font = FONTS[fontName];
  const scale = height / font.height;
  const stroke = /\d/.test(char) ? font.digitStroke : font.letterStroke;

  if (char === '|') return context.fillRect(x - 3.4 / 2, top, 3.4, height); // риска біля UA
  if (char === '-') {
    const width = font.glyphs['-'].width * scale;
    return drawHyphen(context, x, top, height, width, stroke * 0.82 * scale);
  }

  const glyph = findGlyph(fontName, char);
  if (!glyph) return;

  const above = char === 'Ґ';
  const below = font.tails && 'ЦЩДQ'.includes(char);
  const fullHeight = font.height * (above || below ? 1.06 : 1);

  context.save();
  context.translate(x - (glyph.width * scale) / 2, top - (above ? font.height * 0.06 * scale : 0));
  context.scale(scale, scale);
  if (char === '1' && !glyph.complete) {
    drawOne(context, glyph.width, font.height, stroke, fontName === 'vanity');
  } else {
    drawStrokes(context, { char, glyph, font, fontName, stroke, fullHeight, below });
  }
  context.restore();
}

function drawFeGlyph(context, char, x, top, height) {
  const scale = height / 70;
  context.save();
  context.translate(x - (FE_SCHRIFT[char].width * scale) / 2, top);
  context.scale(scale, scale);
  context.fill(feOutlines[char], 'evenodd');
  context.restore();
}

function drawHyphen(context, x, top, height, width, thickness) {
  context.fillRect(x - width / 2, top + height * 0.5 - thickness / 2, width, thickness);
}

function drawOne(context, width, height, stroke, vanity) {
  const right = vanity ? width * 0.87 : width;
  fillPolygons(context, [
    [
      [right - stroke * 1.12, 0], [right, 0], [right, height], [right - stroke, height],
      [right - stroke, height * 0.185], [width * 0.24, height * 0.385], [0, height * 0.27],
    ],
  ]);
  if (vanity) context.fillRect(width * 0.3, height - 9.5, width * 0.7, 9.5);
}

function drawStrokes(context, { char, glyph, font, fontName, stroke, fullHeight, below }) {
  const { width } = glyph;

  // штрихи виходять за межі літери, а обрізка робить їхні кінці рівними
  context.beginPath();
  context.rect(0, 0, width, fullHeight + (char === 'Q' && !below ? font.height * 0.07 : 0));
  context.clip();

  const outline = new Path2D();
  const placement = [(width - stroke) / 100, 0, 0, (fullHeight - stroke) / 100, stroke / 2, stroke / 2];
  outline.addPath(new Path2D(findPath(glyph, char)), new DOMMatrix(placement));
  context.lineWidth = stroke;
  context.miterLimit = 20;
  context.stroke(outline);

  const diagonals = glyph.complete ? glyph.diagonals : DIAGONALS[char];
  if (diagonals) fillPolygons(context, diagonals(width, fullHeight, stroke, font.vanityShapes));

  // в іменному шрифті 0 і З мають розріз
  if (fontName === 'vanity' && (char === '0' || char === 'З')) {
    context.globalCompositeOperation = 'destination-out';
    context.lineWidth = 2.6;
    context.stroke(new Path2D(`M${width * 0.6} ${font.height * 0.3}L${width * 1.1} ${font.height * 0.14}`));
  }
}

function fillPolygons(context, polygons) {
  for (const polygon of polygons) {
    context.beginPath();
    for (const [x, y] of polygon) context.lineTo(x, y);
    context.fill();
  }
}
