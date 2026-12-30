export const byId = (id) => document.getElementById(id);

/** Значення поля форми; для галочки — true або false. */
export function fieldValue(id) {
  const field = byId(id);
  return field.type === 'checkbox' ? field.checked : field.value;
}

/** Повідомляє формі про зміну так само, як це робить сам користувач. */
export const emitInput = (element) => element.dispatchEvent(new Event('input', { bubbles: true }));

/** Дає браузеру перемалювати сторінку перед важкою роботою. */
export const pause = (milliseconds = 0) => new Promise((resolve) => setTimeout(resolve, milliseconds));
