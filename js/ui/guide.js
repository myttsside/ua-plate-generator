// Інструкція у висувній панелі. Обидві мови є в розмітці, CSS показує ту, що збігається з мовою сторінки.

import { PLATE_TYPES } from '../data/plate-types.js';
import { emblemsReady } from '../render/emblems.js';
import { createMap } from '../render/maps.js';
import { renderPlate } from '../render/plate.js';
import { byId, pause } from './dom.js';
import { sampleData } from './samples.js';

const DEFAULT_OPTIONS = {
  scale: 0.9,
  powerOfTwo: false,
  transparent: true,
  holes: false,
  screws: '',
  dirt: 0,
  rust: 0,
  seed: 1,
  reliefHeight: 1.5,
  normalFormat: 'ac',
};

const rendered = {};

function renderSample(typeKey, options) {
  const key = typeKey + JSON.stringify(options);
  const type = PLATE_TYPES[typeKey];
  rendered[key] ??= renderPlate({ type, data: sampleData(type) }, options);
  return rendered[key];
}

/**
 * Малює шматок номера.
 * crop — кадр на знаку в мм, target — місце на полотні в пікселях; обидва [x, y, ширина, висота].
 */
function drawPlate(context, typeKey, { map = 'lit', crop, target, ...changes } = {}) {
  const options = { ...DEFAULT_OPTIONS, ...changes };
  const plate = renderSample(typeKey, options);
  const { width, height } = context.canvas;
  const [x, y, cropWidth, cropHeight] = crop || [0, 0, ...PLATE_TYPES[typeKey].size];
  context.drawImage(
    createMap(plate, map, options),
    x * plate.scaleX, y * plate.scaleY, cropWidth * plate.scaleX, cropHeight * plate.scaleY,
    ...(target || [0, 0, width, height]),
  );
}

/** Два малюнки поруч: ліворуч і праворуч. */
function drawPair(context, [leftType, left], [rightType, right]) {
  const { width, height } = context.canvas;
  const half = width / 2;
  drawPlate(context, leftType, { ...left, target: [0, 0, half - 2, height] });
  drawPlate(context, rightType, { ...right, target: [half + 2, 0, half - 2, height] });
}

function drawPowerOfTwo(context) {
  const { width, height } = context.canvas;
  context.fillStyle = '#0b49b5';
  context.fillRect(0, 0, width, height);
  drawPlate(context, 'std', { target: [16, 28, width - 32, (width - 32) / 4] });
  context.fillStyle = '#fff';
  context.font = '600 25px "Golos Text", sans-serif';
  context.textAlign = 'center';
  context.fillText('2048 × 512', width / 2, height - 24);
}

function drawCorner(context) {
  const { width, height } = context.canvas;
  const cell = 18;
  for (let column = 0; column * cell < width; column++) {
    for (let row = 0; row * cell < height; row++) {
      context.fillStyle = (column + row) % 2 ? '#c4cbd6' : '#fff';
      context.fillRect(column * cell, row * cell, cell, cell);
    }
  }
  drawPlate(context, 's80q', { scale: 2, holes: true, crop: [-6, -5, 58, 36] });
}

function drawScale(context) {
  const crop = [112, 20, 16, 20.4];
  context.imageSmoothingEnabled = false;
  drawPair(
    context,
    ['pstd', { map: 'diffuse', scale: 0.5, crop }],
    ['pstd', { map: 'diffuse', scale: 3, crop }],
  );
}

/** Один номер, поділений на чотири карти. */
function drawAllMaps(context) {
  const { width, height } = context.canvas;
  ['lit', 'diffuse', 'normal', 'height'].forEach((map, i) => {
    drawPlate(context, 'std', {
      map,
      crop: [i * 130, 0, 130, 112],
      target: [(i * width) / 4, 0, width / 4, height],
    });
  });
}

const START_OF_PLATE = [50, 6, 230, 100];
const FIRST_LETTERS = [52, 6, 115, 100];
const NORMAL_SAMPLE = [53, 14, 150, 84];
const RELIEF_SAMPLE = [58, 17, 64, 80];
const SCREW = [135, 5.5, 18, 22.3];

/** Ключ — значення data-figure на <canvas>. */
const FIGURES = {
  modern: (context) => drawPlate(context, 'std'),
  black: (context) => drawPlate(context, 's59'),
  clean: (context) => drawPlate(context, 's80q'),
  worn: (context) => drawPlate(context, 's80q', { screws: 'ph', rust: 0.45, dirt: 0.3 }),

  diffuse: (context) => drawPlate(context, 'std', { map: 'diffuse', crop: START_OF_PLATE }),
  normal: (context) => drawPlate(context, 'std', { map: 'normal', crop: START_OF_PLATE }),
  height: (context) => drawPlate(context, 'std', { map: 'height', crop: START_OF_PLATE }),
  copies: (context) =>
    drawPair(
      context,
      ['std', { map: 'diffuse', crop: FIRST_LETTERS }],
      ['std', { map: 'normal', crop: FIRST_LETTERS }],
    ),

  squashed: (context) => drawPlate(context, 'std'),
  fitting: (context) => drawPlate(context, 'square'),
  opengl: (context) =>
    drawPlate(context, 'std', { map: 'normal', scale: 2, normalFormat: 'gl', crop: NORMAL_SAMPLE }),
  directx: (context) =>
    drawPlate(context, 'std', { map: 'normal', scale: 2, normalFormat: 'dx', crop: NORMAL_SAMPLE }),

  scale: drawScale,
  relief: (context) =>
    drawPair(
      context,
      ['std', { map: 'normal', scale: 2, reliefHeight: 0.4, crop: RELIEF_SAMPLE }],
      ['std', { map: 'normal', scale: 2, reliefHeight: 4.5, crop: RELIEF_SAMPLE }],
    ),
  powerOfTwo: drawPowerOfTwo,
  corner: drawCorner,
  screws: (context) =>
    drawPair(
      context,
      ['s80q', { scale: 2, screws: 'ph', crop: SCREW }],
      ['s80q', { scale: 2, screws: 'hex', crop: SCREW }],
    ),
  wear: (context) =>
    drawPair(
      context,
      ['std', { dirt: 0.75, crop: [62, 50, 48, 60] }],
      ['s80q', { screws: 'ph', rust: 0.6, dirt: 0.3, crop: [0, 90, 64, 80] }],
    ),
  maps: drawAllMaps,
};

/** Спершу малюємо видиму мову, друга бере вже готові малюнки. */
async function drawFigures() {
  await emblemsReady;
  const canvases = [...byId('guide').querySelectorAll('canvas')];
  const visible = canvases.filter((canvas) => canvas.offsetWidth);
  const hidden = canvases.filter((canvas) => !canvas.offsetWidth);
  const finished = {};

  for (const canvas of [...visible, ...hidden]) {
    const { figure } = canvas.dataset;
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    if (finished[figure]) {
      context.drawImage(finished[figure], 0, 0, canvas.width, canvas.height);
      continue;
    }
    FIGURES[figure](context);
    finished[figure] = canvas;
    await pause();
  }
}

export function initGuide() {
  const guide = byId('guide');
  let hasFigures = false;

  byId('guideButton').addEventListener('click', () => {
    guide.showModal();
    guide.scrollTop = 0;
    if (!hasFigures) drawFigures();
    hasFigures = true;
  });

  byId('guideClose').addEventListener('click', () => guide.close());

  // клік повз панель
  guide.addEventListener('mousedown', (event) => {
    if (event.target === guide && event.clientX < guide.getBoundingClientRect().left) guide.close();
  });
}
