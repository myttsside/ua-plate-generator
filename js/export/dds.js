// DDS без стиснення, B8G8R8A8, з усіма mip-рівнями.

import { hexToRgb } from '../render/math.js';

const HEADER_SIZE = 128;

/** kind — вид карти; background — колір знака, яким заповнюємо прозорі кути. */
export function encodeDds(canvas, kind, background) {
  const { width, height } = canvas;
  const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  if (kind === 'diffuse') fillTransparent(pixels, hexToRgb(background));

  const levels = createMipLevels(pixels, width, height, kind === 'normal');
  const file = new Uint8Array(HEADER_SIZE + levels.reduce((sum, level) => sum + level.length, 0));
  writeHeader(new DataView(file.buffer), width, height, levels.length);

  let offset = HEADER_SIZE;
  for (const level of levels) {
    for (let i = 0; i < level.length; i += 4) {
      file[offset++] = level[i + 2];
      file[offset++] = level[i + 1];
      file[offset++] = level[i];
      file[offset++] = level[i + 3];
    }
  }
  return file;
}

/** Під прозорими кутами лишаємо колір знака, щоб у грі не було темної облямівки. */
function fillTransparent(pixels, [r, g, b]) {
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]) continue;
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
  }
}

function createMipLevels(pixels, width, height, areNormals) {
  const levels = [pixels];
  while (width > 1 || height > 1) {
    pixels = halve(pixels, width, height);
    if (areNormals) normalize(pixels);
    width = Math.max(1, width >> 1);
    height = Math.max(1, height >> 1);
    levels.push(pixels);
  }
  return levels;
}

function halve(source, width, height) {
  const newWidth = Math.max(1, width >> 1);
  const newHeight = Math.max(1, height >> 1);
  const result = new Uint8ClampedArray(newWidth * newHeight * 4);

  for (let y = 0; y < newHeight; y++) {
    const top = 2 * y * width;
    const bottom = Math.min(2 * y + 1, height - 1) * width;
    for (let x = 0; x < newWidth; x++) {
      const left = 2 * x;
      const right = Math.min(2 * x + 1, width - 1);
      const target = (y * newWidth + x) * 4;
      for (let channel = 0; channel < 4; channel++) {
        result[target + channel] =
          (source[(top + left) * 4 + channel] +
            source[(top + right) * 4 + channel] +
            source[(bottom + left) * 4 + channel] +
            source[(bottom + right) * 4 + channel]) /
          4;
      }
    }
  }
  return result;
}

/** Після усереднення нормалі коротшають, тому повертаємо їм довжину 1. */
function normalize(pixels) {
  for (let i = 0; i < pixels.length; i += 4) {
    const x = pixels[i] - 127.5;
    const y = pixels[i + 1] - 127.5;
    const z = pixels[i + 2] - 127.5;
    const scale = 127.5 / Math.hypot(x, y, z);
    pixels[i] = x * scale + 127.5;
    pixels[i + 1] = y * scale + 127.5;
    pixels[i + 2] = z * scale + 127.5;
  }
}

function writeHeader(view, width, height, mipCount) {
  const fields = {
    0: 0x20534444, // 'DDS '
    4: 124, // розмір заголовка
    8: 0x2100f, // caps | height | width | pitch | pixelformat | mipmapcount
    12: height,
    16: width,
    20: width * 4, // байтів у рядку
    28: mipCount,
    76: 32, // розмір опису пікселя
    80: 0x41, // RGB з альфою
    88: 32, // бітів на піксель
    92: 0xff0000, // маски R, G, B, A
    96: 0xff00,
    100: 0xff,
    104: 0xff000000,
    108: mipCount > 1 ? 0x401008 : 0x1000, // texture | mipmap | complex
  };
  for (const [offset, value] of Object.entries(fields)) view.setUint32(Number(offset), value, true);
}
