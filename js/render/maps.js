import { createCanvas } from './canvas.js';
import { SHEET } from './relief.js';

/**
 * Полотно однієї карти: 'diffuse', 'normal', 'height' або 'lit' — готовий вигляд зі світлом.
 * plate — результат renderPlate.
 */
export function createMap(plate, kind, options) {
  if (kind === 'diffuse') return plate.diffuse;

  const canvas = createCanvas(plate.width, plate.height);
  const context = canvas.getContext('2d');
  if (kind === 'lit') context.drawImage(plate.diffuse, 0, 0);

  const image = context.getImageData(0, 0, plate.width, plate.height);
  const paint = { lit: paintLight, height: paintHeight, normal: paintNormals }[kind];
  paint(image.data, plate, options);
  context.putImageData(image, 0, 0);
  return canvas;
}

function paintLight(pixels, plate, { reliefHeight }) {
  forEachNormal(plate, reliefHeight, (index, x, y, z) => {
    const facing = (x * -0.45 + y * 0.6 + z * 0.66) / 0.66;
    const light = Math.min(1.5, 0.45 + 0.55 * facing);
    const shine = Math.max(0, facing - 1) * 34;
    for (let i = index * 4; i < index * 4 + 3; i++) pixels[i] = pixels[i] * light + shine;
  });
}

function paintHeight(pixels, { heights }) {
  const highest = heights.reduce((max, value) => (value > max ? value : max), 1);
  heights.forEach((value, index) => {
    const i = index * 4;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = (value / highest) * 255;
    pixels[i + 3] = 255;
  });
}

/** Assetto Corsa має обернений червоний канал, DirectX — обернений зелений. */
function paintNormals(pixels, plate, { reliefHeight, normalFormat }) {
  const signX = normalFormat === 'ac' ? -1 : 1;
  const signY = normalFormat === 'dx' ? -1 : 1;
  forEachNormal(plate, reliefHeight, (index, x, y, z) => {
    const i = index * 4;
    pixels[i] = 127.5 + signX * x * 127.5;
    pixels[i + 1] = 127.5 + signY * y * 127.5;
    pixels[i + 2] = 127.5 + z * 127.5;
    pixels[i + 3] = 255;
  });
}

/** Нахил справжній: скільки мм висоти припадає на мм ширини. */
function forEachNormal({ width, height, heights, scaleX, scaleY }, reliefHeight, callback) {
  const strengthX = ((reliefHeight / (1 - SHEET)) * scaleX) / 2;
  const strengthY = ((reliefHeight / (1 - SHEET)) * scaleY) / 2;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    const above = Math.max(y - 1, 0) * width;
    const below = Math.min(y + 1, height - 1) * width;
    for (let x = 0; x < width; x++) {
      const left = heights[row + Math.max(x - 1, 0)];
      const right = heights[row + Math.min(x + 1, width - 1)];
      const slopeX = (left - right) * strengthX;
      const slopeY = (heights[below + x] - heights[above + x]) * strengthY;
      const length = 1 / Math.hypot(slopeX, slopeY, 1);
      callback(row + x, slopeX * length, slopeY * length, length);
    }
  }
}
