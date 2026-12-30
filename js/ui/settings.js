// Мова й тема сайту.

import { ENGLISH } from '../data/translations.js';
import { byId } from './dom.js';
import { loadJson, saveJson } from './storage.js';

const STORAGE_KEY = 'uaPlateUI'; // цей самий ключ читає скрипт теми в <head>
const settings = loadJson(STORAGE_KEY);
const root = document.documentElement;

/** Текст поточною мовою. Ключ — український текст. */
export const translate = (text) => (settings.lang === 'en' ? (ENGLISH[text] ?? text) : text);

/* ---------- мова ---------- */

/** Тексти сторінки, для яких є переклад. */
function collectTexts() {
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.data.trim().replace(/\s+/g, ' ');
    if (ENGLISH[text]) texts.push({ node, text });
  }
  return texts;
}

const texts = collectTexts();

/** Зберігає пробіли навколо тексту, щоб слова не злипалися із сусідніми елементами. */
function setText(node, text) {
  const [, before, after] = node.data.match(/^(\s*)[^]*?(\s*)$/);
  node.data = before + text + after;
}

const setLabel = (element, text) => element.setAttribute('aria-label', translate(text));

function setButtonLabel(id, text) {
  setLabel(byId(id), text);
  byId(id).title = translate(text);
}

function showLanguage() {
  const language = settings.lang === 'en' ? 'en' : 'uk';
  root.lang = language;
  document.title = translate('Генератор номерних знаків України');
  for (const { node, text } of texts) setText(node, translate(text));

  setLabel(byId('preview'), 'Перегляд номерного знака');
  setLabel(document.querySelector('.socials'), 'Контакти');
  setButtonLabel('guideButton', 'Інструкція');
  setButtonLabel('guideClose', 'Закрити');
  for (const button of byId('language').children) {
    button.setAttribute('aria-pressed', button.dataset.language === language);
  }
  showThemeLabel();
}

/* ---------- тема ---------- */

const isDark = () => root.dataset.theme === 'dark';

const showThemeLabel = () =>
  setButtonLabel('themeButton', isDark() ? 'Увімкнути світлу тему' : 'Увімкнути темну тему');

function setTheme(dark) {
  if (dark) root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  showThemeLabel();
}

/* ---------- кнопки ---------- */

export function initSettings({ onLanguageChange }) {
  showLanguage();

  byId('language').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    settings.lang = button.dataset.language;
    saveJson(STORAGE_KEY, settings);
    showLanguage();
    onLanguageChange();
  });

  byId('themeButton').addEventListener('click', () => {
    setTheme(!isDark());
    settings.theme = isDark() ? 'dark' : 'light';
    saveJson(STORAGE_KEY, settings);
  });

  // поки користувач не вибрав тему сам, вона така, як у системі
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    if (!settings.theme) setTheme(event.matches);
  });
}
