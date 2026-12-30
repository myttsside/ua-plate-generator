// Зразки номерів для мініатюр та інструкції.

import { normalize } from '../data/alphabet.js';
import { PLATE_TYPES } from '../data/plate-types.js';
import { REGIONS } from '../data/regions.js';
import { createCanvas } from '../render/canvas.js';
import { renderPlate } from '../render/plate.js';

/** Правдоподібні дані для будь-якого типу знака. */
export function sampleData(type) {
  const seriesFromList = type.seriesList?.includes('AD') ? 'AD' : type.seriesList?.[0];
  return {
    number: '12345'.slice(0, type.digits),
    code: type.seriesByRegion ? normalize(type.seriesByRegion[0].slice(0, 2)) : 'AA',
    series: seriesFromList || type.defaultSeries,
    letter: 'A',
    regionNumber: type.fields.includes('dealer') ? 'T1' : REGIONS[0].number,
    country: '014',
    status: 'CD',
    service: 'E',
    symbol: type.symbols ? type.symbols[0][0] : '',
    military: normalize('A9'),
    text: normalize('КОЗАК'),
  };
}

const THUMBNAIL_WIDTH = 112;
const THUMBNAIL_HEIGHT = 44;
const PIXEL_RATIO = 2;
const thumbnails = {};

export const hasThumbnail = (typeKey) => typeKey in thumbnails;

/** Мініатюра типу; кожну малюємо лише раз. */
export function getThumbnail(typeKey) {
  thumbnails[typeKey] ??= drawThumbnail(PLATE_TYPES[typeKey]);
  return copyCanvas(thumbnails[typeKey]);
}

function drawThumbnail(type) {
  const [width, height] = type.size;
  const options = { scale: width > 400 ? 0.9 : 1.2, powerOfTwo: false, transparent: true, holes: false };
  let image = renderPlate({ type, data: sampleData(type) }, options).diffuse;

  // зменшуємо поступово, щоб дрібні літери лишалися чіткими
  const targetWidth = Math.round(Math.min(THUMBNAIL_WIDTH, (THUMBNAIL_HEIGHT * width) / height) * PIXEL_RATIO);
  while (image.width > targetWidth) {
    const nextWidth = Math.max(targetWidth, Math.ceil(image.width / 2));
    const smaller = createCanvas(nextWidth, Math.round((nextWidth * height) / width));
    const context = smaller.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, smaller.width, smaller.height);
    image = smaller;
  }
  return image;
}

export function copyCanvas(source, target = createCanvas(1, 1)) {
  target.width = source.width;
  target.height = source.height;
  target.getContext('2d').drawImage(source, 0, 0);
  return target;
}
