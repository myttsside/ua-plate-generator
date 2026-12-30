import { drawBand, drawOldBand, drawOldFlag } from './band.js';
import { blur, blurSigma, createCanvas, createLayer, readAlpha } from './canvas.js';
import { EMBLEMS } from './emblems.js';
import { drawGlyph } from './glyph.js';
import { hexToRgb, nearestPowerOfTwo } from './math.js';
import { HOLE_RADIUS, drawScrews, holesOf } from './mounting.js';
import { fillPlate, strokeFrame } from './outline.js';
import { embossMask } from './relief.js';
import { applyWear } from './wear.js';

const PIXELS_PER_MM = 2;
const HOLE_COLOR = '#050505'; // якщо прозорість вимкнено

/** Розмір текстури в пікселях. */
export function textureSize(type, { scale, powerOfTwo }) {
  const size = type.size.map((side) => Math.round(side * PIXELS_PER_MM * scale));
  return powerOfTwo ? size.map(nearestPowerOfTwo) : size;
}

/**
 * Малює номер. Повертає полотно diffuse, карту висот і масштаб у пікселях на мм;
 * решту карт робить createMap.
 */
export function renderPlate({ type, data }, options) {
  const [width, height] = textureSize(type, options);
  const space = { width, height, scaleX: width / type.size[0], scaleY: height / type.size[1] };
  const rows = type.layout(data).filter((row) => row.text);

  const inkMask = drawText(rows, type, data.feFont, space);
  const diffuse = drawDiffuse(type, data, inkMask, options, space);

  // символи й рамка витиснуті назовні
  const frameLayer = createLayer(space);
  strokeFrame(frameLayer, type);
  const raised = readAlpha(frameLayer);
  for (let i = 0; i < raised.length; i++) raised[i] = Math.max(raised[i], inkMask[i]);

  const holes = options.holes && !options.screws ? drawHoles(type, space) : null;
  const embossed = embossMask(raised, space);
  if (holes) flattenHoles(embossed, holes.alpha);
  const softX = Math.round(0.12 * space.scaleX);
  const softY = Math.round(0.12 * space.scaleY);
  const heights = blur(embossed, width, height, softX, softY);

  const worn = options.dirt || options.rust;
  const details = {
    type,
    options,
    heights,
    space,
    raised: worn ? raised : null,
    seedText: rows.map((row) => row.text).join('/'),
  };
  if (options.screws) drawScrews(diffuse, details);
  if (worn) applyWear(diffuse, details);
  if (holes) {
    // вирізаємо після бруду, щоб він не потрапляв у сам отвір
    if (worn) flattenHoles(heights, holes.alpha);
    cutHoles(diffuse, holes.canvas, options.transparent);
  }

  return { ...space, diffuse: diffuse.canvas, heights };
}

/* ---------- символи ---------- */

/**
 * Маска всіх символів 0–1. Кути заокруглюємо розмиттям і порогом. Рядки з різним радіусом
 * обробляємо окремо; на старих знаках ще й через один символ, щоб сусідні не злипалися.
 */
function drawText(rows, type, feFont, space) {
  const tallest = Math.max(...rows.map((row) => row.height)) / 70;
  const defaultRadius = 0.65 * Math.min(1, tallest);
  const groups = new Map();
  const addToGroup = (radius, parity, row) => {
    const key = `${radius}|${parity}`;
    if (!groups.has(key)) groups.set(key, { radius, parity, rows: [] });
    groups.get(key).rows.push(row);
  };

  for (const row of rows) {
    if (type.strokeRounding) {
      const radius = Number((type.strokeRounding * Math.min(1, row.height / 76)).toFixed(2));
      addToGroup(radius, 0, row);
      addToGroup(radius, 1, row);
    } else {
      addToGroup(defaultRadius, null, row);
    }
  }

  const masks = [...groups.values()].map((group) => drawGroup(group, feFont, space));
  const [result, ...others] = masks;
  for (const mask of others) {
    for (let i = 0; i < result.length; i++) result[i] = Math.max(result[i], mask[i]);
  }
  return result;
}

function drawGroup({ radius, parity, rows }, feFont, space) {
  const layer = createLayer(space);
  for (const { text, centers, top, height, font } of rows) {
    [...text].forEach((char, i) => {
      if (parity === null || i % 2 === parity) drawGlyph(layer, char, centers[i], top, height, font, feFont);
    });
  }
  return roundCorners(readAlpha(layer), radius, space);
}

function roundCorners(alpha, radius, { width, height, scaleX, scaleY }) {
  const radiusX = Math.max(1, Math.round(radius * scaleX - 0.5));
  const radiusY = Math.max(1, Math.round(radius * scaleY - 0.5));
  const mask = blur(alpha, width, height, radiusX, radiusY);
  const contrast = (2.507 * (blurSigma(radiusX) + blurSigma(radiusY))) / 2;
  for (let i = 0; i < mask.length; i++) mask[i] = Math.min(1, Math.max(0, (mask[i] - 0.5) * contrast + 0.5));
  return mask;
}

/* ---------- колір ---------- */

function drawDiffuse(type, data, inkMask, options, space) {
  const context = createLayer(space);
  context.save();

  if (!options.transparent) {
    context.fillStyle = type.background;
    context.fillRect(0, 0, ...type.size);
  }
  fillPlate(context, type);

  if (type.old && data.symbol === 'oldflag') drawOldFlag(context, [20, 19.5, 49, 30.6]);
  else if (type.old) drawOldBand(context, type);
  if (type.band) drawBand(context, type, data.symbol);

  context.strokeStyle = type.ink;
  if (!type.embossedRim) strokeFrame(context, type);
  if (type.flag) drawOldFlag(context, type.flag, type.flagYellow);
  if (type.emblem) drawEmblem(context, type.emblem(data));
  context.restore();

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(tintMask(inkMask, type.ink, space), 0, 0);
  return context;
}

function drawEmblem(context, { name, x, y, size }) {
  const image = EMBLEMS[name];
  if (!image.naturalWidth) return; // ще не завантажилась, перемалюємо пізніше
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, x - size / 2, y - size / 2, size, size);
}

function tintMask(mask, color, { width, height }) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const [r, g, b] = hexToRgb(color);
  for (let i = 0; i < mask.length; i++) image.data.set([r, g, b, mask[i] * 255], i * 4);
  context.putImageData(image, 0, 0);
  return canvas;
}

/* ---------- отвори ---------- */

function drawHoles(type, space) {
  const holes = holesOf(type);
  if (!holes.length) return null;

  const layer = createLayer(space);
  for (const [x, y] of holes) {
    layer.beginPath();
    layer.arc(x, y, HOLE_RADIUS, 0, 7);
    layer.fill();
  }
  return { canvas: layer.canvas, alpha: readAlpha(layer) };
}

function flattenHoles(heights, holeAlpha) {
  for (let i = 0; i < heights.length; i++) heights[i] *= 1 - holeAlpha[i];
}

function cutHoles(context, holes, transparent) {
  context.globalCompositeOperation = 'destination-out';
  context.drawImage(holes, 0, 0);
  if (!transparent) {
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = HOLE_COLOR;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  }
  context.globalCompositeOperation = 'source-over';
}
