// Профіль штампування за фото справжніх знаків: фарба вкриває пласку верхівку й заокруглене плече,
// а стінка йде назовні вже по тлу.

const INSIDE = 0.4; // де починається схил, мм усередині фарби
const OUTSIDE = 1.5; // де він закінчується, мм по тлу

/** Висота рівного листа. Верх літер має висоту 1: лист 1 мм, а рельєф ще 1,5 мм. */
export const SHEET = 0.4;

/** Скільки одиниць висоти припадає на 1 мм. */
export const HEIGHT_PER_MM = (1 - SHEET) / 1.5;

const FAR = 1e9;

/** Перетворює маску фарби 0–1 на карту висот. */
export function embossMask(mask, { width, height, scaleX, scaleY }) {
  const toPaint = new Float64Array(width * height);
  const toBackground = new Float64Array(width * height);
  const pixelSize = 2 / (scaleX + scaleY);

  for (let i = 0; i < mask.length; i++) {
    const value = mask[i];
    const isPaint = value >= 0.99;
    const isBackground = value <= 0.01;
    toPaint[i] = isPaint ? 0 : isBackground ? FAR : (Math.max(0, 0.5 - value) * pixelSize) ** 2;
    toBackground[i] = isBackground ? 0 : isPaint ? FAR : (Math.max(0, value - 0.5) * pixelSize) ** 2;
  }
  distanceTransform(toPaint, width, height, 1 / scaleX, 1 / scaleY);
  distanceTransform(toBackground, width, height, 1 / scaleX, 1 / scaleY);

  const heights = new Float32Array(width * height);
  for (let i = 0; i < heights.length; i++) {
    const position = (OUTSIDE - Math.sqrt(toPaint[i]) + Math.sqrt(toBackground[i])) / (INSIDE + OUTSIDE);
    const t = Math.min(1, Math.max(0, position));
    heights[i] = SHEET + (1 - SHEET) * t * t * (3 - 2 * t);
  }
  return heights;
}

/** Квадрат відстані до найближчої нульової точки, мм² (алгоритм Фельценшвальба). */
function distanceTransform(field, width, height, stepX, stepY) {
  const longest = Math.max(width, height);
  const parabolas = new Int32Array(longest);
  const borders = new Float64Array(longest + 1);
  const values = new Float64Array(longest);

  const transformLine = (offset, stride, length, step) => {
    const stepSquared = step * step;
    for (let i = 0; i < length; i++) values[i] = field[offset + i * stride];

    let last = 0;
    parabolas[0] = 0;
    borders[0] = -1e20;
    borders[1] = 1e20;
    for (let i = 1; i < length; i++) {
      let crossing;
      do {
        const p = parabolas[last];
        crossing = (values[i] - values[p] + stepSquared * (i * i - p * p)) / (2 * stepSquared * (i - p));
      } while (crossing <= borders[last] && --last > -1);
      last++;
      parabolas[last] = i;
      borders[last] = crossing;
      borders[last + 1] = 1e20;
    }

    let current = 0;
    for (let i = 0; i < length; i++) {
      while (borders[current + 1] < i) current++;
      const distance = i - parabolas[current];
      field[offset + i * stride] = stepSquared * distance * distance + values[parabolas[current]];
    }
  };

  for (let x = 0; x < width; x++) transformLine(x, width, height, stepY);
  for (let y = 0; y < height; y++) transformLine(y * width, 1, width, stepX);
}
