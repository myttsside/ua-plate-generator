// Смуга ліворуч: синя з прапором або гербом, євросмуга і блакитно-жовта на знаках 2004–2015 років.

import { drawCoatOfArms } from './coat-of-arms.js';
import { clipToFrame } from './outline.js';
import { drawGlyph } from './glyph.js';

const COLORS = {
  band: '#0a58c8',
  flagBlue: '#5ab0de',
  flagYellow: '#f3cc1c',
  oldBlue: '#2aa6d6',
  oldYellow: '#e9b92e',
  euroBand: '#003399',
  euroStars: '#ffcc00',
};

/** Іменний знак дозволяє вибрати смугу: герб, прапор або прапор із UA. */
const BAND_WITH_FLAG = { width: 48, height: 56, flag: [13, 22, 30, 20], label: null };
const BAND_WITH_UA = { width: 48, height: 112, flag: [13, 20, 30, 20], label: { x: 28, top: 71, height: 20 } };

const OLD_BAND = {
  width: 46,
  split: 58,
  coat: { x: 26, y: 32, height: 32 },
  labelShift: [0, 0],
  labelScale: [1, 1],
  labelStroke: 3.5,
};
const OLD_LABEL = 'M12 74V86A4.7 5.9 0 0 0 21.4 86V74M25.1 95.5L32.5 73.2M39.3 95.5L31.9 73.2M27 88H37.5';
const EURO_STARS = { y: 37, radius: 13.2 };

function fillFlag(context, [x, y, width, height], blue, yellow) {
  context.fillStyle = blue;
  context.fillRect(x, y, width, height / 2);
  context.fillStyle = yellow;
  context.fillRect(x, y + height / 2, width, height / 2);
}

/** Окремий прапор; flagBorder — біла облямівка всередині прямокутника, мм. */
export function drawOldFlag(context, rectangle, { flagBlue, flagYellow, flagBorder = 0 } = {}) {
  const [x, y, width, height] = rectangle;
  if (flagBorder) {
    context.fillStyle = '#fff';
    context.fillRect(x, y, width, height);
  }
  const inside = [x + flagBorder, y + flagBorder, width - 2 * flagBorder, height - 2 * flagBorder];
  fillFlag(context, inside, flagBlue || COLORS.oldBlue, flagYellow || COLORS.oldYellow);
}

export function drawBand(context, type, symbol) {
  let band = type.band;
  if (symbol === 'flag') band = BAND_WITH_FLAG;
  if (symbol === 'ua') band = BAND_WITH_UA;

  context.save();
  clipToFrame(context, type);
  context.fillStyle = type.euroBand ? COLORS.euroBand : type.bandColor || COLORS.band;
  context.fillRect(0, 0, band.width, band.height);

  if (type.coatOfArms && (!symbol || symbol === 'coat')) {
    const middle = (type.inset + type.borderWidth + band.width) / 2;
    drawCoatOfArms(context, type.coatPosition || { x: middle, y: 32, height: 30 });
  } else {
    if (type.euroBand) drawEuroStars(context, band.label.x, type.stars || EURO_STARS);
    else fillFlag(context, band.flag, COLORS.flagBlue, COLORS.flagYellow);
    if (band.label) drawLabel(context, band.label);
  }
  context.restore();
}

function drawLabel(context, { x, top, height }) {
  context.fillStyle = context.strokeStyle = '#fff';
  drawGlyph(context, 'U', x - height * 0.41, top, height, 'large');
  drawGlyph(context, 'A', x + height * 0.41, top, height, 'large');
}

function drawEuroStars(context, centerX, { y: centerY, radius }) {
  context.fillStyle = COLORS.euroStars;
  for (let star = 0; star < 12; star++) {
    context.beginPath();
    for (let corner = 0; corner < 10; corner++) {
      const angle = (corner * Math.PI) / 5;
      const size = ((corner % 2 ? 1.03 : 2.7) * radius) / 13.2;
      context.lineTo(
        centerX + radius * Math.sin((star * Math.PI) / 6) + size * Math.sin(angle),
        centerY - radius * Math.cos((star * Math.PI) / 6) - size * Math.cos(angle),
      );
    }
    context.fill();
  }
}

/** Блакитно-жовта смуга з гербом і UA, 2004–2015. */
export function drawOldBand(context, type) {
  const { width, split, coat, labelShift, labelScale, labelStroke } = { ...OLD_BAND, ...type.oldBand };
  const [scaleX, scaleY] = labelScale;

  context.save();
  clipToFrame(context, type);
  context.fillStyle = COLORS.oldBlue;
  context.fillRect(0, 0, width, split);
  context.fillStyle = type.flagYellow || COLORS.oldYellow;
  context.fillRect(0, split, width, type.size[1]);
  drawCoatOfArms(context, coat);

  // UA жирніше за літери номера, тому намальовано окремо
  context.translate(...labelShift);
  context.strokeStyle = '#1d1a17';
  context.lineWidth = labelStroke;
  context.miterLimit = 20;
  context.beginPath();
  context.rect(9 * scaleX, 75 * scaleY, 33 * scaleX, 18.7 * scaleY);
  context.clip();
  const label = new Path2D();
  label.addPath(new Path2D(OLD_LABEL), new DOMMatrix([scaleX, 0, 0, scaleY, 0, 0]));
  context.stroke(label);
  context.restore();
}
