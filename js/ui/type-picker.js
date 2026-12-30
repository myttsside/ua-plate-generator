import { PLATE_TYPES, groupOf, groupsFor } from '../data/plate-types.js';
import { emblemsReady } from '../render/emblems.js';
import { byId, pause } from './dom.js';
import { createPicker } from './picker.js';
import { copyCanvas, getThumbnail, hasThumbnail } from './samples.js';
import { translate } from './settings.js';

/** У цих групах назва типу сама по собі незрозуміла, тому показуємо її разом із групою. */
const GROUPS_IN_NAME = /^(Іменні|Старі|Транзитні|Дипломатичні|З євро|Міліція|Україна|СРСР)/;
const ERA_GROUPS = /^(Україна|СРСР)/;

const lowerFirst = (text) => text.replace(/^.(?![A-Z])/, (char) => char.toLowerCase());

function fullName(typeKey) {
  const group = groupOf(typeKey);
  const name = translate(PLATE_TYPES[typeKey].name);
  if (!GROUPS_IN_NAME.test(group) || typeKey === 'dipsq') return name;
  const prefix = translate(ERA_GROUPS.test(group) ? group : group.split(',')[0]);
  return `${prefix}: ${lowerFirst(name)}`;
}

/** Показує вибраний тип на кнопці списку. */
export function showSelectedType() {
  const typeKey = byId('type').value;
  byId('typeName').textContent = fullName(typeKey);

  const draw = () => {
    if (byId('type').value !== typeKey) return; // поки вантажилась емблема, вибрали інший тип
    copyCanvas(getThumbnail(typeKey), byId('typeButton').querySelector('canvas'));
  };
  if (PLATE_TYPES[typeKey].emblem) emblemsReady.then(draw);
  else draw();
}

const renderOption = (key, selected) => `
  <div class="picker-option" role="option" id="type-${key}"
       data-value="${key}" aria-selected="${key === selected}">
    <i></i><span>${translate(PLATE_TYPES[key].name)}</span>
  </div>`;

const renderGroup = ({ name, keys }, index, selected) => `
  <div role="group" aria-labelledby="typeGroup${index}">
    <h3 id="typeGroup${index}">${translate(name)}</h3>
    <div class="picker-grid">${keys.map((key) => renderOption(key, selected)).join('')}</div>
  </div>`;

/** Мініатюри малюємо по одній, щоб список відкривався одразу. */
async function drawThumbnails(options) {
  await emblemsReady;
  for (const option of options) {
    if (!option.isConnected) return;
    if (!hasThumbnail(option.dataset.value)) await pause();
    option.firstElementChild.replaceChildren(getThumbnail(option.dataset.value));
  }
}

export function initTypePicker() {
  createPicker('type', {
    renderOptions: (selected) =>
      groupsFor(byId('vehicle').value)
        .map((group, index) => renderGroup(group, index, selected))
        .join(''),
    onOpen: drawThumbnails,
  });
}
