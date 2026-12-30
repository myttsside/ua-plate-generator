import { byId } from './dom.js';
import { createPicker } from './picker.js';

const COATS_IN_FILE = 27; // герби в assets/coats-of-arms.webp, порядок як у REGIONS

/** Онлайн-коди мають логотипи замість гербів. */
const LOGOS = { 27: 'diia', 28: 'driver-account' };

function renderCoat(region) {
  if (LOGOS[region]) return `<i class="coat ${LOGOS[region]}" aria-hidden="true"></i>`;
  const position = (region / (COATS_IN_FILE - 1)) * 100;
  return `<i class="coat" aria-hidden="true" style="background-position-x: ${position}%"></i>`;
}

/** Показує вибраний регіон на кнопці списку. */
export function showSelectedRegion() {
  const select = byId('region');
  byId('regionButton').querySelector('.coat').outerHTML = renderCoat(select.value);
  byId('regionName').textContent = select.selectedOptions[0].text;
}

const renderOption = ({ value, text }, selected) => `
  <div class="picker-option" role="option" id="region-${value}"
       data-value="${value}" aria-selected="${value === selected}">
    ${renderCoat(value)}<span>${text}</span>
  </div>`;

export function initRegionPicker() {
  createPicker('region', {
    renderOptions: (selected) => {
      const options = [...byId('region').options].map((option) => renderOption(option, selected));
      return `<div class="picker-grid" role="presentation">${options.join('')}</div>`;
    },
  });
}
