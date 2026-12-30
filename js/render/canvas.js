export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Контекст для полотен, з яких потім читаємо пікселі. */
const readableContext = (canvas) => canvas.getContext('2d', { willReadFrequently: true });

/** Порожнє полотно розміром з текстуру, на якому малюють у міліметрах. */
export function createLayer({ width, height, scaleX, scaleY }) {
  const context = readableContext(createCanvas(width, height));
  context.scale(scaleX, scaleY);
  return context;
}

export function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

/** Прозорість кожного пікселя, 0–1. */
export function readAlpha({ canvas }) {
  const { width, height } = canvas;
  const pixels = readableContext(canvas).getImageData(0, 0, width, height).data;
  const alpha = new Float32Array(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4 + 3] / 255;
  return alpha;
}

/** Розмиття, близьке до гаусового: три проходи середнім по віконцю. */
export function blur(source, width, height, radiusX, radiusY) {
  let input = source;
  let output = new Float32Array(width * height);

  for (let pass = 0; pass < 3; pass++) {
    if (radiusX) {
      for (let y = 0; y < height; y++) blurLine(input, output, y * width, 1, width, radiusX);
      [input, output] = [output, input];
    }
    if (radiusY) {
      for (let x = 0; x < width; x++) blurLine(input, output, x, width, height, radiusY);
      [input, output] = [output, input];
    }
  }
  return input;
}

function blurLine(input, output, start, step, length, radius) {
  const weight = 1 / (2 * radius + 1);
  const last = length - 1;
  let sum = input[start] * (radius + 1);
  for (let i = 1; i <= radius; i++) sum += input[start + Math.min(i, last) * step];

  for (let i = 0; i < length; i++) {
    output[start + i * step] = sum * weight;
    const entering = input[start + Math.min(i + radius + 1, last) * step];
    const leaving = input[start + Math.max(i - radius, 0) * step];
    sum += entering - leaving;
  }
}

/** Стандартне відхилення одного проходу blur із таким радіусом. */
export const blurSigma = (radius) => Math.sqrt(((2 * radius + 1) ** 2 - 1) / 4);
