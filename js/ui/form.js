// Форма: які поля показати для типу знака, перевірка введеного та збереження стану.

import { OLD_SERIES_LETTERS, SHARED_LETTERS, normalize } from '../data/alphabet.js';
import { PLATE_TYPES, groupsFor } from '../data/plate-types.js';
import { REGIONS } from '../data/regions.js';
import { VANITY } from '../data/official-fonts.js';
import { holesOf } from '../render/mounting.js';
import { byId, fieldValue } from './dom.js';
import { showSelectedRegion } from './region-picker.js';
import { translate } from './settings.js';
import { loadJson, saveJson } from './storage.js';
import { showSelectedType } from './type-picker.js';

const STORAGE_KEY = 'uaPlate';

const DEFAULT_STATE = {
  vehicle: 'car',
  type: 'std',
  region: '0',
  code: 'AA',
  dealer: '1',
  status: 'CD',
  country: '014',
  number: '1234',
  letter: 'А',
  series: 'AB',
  seriesSelect: 'AD',
  military: 'A9',
  text: 'КОЗАК',
  service: 'E',
  symbol: 'coat',
  font: 'ua',
  scale: '2',
  format: 'dds',
  copies: false,
  heightMap: false,
  powerOfTwo: false,
  transparent: true,
  holes: false,
  screws: '',
  dirt: '0',
  rust: '0',
  seed: '1',
  reliefHeight: '1.5',
  normalFormat: 'ac',
};

/** Назви полів, під якими сайт зберігав стан до поділу коду на файли. */
const OLD_FIELD_NAMES = {
  veh: 'vehicle',
  dk: 'status',
  num: 'number',
  let: 'letter',
  serSel: 'seriesSelect',
  mil: 'military',
  svc: 'service',
  sym: 'symbol',
  fmt: 'format',
  hmap: 'heightMap',
  pot: 'powerOfTwo',
  alpha: 'transparent',
  scr: 'screws',
  dep: 'reliefHeight',
  nf: 'normalFormat',
};

/** Після зміни цих полів змінюється набір або вміст інших. */
const FIELDS_THAT_CHANGE_FORM = ['vehicle', 'type', 'region', 'code', 'font', 'symbol', 'screws'];

const SERVICES = 'EBGCS';
const TEXT_SAMPLES = ['КОЗАК', 'МАВКА', 'ЛЬВІВ', 'ҐАЗДА', 'ШТОРМ', 'TURBO', 'ЧУМАК', 'ЇЖАК'];
const CLOSED_COUNTRY_CODES = ['001', '016'];

/** Вибраний шрифт пам'ятаємо, навіть якщо поточний тип його не дозволяє. */
let preferredFont = 'ua';

const currentType = () => PLATE_TYPES[fieldValue('type')];
const hasField = (type, name) => type.fields.includes(name);
const spaced = (letters) => [...letters].join(' ');

/* ---------- списки ---------- */

/** Заповнює <select>: options — [значення, назва]; selected лишається, якщо таке значення є. */
function fillSelect(id, options, selected) {
  const select = byId(id);
  select.innerHTML = options
    .map(([value, name]) => `<option value="${value}">${translate(name)}</option>`)
    .join('');
  if (options.some(([value]) => value === selected)) select.value = selected;
}

const sameNames = (values) => values.map((value) => [value, value]);

/** Регіони, у яких такі знаки справді видавали. */
function regionOptions(type) {
  return REGIONS.map((region, index) => [String(index), region.name]).filter(([index]) => {
    if (type.seriesByRegion) return type.seriesByRegion[index];
    if (type.needsRegionNumber || type.old) return REGIONS[index].number;
    return true;
  });
}

function regionCodes(type, region) {
  if (type.seriesByRegion) return (type.seriesByRegion[region] || '').split(' ').filter(Boolean);
  const { codes } = REGIONS[region];
  return type.old ? codes.slice(0, 1) : codes; // на знаках 2004–2015 лише перші коди
}

