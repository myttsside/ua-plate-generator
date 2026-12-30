// Великий перегляд номера вгорі сторінки.

import { createMap } from '../render/maps.js';
import { renderPlate, textureSize } from '../render/plate.js';
import { byId, fieldValue } from './dom.js';
import { readOptions, readPlate, saveForm } from './form.js';
import { copyCanvas } from './samples.js';
import { translate } from './settings.js';

let visibleMap = 'lit';
let scheduledFrame = 0;

export const getVisibleMap = () => visibleMap;

/** Масштаб перегляду: малі знаки малюємо більшими, щоб на екрані вони були чіткими. */
function previewScale([width]) {
  if (width > 400) return 1;
  return width > 250 ? 1.6 : 2.2;
}

function draw() {
  scheduledFrame = 0;
  const plate = readPlate();
  const options = readOptions();

  const previewOptions = { ...options, scale: previewScale(plate.type.size), powerOfTwo: false };
  copyCanvas(createMap(renderPlate(plate, previewOptions), visibleMap, previewOptions), byId('preview'));

  showValues(plate.type, options);
  updateDownloadButtons(plate.isValid);
  saveForm();
}

function showValues(type, options) {
  const language = document.documentElement.lang;
  const relief = options.reliefHeight.toLocaleString(language, { minimumFractionDigits: 1 });
  byId('dirtValue').textContent = `${fieldValue('dirt')} %`;
  byId('rustValue').textContent = `${fieldValue('rust')} %`;
  byId('reliefValue').textContent = `${relief} ${translate('мм')}`;
  byId('newSpotsButton').hidden = !(options.dirt || (type.steel && options.rust));

  const [width, height] = textureSize(type, options);
  byId('dimensions').textContent =
    `${type.size[0]} × ${type.size[1]} ${translate('мм, текстура')} ${width} × ${height} px`;
}

export function updateDownloadButtons(isValid) {
  const isBlocked = !(isValid && fieldValue('agree'));
  byId('downloadAll').disabled = isBlocked;
  byId('downloadMap').disabled = isBlocked;
}

/** Перемальовує перегляд у найближчому кадрі; кілька змін поспіль дають один кадр. */
export function schedulePreview() {
  scheduledFrame ||= requestAnimationFrame(draw);
}

export function initPreview() {
  byId('mapTabs').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    visibleMap = button.dataset.map;
    for (const tab of byId('mapTabs').children) tab.setAttribute('aria-pressed', tab === button);
    schedulePreview();
  });
}
