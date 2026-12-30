// Випадний список із картинками. Справжнє значення живе у прихованому <select>,
// тому решта форми працює з ним як зі звичайним полем.

import { byId, emitInput } from './dom.js';

const SCROLL_MARGIN = 44; // місце для заголовка групи
const TYPING_TIMEOUT = 800;

/**
 * name — спільна частина id: nameButton, nameList і select з id name.
 * renderOptions(value) повертає розмітку списку; onOpen(options) — що зробити після відкриття.
 */
export function createPicker(name, { renderOptions, onOpen }) {
  const button = byId(`${name}Button`);
  const list = byId(`${name}List`);
  const select = byId(name);
  let active = null;
  let typed = '';
  let typingTimer = 0;

  const options = () => [...list.querySelectorAll('.picker-option')];

  function setActive(option) {
    active?.classList.remove('active');
    active = option;
    option.classList.add('active');
    button.setAttribute('aria-activedescendant', option.id);

    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top - SCROLL_MARGIN < list.scrollTop) list.scrollTop = top - SCROLL_MARGIN;
    else if (bottom + 10 > list.scrollTop + list.clientHeight) list.scrollTop = bottom + 10 - list.clientHeight;
  }

  function open() {
    list.innerHTML = renderOptions(select.value);
    list.hidden = false;
    list.style.top = `${button.offsetTop + button.offsetHeight + 4}px`;
    button.setAttribute('aria-expanded', 'true');
    setActive(options().find((option) => option.dataset.value === select.value));
    scrollListIntoView();
    onOpen?.(options());
  }

  function scrollListIntoView() {
    const { bottom } = list.getBoundingClientRect();
    if (bottom <= innerHeight) return;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollBy({
      top: Math.min(bottom - innerHeight + 12, button.getBoundingClientRect().top - 12),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }

  function close() {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
    active = null;
  }

  function choose(value) {
    close();
    if (value === select.value) return;
    select.value = value;
    emitInput(select);
  }

  /** Найближчий пункт у сусідньому рядку; direction: 1 — вниз, −1 — вгору. */
  function findInNextRow(direction) {
    const from = active.getBoundingClientRect();
    let nearest;
    let nearestDistance = Infinity;
    for (const option of options()) {
      const rect = option.getBoundingClientRect();
      const vertical = (rect.top - from.top) * direction;
      const distance = vertical * 9 + Math.abs(rect.left - from.left);
      if (vertical > 4 && distance < nearestDistance) {
        nearest = option;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  /** Пошук набором перших літер, як у звичайному списку. */
  function findByTyping(char) {
    clearTimeout(typingTimer);
    typed += char.toLowerCase();
    typingTimer = setTimeout(() => (typed = ''), TYPING_TIMEOUT);
    return options().find((option) =>
      option.textContent.trim().toLowerCase().replace('місто ', '').startsWith(typed),
    );
  }

  function handleKey(event) {
    const { key } = event;
    if (list.hidden) {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      event.preventDefault();
      open();
      return;
    }

    const all = options();
    const index = all.indexOf(active);
    const moves = {
      Home: () => all[0],
      End: () => all.at(-1),
      ArrowRight: () => all[index + 1],
      ArrowLeft: () => all[index - 1],
      ArrowDown: () => findInNextRow(1),
      ArrowUp: () => findInNextRow(-1),
    };

    let next;
    if (key === 'Escape') close();
    else if (key === 'Enter' || key === ' ') choose(active.dataset.value);
    else if (moves[key]) next = moves[key]();
    else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) next = findByTyping(key);
    else return;

    event.preventDefault();
    if (next) setActive(next);
  }

  button.addEventListener('click', () => (list.hidden ? open() : close()));
  button.addEventListener('blur', close);
  button.addEventListener('keydown', handleKey);
  list.addEventListener('mousedown', (event) => event.preventDefault()); // фокус лишається на кнопці
  list.addEventListener('click', (event) => {
    const option = event.target.closest('.picker-option');
    if (option) choose(option.dataset.value);
  });
}
