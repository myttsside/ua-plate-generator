// Отвори під кріплення й винти. Координати — центри в мм.

import { HEIGHT_PER_MM, SHEET } from './relief.js';
import { clamp01, createNoise, createRandom, hashString, smoothstep } from './math.js';

export const HOLE_RADIUS = 3.5;

/** ДСТУ 3650:2012, ключ — ширина знака. Інші типи мають власне поле holes. */
const STANDARD_HOLES = {
  520: [[20, 56], [500, 56]],
  220: [[25, 87], [195, 87]],
};

/** Де на кресленні отворів немає, винти стоять між символами, як свердлять вручну. */
const DRILLED_HOLES = {
  400: [[141, 56], [265, 31]],
  300: [[14, 75], [286, 75]],
  280: [[36, 41], [244, 41]],
  210: [[32, 38], [178, 38]],
  140: [[12, 57], [128, 57]],
};

/** Отвори за кресленням стандарту; порожній список, якщо їх там немає. */
export const holesOf = (type) => type.holes || STANDARD_HOLES[type.size[0]] || [];

/** Місця кріплення: отвори, а якщо їх немає — місця для винтів. */
export function mountingPoints(type, { screws }) {
  const holes = holesOf(type);
  if (holes.length || !screws) return holes;
  return DRILLED_HOLES[type.size[0]] || [];
}

const PHILLIPS_RADIUS = 5.4;
const WASHER_RADIUS = 6.5; // болт М6 під ключ 10 із шайбою
const SHADOW_REACH = 3;

/** Малює винти в diffuse і витискає їх у карті висот. raised — маска опуклих місць, якщо вона потрібна. */
export function drawScrews(context, { type, seedText, options, raised, heights, space }) {
  const { width, height, scaleX, scaleY } = space;
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  const random = createRandom(hashString(`${seedText}@${options.seed || 1}`));
  const noise = createNoise(7);

  const isBlack = options.screws === 'phb';
  const isHex = options.screws === 'hex';
  const radius = isHex ? WASHER_RADIUS : PHILLIPS_RADIUS;
  const softness = 0.5 * (1 / scaleX + 1 / scaleY);
  const inside = (distance, limit) => clamp01((limit - distance) / softness + 0.5);
  const shapeAt = isHex ? hexBolt : phillipsScrew;

  for (const [centerX, centerY] of mountingPoints(type, options)) {
    const angle = random() * Math.PI;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = radius + SHADOW_REACH;
    const left = Math.max(0, ((centerX - reach) * scaleX) | 0);
    const right = Math.min(width - 1, ((centerX + reach) * scaleX) | 0);
    const top = Math.max(0, ((centerY - reach) * scaleY) | 0);
    const bottom = Math.min(height - 1, ((centerY + reach) * scaleY) | 0);

    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const dx = (x + 0.5) / scaleX - centerX;
        const dy = (y + 0.5) / scaleY - centerY;
        const distance = Math.hypot(dx, dy);
        const index = y * width + x;
        const i = index * 4;
        if (distance > reach || !pixels[i + 3]) continue;

        const coverage = inside(distance, radius);
        const shadow = 1 - 0.42 * Math.exp(-Math.max(0, distance - radius) / 0.8) * (1 - coverage);
        for (let channel = i; channel < i + 3; channel++) pixels[channel] *= shadow;

        const u = dx * cos + dy * sin;
        const v = dy * cos - dx * sin;
        const { elevation, brightness } = shapeAt(u, v, distance, radius, inside);

        const gray =
          (isBlack ? 34 : 176) *
          brightness *
          (0.93 + 0.14 * noise(centerX + dx * 3, centerY + dy * 3)) *
          (1 - 0.12 * smoothstep(radius - 0.7, radius, distance));
        pixels[i] += (gray - pixels[i]) * coverage;
        pixels[i + 1] += (gray * 1.005 - pixels[i + 1]) * coverage;
        pixels[i + 2] += (gray * (isBlack ? 1.02 : 1.012) - pixels[i + 2]) * coverage;

        heights[index] += (SHEET + HEIGHT_PER_MM * elevation - heights[index]) * coverage;
        if (raised) raised[index] += ((isBlack ? 0.9 : 0.75) - raised[index]) * coverage;
      }
    }
  }
  context.putImageData(image, 0, 0);
}

/** Напівкругла головка Ø 10,8 мм із хрестовим шліцом. */
function phillipsScrew(u, v, distance, radius, inside) {
  const fromCenter = Math.min(1, distance / radius);
  const absU = Math.abs(u);
  const absV = Math.abs(v);
  const longest = Math.max(absU, absV);
  const halfSlot = 0.95 - 0.12 * longest;
  const slot = Math.max(
    inside(absV, halfSlot) * inside(absU, 2.9),
    inside(absU, halfSlot) * inside(absV, 2.9),
  );
  return {
    elevation:
      0.7 + 1.7 * Math.sqrt(1 - fromCenter * fromCenter * 0.96) - slot * 1.25 * (1 - (0.25 * longest) / 2.9),
    brightness: 1 - 0.62 * slot,
  };
}

/** Шестигранна головка на шайбі Ø 13 мм. */
function hexBolt(u, v, distance, radius, inside) {
  let toFace = 0;
  for (let side = 0; side < 3; side++) {
    const angle = (side * Math.PI) / 3;
    toFace = Math.max(toFace, Math.abs(u * Math.cos(angle) + v * Math.sin(angle)));
  }
  const head = inside(toFace, 5) * inside(distance, 5.6);
  const chamfer = Math.max(0, distance - 4.7) * 0.6;
  const washer = 1.1 * smoothstep(radius + 0.01, radius - 0.5, distance);
  return {
    elevation: washer * (1 - head) + head * (4 - chamfer - 0.35 * smoothstep(3.1, 2.9, distance)),
    brightness: 1 - 0.4 * (1 - head) * Math.exp(-Math.max(0, toFace - 5) / 0.5),
  };
}