function fontOptions(type) {
  const options = [
    ['ua', type.allowsVanityFont ? 'Український, як на звичайних знаках' : 'Український, за наказом МВС'],
  ];
  if (type.allowsVanityFont) options.push(['im', 'Український іменний, як на знаках з 2020']);
  if (type.allowsFeFont) options.push(['fe', 'Німецький FE-Schrift']);
  return options;
}

/* ---------- правила ---------- */

/** Нові коди мотоциклів і мопедів бувають лише з новими серіями. */
function isSeriesAllowed(type, series) {
  if (!type.seriesPattern.test(series)) return false;
  const { number, codes } = REGIONS[fieldValue('region')];
  const isNewCode = !number || codes.indexOf(fieldValue('code')) > 1;
  return !(type.newSeriesPattern && isNewCode && !type.newSeriesPattern.test(series));
}

const isLetterAllowed = (type, letter) => [...type.letters].some((allowed) => normalize(allowed) === letter);

function checkNumber(type, { number }) {
  if (!hasField(type, 'number')) return '';
  const { digits } = type;
  if (!new RegExp(`^\\d{${digits}}$`).test(number)) {
    return translate(digits === 5 ? 'Введіть 5 цифр.' : 'Введіть # цифри.').replace('#', digits);
  }
  return Number(number) ? '' : translate('Номерів із самих нулів не видають.');
}

function checkLetter(type, { letter }) {
  if (!hasField(type, 'letter')) return '';
  if (letter.length === 1 && isLetterAllowed(type, letter)) return '';
  return `${translate('Літера серії: одна з')} ${spaced(type.letters)}.`;
}

function checkCountry(type, { country, status }) {
  if (!hasField(type, 'country')) return '';
  if (!/^[0-3]\d\d$/.test(country) || !Number(country)) {
    return translate('Код представництва: три цифри, від 001 до 399.');
  }
  if (!hasField(type, 'status')) return '';
  if (CLOSED_COUNTRY_CODES.includes(country)) {
    return translate('Коди 001 (Росія) і 016 (КНДР) не діють з 2022 року, а ці знаки видають з 2026.');
  }
  if (status === 'CC' && country[0] === '2') {
    return translate('CC мають почесні консульства держав, а 200–299 це міжнародні організації.');
  }
  return '';
}

function checkSeries(type, { series, code }) {
  if (!hasField(type, 'series') || isSeriesAllowed(type, series)) return '';
  if (type.seriesPattern.test(series)) {
    const message = translate('Код # видають лише з новими серіями.').replace('#', code);
    return `${message} ${translate(type.hint)}.`;
  }
  if (type.hint) return `${translate('Такої серії для цього типу немає.')} ${translate(type.hint)}.`;
  return `${translate('Серія: дві літери з')} ${spaced(SHARED_LETTERS)}.`;
}

function checkMilitary(type, { military }) {
  if (!hasField(type, 'military') || /^([ABEKHPCTIMOX]\d|Г2)$/.test(military)) return '';
  return translate(
    'Військова серія: літера А, В, Е, К, Н, Р, С, Т, І, М, О або Х і цифра, наприклад А9, або Г2.',
  );
}

function checkText(type, { text }) {
  if (!hasField(type, 'text')) return '';
  const isValid = text && [...text].every((char) => char === ' ' || VANITY[char]);
  return isValid ? '' : translate('Напис: від 1 до 8 літер або цифр.');
}

/** Поле → перевірка. Повідомлення показуємо в цьому самому порядку. */
const CHECKS = {
  number: checkNumber,
  letter: checkLetter,
  country: checkCountry,
  series: checkSeries,
  military: checkMilitary,
  text: checkText,
};

/* ---------- вигляд форми ---------- */

