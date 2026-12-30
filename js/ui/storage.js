// Збереження в браузері. У приватному режимі воно може бути заборонене, тоді просто нічого не пам'ятаємо.

export function loadJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

export function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // сторінка працює і без цього
  }
}