/** Приводить форму до вибраного типу. saved — значення, які треба відновити. */
export function updateForm(saved = {}) {
  const typeOptions = groupsFor(fieldValue('vehicle'))
    .flatMap(({ keys }) => keys)
    .map((key) => [key, PLATE_TYPES[key].name]);
  fillSelect('type', typeOptions, saved.type ?? fieldValue('type'));
  showSelectedType();

  const type = currentType();
  fillSelect('region', regionOptions(type), saved.region ?? fieldValue('region'));
  showSelectedRegion();
  fillSelect('code', sameNames(regionCodes(type, fieldValue('region'))), saved.code ?? fieldValue('code'));
  if (type.seriesList) {
    fillSelect('seriesSelect', sameNames(type.seriesList), saved.seriesSelect ?? fieldValue('seriesSelect'));
  }

  for (const element of document.querySelectorAll('[data-field]')) {
    element.hidden = !hasField(type, element.dataset.field);
  }

  if (saved.font) preferredFont = saved.font;
  fillSelect('font', fontOptions(type), preferredFont);
  byId('font').parentElement.hidden = !type.allowsFeFont;

  if (hasField(type, 'symbol')) {
    fillSelect('symbol', type.symbols, saved.symbol ?? fieldValue('symbol'));
    if (['ua', 'oldua'].includes(fieldValue('symbol'))) byId('region').parentElement.hidden = true;
  }

  updateNotes(type);
  updateNumberField(type, Boolean(saved.number));
  replaceForbiddenLetters(type);
}

function updateNotes(type) {
  const hasHoles = holesOf(type).length > 0;
  const hasScrews = Boolean(fieldValue('screws'));
  byId('rustField').hidden = !type.steel;
  byId('holes').disabled = !hasHoles || hasScrews;
  byId('holesMissing').hidden = hasHoles;
  byId('holesCovered').hidden = !hasHoles || !hasScrews;
  byId('screwsNote').hidden = hasHoles || !hasScrews;
  byId('feFontNote').hidden = !(hasField(type, 'text') && fieldValue('font') === 'fe');
  byId('seriesNote').textContent = type.hint
    ? translate(type.hint)
    : `${translate('Літери')} ${spaced(SHARED_LETTERS)}`;
}

/** Підганяє вже введений номер під нову кількість цифр. */
function updateNumberField(type, keepShort) {
  const { digits } = type;
  const field = byId('number');
  const labels = { 3: 'Порядковий номер (3 цифри)', 4: 'Цифри (4)', 5: 'Цифри (5)' };
  field.maxLength = digits;
  byId('numberLabel').textContent = translate(labels[digits]);

  if (field.value.length > digits) {
    field.value = digits === 4 ? field.value.slice(1) : field.value.slice(0, digits);
  } else if (field.value.length === digits - 1 && digits > 3 && !keepShort) {
    field.value = `0${field.value}`;
  }
}

/** Літери, дозволені на попередньому типі, тут можуть бути заборонені. */
function replaceForbiddenLetters(type) {
  if (type.letters && !isLetterAllowed(type, normalize(fieldValue('letter')))) byId('letter').value = 'А';
  const series = normalize(fieldValue('series'));
  if (/^[A-Z]{2}$/.test(series) && !isSeriesAllowed(type, series)) byId('series').value = type.defaultSeries;
}

/* ---------- читання ---------- */

/** Збирає номер із форми й показує помилки введення. */
export function readPlate() {
  const typeKey = fieldValue('type');
  const type = PLATE_TYPES[typeKey];
  const data = {
    number: fieldValue('number'),
    code: normalize(fieldValue('code')),
    series: type.seriesList ? fieldValue('seriesSelect') : normalize(fieldValue('series')),
    letter: normalize(fieldValue('letter')),
    regionNumber: hasField(type, 'dealer') ? `T${fieldValue('dealer')}` : REGIONS[fieldValue('region')].number,
    country: fieldValue('country'),
    status: fieldValue('status'),
    service: fieldValue('service'),
    symbol: hasField(type, 'symbol') ? fieldValue('symbol') : '',
    military: normalize(fieldValue('military')),
    text: normalize(fieldValue('text')).trim(),
    feFont: fieldValue('font') === 'fe',
    vanityFont: fieldValue('font') === 'im',
  };

  const errors = [];
  for (const [field, check] of Object.entries(CHECKS)) {
    const message = check(type, data);
    byId(field).classList.toggle('invalid', Boolean(message));
    if (message) errors.push(message);
  }
  byId('errors').textContent = errors.join(' ');

  return { typeKey, type, data, isValid: !errors.length };
}

export const readOptions = () => ({
  scale: Number(fieldValue('scale')),
  format: fieldValue('format'),
  includeCopies: fieldValue('copies'),
  includeHeight: fieldValue('heightMap'),
  powerOfTwo: fieldValue('powerOfTwo'),
  transparent: fieldValue('transparent'),
  holes: fieldValue('holes'),
  screws: fieldValue('screws'),
  dirt: fieldValue('dirt') / 100,
  rust: fieldValue('rust') / 100,
  seed: fieldValue('seed'),
  reliefHeight: Number(fieldValue('reliefHeight')),
  normalFormat: fieldValue('normalFormat'),
});

/* ---------- стан ---------- */

function applyState(state) {
  for (const [id, value] of Object.entries(state)) {
    const field = byId(id);
    if (field.type === 'checkbox') field.checked = value;
    else field.value = value;
  }
  updateForm(state);
}

export function restoreForm() {
  const saved = Object.fromEntries(
    Object.entries(loadJson(STORAGE_KEY))
      .map(([name, value]) => [OLD_FIELD_NAMES[name] ?? name, value])
      .filter(([name]) => name in DEFAULT_STATE),
  );
  const state = { ...DEFAULT_STATE, ...saved };
  const isUsable = PLATE_TYPES[state.type]?.vehicle === state.vehicle;
  applyState(isUsable ? state : DEFAULT_STATE);
}

export const saveForm = () =>
  saveJson(STORAGE_KEY, Object.fromEntries(Object.keys(DEFAULT_STATE).map((id) => [id, fieldValue(id)])));

/* ---------- випадковий номер ---------- */

const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];
const randomInteger = (from, to) => from + Math.floor(Math.random() * (to - from + 1));

function randomCountry() {
  const code = String(randomInteger(2, 98)).padStart(3, '0');
  return CLOSED_COUNTRY_CODES.includes(code) ? randomCountry() : code;
}

function randomSeries(type) {
  const series = pickRandom(type.firstLetters) + pickRandom(SHARED_LETTERS);
  return isSeriesAllowed(type, series) ? series : randomSeries(type);
}

function fillRandomly() {
  const type = currentType();
  const region = pickRandom(byId('region').options).value;
  byId('region').value = region;
  byId('number').value = String(randomInteger(1, 10 ** type.digits - 1)).padStart(type.digits, '0');
  updateForm({
    region,
    code: pickRandom(regionCodes(type, region)),
    ...(type.seriesList && { seriesSelect: pickRandom(type.seriesList) }),
  });

  byId('letter').value = pickRandom(type.letters || OLD_SERIES_LETTERS);
  byId('series').value = randomSeries(type);
  if (hasField(type, 'service')) byId('service').value = pickRandom(SERVICES);
  byId('dealer').value = pickRandom('0123456789');
  byId('country').value = randomCountry();
  byId('military').value = pickRandom('ABEKHPCT') + pickRandom('123456789');
  byId('text').value = pickRandom(TEXT_SAMPLES);
}

/* ---------- події ---------- */

export function initForm({ onChange }) {
  fillSelect('dealer', [...'0123456789'].map((digit) => [digit, `T${digit}`]), '1');

  document.querySelector('main').addEventListener('input', ({ target }) => {
    if (target.id === 'font') preferredFont = target.value;
    if (FIELDS_THAT_CHANGE_FORM.includes(target.id)) updateForm();
    onChange();
  });

  byId('randomButton').addEventListener('click', () => {
    fillRandomly();
    onChange();
  });

  byId('newSpotsButton').addEventListener('click', () => {
    byId('seed').value = randomInteger(1, 99999);
    onChange();
  });

  byId('resetButton').addEventListener('click', () => {
    byId('agree').checked = false;
    applyState(DEFAULT_STATE);
    onChange();
  });
}
