// Бруд та іржа, підібрані за фото справжніх знаків.
//
// Усе рахується в міліметрах, тому малюнок однаковий у перегляді й у файлі будь-якого масштабу.
// Він залежить від тексту номера і від options.seed.

import { blur } from './canvas.js';
import { clamp01, createNoise, createRandom, hashString, hexToRgb, layeredNoise, smoothstep } from './math.js';
import { mountingPoints } from './mounting.js';
import { HEIGHT_PER_MM } from './relief.js';

const DARK_PLATE_LIMIT = 90;

/** raised — маска опуклих місць 0–1; diffuse і heights змінюються на місці. */
export function applyWear(context, { type, seedText, options, raised, heights, space }) {
  const dirt = options.dirt || 0;
  const rust = type.steel ? options.rust || 0 : 0; // алюміній не іржавіє
  if (!dirt && !rust) return;

  const { width, height, scaleX, scaleY } = space;
  const seed = hashString(`${seedText}#${options.seed || 1}`);
  const image = context.getImageData(0, 0, width, height);
  const surface = {
    ...space,
    type,
    options,
    seed,
    raised,
    heights,
    pixels: image.data,
    noiseA: createNoise(seed),
    noiseB: createNoise(seed ^ 0x5bd1e995),
    noiseC: createNoise(seed ^ 0x1b873593),
    // наскільки точка близько до літер і рамки
    nearRelief: blur(
      Float32Array.from(raised),
      width,
      height,
      Math.max(1, Math.round(1.3 * scaleX)),
      Math.max(1, Math.round(1.3 * scaleY)),
    ),
  };

  const bareMetal = rust ? applyRust(surface, rust) : null;
  if (dirt) applyDirt(surface, dirt, bareMetal);
  context.putImageData(image, 0, 0);
}

/* ---------- змішування кольорів ---------- */

/** Непрозора фарба поверх пікселя. */
function cover(pixels, i, r, g, b, amount) {
  pixels[i] += (r - pixels[i]) * amount;
  pixels[i + 1] += (g - pixels[i + 1]) * amount;
  pixels[i + 2] += (b - pixels[i + 2]) * amount;
}

/** Напівпрозора пляма: r, g, b — яка частка кольору лишається. */
function stain(pixels, i, r, g, b, amount) {
  pixels[i] *= 1 - (1 - r) * amount;
  pixels[i + 1] *= 1 - (1 - g) * amount;
  pixels[i + 2] *= 1 - (1 - b) * amount;
}

/* ---------- іржа ---------- */

/**
 * Фарба відлітає гострими лусочками, купками біля країв і отворів. Під нею темно-коричневий метал,
 * навколо жовтуваті плями. Світла фарба на опуклих місцях стирається до рудого, а при сильній іржі
 * край береться кіркою. Повертає маску голого металу.
 */
function applyRust(surface, rust) {
  const { type, options, seed, width, height, scaleX, scaleY } = surface;
  const { pixels, raised, heights, nearRelief, noiseA, noiseB, noiseC } = surface;
  const plateHeight = type.size[1];
  const dark = hexToRgb(type.background)[0] < DARK_PLATE_LIMIT ? 1 : 0;
  const bolts = mountingPoints(type, options);
  const flakeAt = createFlakes(seed ^ 99);
  const bareMetal = new Float32Array(width * height);
  const streaks = new Float32Array(width); // патьоки, що тягнуться вниз від сколів
  const streakFade = Math.exp(-1 / (9 * scaleY));

  for (let row = 0; row < height; row++) {
    const y = (row + 0.5) / scaleY;
    for (let column = 0; column < width; column++) {
      const index = row * width + column;
      const i = index * 4;
      if (!pixels[i + 3]) continue;

      const x = (column + 0.5) / scaleX;
      const relief = raised[index];
      const lightness = (pixels[i] * 0.3 + pixels[i + 1] * 0.6 + pixels[i + 2] * 0.1) / 255;

      let toBolt = 99;
      for (const [boltX, boltY] of bolts) toBolt = Math.min(toBolt, Math.hypot(x - boltX, y - boltY));

      const grain = noiseB(x / 0.3, y / 0.3);
      const fine = layeredNoise(noiseC, x / 1.6, y / 1.6, 3);
      const large = layeredNoise(noiseA, x / 30, y / 20, 3);
      const medium = layeredNoise(noiseB, x / 7, y / 5, 3);

      // де знак узагалі слабкий
      const toEdge = Math.max(distanceToEdge(type, x, y), 0);
      const weakness =
        (large - 0.5) * (1.6 - 0.7 * dark) +
        (medium - 0.5) * (1.2 - 0.4 * dark) +
        (0.34 + 0.3 * rust * rust) * Math.exp(-toEdge / (3 + 4 * rust * dark)) +
        0.42 * Math.exp(-toBolt / 4.5) +
        (0.08 * y) / plateHeight -
        0.12 * dark * rust * (1 - relief);
      const decay = weakness - (0.62 - 0.62 * rust);

      let chip = 0;
      if (decay > -0.2) {
        const warpedX = x + 1.1 * (noiseA(x / 1.1, y / 1.1) - 0.5);
        const warpedY = y + 1.1 * (noiseA(x / 1.1 + 40, y / 1.1) - 0.5);
        const chance = smoothstep(-0.13, 0.3, decay);
        chip = Math.max(
          flakeAt(warpedX / 2.9, warpedY / 2.2) < chance * chance * 1.1 ? 1 : 0,
          flakeAt(warpedX / 1.1 + 90, warpedY / 0.95) < chance * chance * 0.3 + 0.012 * rust ? 1 : 0,
          smoothstep(0.26, 0.33, decay + 0.35 * (fine - 0.5)),
        );
      }

      // стерта світла фарба на опуклих місцях
      const rubbed =
        relief *
        lightness *
        smoothstep(0.5, 0.85, rust + 0.55 * (large - 0.5) + 0.5 * (medium - 0.5) + 0.12 * (grain - 0.5) + 0.1);

      // стара фарба жовкне, біля сколів руді плями
      const spot = smoothstep(0.4, 0.85, layeredNoise(noiseC, x / 6, y / 4.2, 4) + 0.42 * decay);
      const dot = smoothstep(0.8, 0.9, noiseB(x / 1.3 + 70, y / 1.3)) * smoothstep(-0.35, 0.15, decay);
      stain(pixels, i, 0.9, 0.84, 0.68, Math.min(1, rust * 1.6) * (0.35 + 0.9 * large));
      stain(
        pixels, i, 0.68, 0.5, 0.26,
        Math.min(0.85, (0.2 + 0.6 * rust) * spot * (0.55 + 0.6 * fine) + 0.35 * dot * (0.4 + rust)),
      );

      const newStreak = chip * smoothstep(0.55, 0.95, noiseC(x / 0.9, y / 50));
      const streak = Math.max(streaks[column] * streakFade, newStreak);
      streaks[column] = streak;
      stain(pixels, i, 0.72, 0.5, 0.3, 0.3 * rust * streak * (1 - chip));

      if (rubbed) {
        const shade =
          (0.62 + 0.75 * fine + 0.25 * (grain - 0.5)) *
          (0.58 + 0.46 * smoothstep(0.55, 0.97, nearRelief[index]));
        const warmth = smoothstep(0.35, 0.75, medium);
        cover(
          pixels, i,
          (178 + 48 * warmth) * shade, (88 + 48 * warmth) * shade, (40 + 16 * warmth) * shade,
          rubbed * (0.72 + 0.28 * grain),
        );
      }

      if (chip) {
        const patch = layeredNoise(noiseA, x / 2.6 + 9, y / 2.6, 4);
        const shade = 0.72 + 0.3 * grain + 0.3 * (fine - 0.5);
        const orange = smoothstep(0.55, 0.75, patch) * (0.25 + 0.45 * rust);
        const crust = smoothstep(0.35, 0.8, decay) * rust;
        cover(
          pixels, i,
          (74 + 42 * orange + 30 * crust) * shade,
          (49 + 16 * orange + 27 * crust) * shade,
          (39 - 4 * orange + 26 * crust) * shade,
          chip * 0.96,
        );
        bareMetal[index] = chip;
        heights[index] +=
          1.4 * HEIGHT_PER_MM *
          (-0.075 + 0.1 * (grain - 0.5) + 0.16 * (fine - 0.5) + crust * (0.12 + 0.3 * (patch - 0.5)));
      } else {
        heights[index] += HEIGHT_PER_MM * (0.1 * dot + 0.05 * spot * rust * (fine - 0.3)); // пухирці під фарбою
      }
      if (rubbed) heights[index] -= HEIGHT_PER_MM * rubbed * (0.04 + 0.12 * (grain * 0.5 + fine - 0.75));
    }
  }
  return bareMetal;
}

/** Лусочки фарби: площину поділено на гострі клаптики, кожен має своє випадкове число 0–1. */
function createFlakes(seed) {
  const random = Float32Array.from({ length: 65536 }, createRandom(seed));

  return (x, y) => {
    const column = Math.floor(x);
    const row = Math.floor(y);
    let nearest = 9;
    let value = 0;
    for (let b = row - 1; b <= row + 1; b++) {
      for (let a = column - 1; a <= column + 1; a++) {
        const cell = ((b & 255) << 8) | (a & 255);
        const dx = a + random[cell] - x;
        const dy = b + random[(cell + 7919) & 65535] - y;
        const distance = dx * dx + dy * dy;
        if (distance < nearest) {
          nearest = distance;
          value = random[(cell + 30011) & 65535];
        }
      }
    }
    return value;
  };
}

function distanceToEdge({ size: [width, height], cutCorner }, x, y) {
  const toSide = Math.min(x, width - x);
  const straight = Math.min(x, width - x, y, height - y);
  if (!cutCorner || y <= cutCorner[0]) return straight;

  const [cutTop, cutWidth] = cutCorner;
  const cutHeight = height - cutTop;
  const cosine = cutHeight / Math.hypot(cutWidth, cutHeight);
  return Math.min(straight, (toSide - ((y - cutTop) * cutWidth) / cutHeight) * cosine);
}

/* ---------- бруд ---------- */

/**
 * Рівна сіро-коричнева плівка дорожнього пилу, яка закриває і літери. Вона густіша внизу
 * й біля рельєфу, а поверх неї багато дрібних крапель.
 */
function applyDirt(surface, dirt, bareMetal) {
  const { type, width, height, scaleX, scaleY } = surface;
  const { pixels, raised, heights, nearRelief, noiseA, noiseB, noiseC } = surface;
  const splashes = createSplashes(surface, dirt);

  for (let row = 0; row < height; row++) {
    const y = (row + 0.5) / scaleY;
    const down = y / type.size[1]; // 0 вгорі, 1 внизу
    for (let column = 0; column < width; column++) {
      const index = row * width + column;
      const i = index * 4;
      if (!pixels[i + 3]) continue;

      const x = (column + 0.5) / scaleX;
      const relief = raised[index];
      const bare = bareMetal ? bareMetal[index] : 0;
      const large = layeredNoise(noiseB, x / 60, y / 34, 3);
      const grain = noiseA(x / 0.35, y / 0.42);
      const medium = layeredNoise(noiseC, x / 5, y / 6, 4);
      const dust = layeredNoise(noiseA, x / 0.9, y / 1.3, 2);
      const cavity = Math.min(1, 2.2 * nearRelief[index]) * (1 - relief);
      const washed = smoothstep(0.5, 0.85, noiseC(x / 3.5, y / 70 + 3)) * (1 - 0.6 * down);

      let film =
        dirt *
        (0.52 + 0.3 * down * down + 0.75 * (large - 0.5) + 0.5 * (medium - 0.5) + 0.42 * cavity + 0.12 * bare) *
        (1 - 0.3 * washed) *
        (1 - 0.2 * relief * (1.3 - dirt)) *
        (0.72 + 0.56 * dust);
      film = Math.min(0.93, clamp01(film) * (1 + 0.25 * dirt));
      const tone = 12 * (large - 0.5) + 22 * (grain - 0.5) + 14 * (medium - 0.5);
      cover(pixels, i, 126 + tone, 115 + tone, 99 + tone, film);

      // засохлий намул внизу та в кутках рельєфу
      const mud = smoothstep(
        0, 0.12,
        medium + 0.42 * down * down + 0.2 * cavity + 0.6 * (large - 0.5) - (1.42 - 0.62 * dirt),
      );
      if (mud) {
        const shade = 0.75 + 0.35 * grain + 0.5 * (dust - 0.5);
        cover(pixels, i, 104 * shade, 90 * shade, 72 * shade, mud * 0.9);
      }

      const splash = splashes[index];
      if (splash) {
        const shade = 0.8 + 0.4 * grain;
        cover(pixels, i, 82 * shade, 70 * shade, 56 * shade, splash * 0.85);
      }

      heights[index] +=
        1.8 * HEIGHT_PER_MM *
        (film * 0.07 * (grain * 0.6 + dust - 0.6) +
          mud * (0.14 + 0.3 * (medium - 0.4) + 0.12 * (grain - 0.5)) +
          splash * 0.13);
    }
  }
}

/** Краплі бруду: маска 0–1, унизу їх більше. */
function createSplashes({ type, seed, width, height, scaleX, scaleY, noiseA }, dirt) {
  const [plateWidth, plateHeight] = type.size;
  const random = createRandom(seed ^ 77);
  const splashes = new Float32Array(width * height);
  const density = dirt * dirt * 0.8 + dirt * 0.2;
  const count = Math.round((plateWidth * plateHeight) / 9);

  for (let n = 0; n < count; n++) {
    // порядок викликів random() важливий: від нього залежить малюнок
    const centerX = random() * plateWidth;
    const centerY = plateHeight * (1 - random() ** 1.35);
    const sizeRoll = random();
    const radius = 0.12 + 0.32 * sizeRoll * sizeRoll + 1.5 * sizeRoll ** 40;
    const stretch = 1 + 0.9 * random() * random();
    const angle = 1.57 + (random() - 0.5) * 1.4;
    const presence = random();
    const thickness = 0.45 + 0.55 * random();
    const cluster = smoothstep(0.3, 0.62, layeredNoise(noiseA, centerX / 34 + 5, centerY / 34, 3));
    if (presence > density * cluster * 1.5) continue;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const drawnRadius = Math.max(radius, 0.55 / scaleX); // не менше за піксель
    const reach = drawnRadius * stretch * 1.5;
    const left = Math.max(0, ((centerX - reach) * scaleX) | 0);
    const right = Math.min(width - 1, ((centerX + reach) * scaleX + 1) | 0);
    const top = Math.max(0, ((centerY - reach) * scaleY) | 0);
    const bottom = Math.min(height - 1, ((centerY + reach) * scaleY + 1) | 0);

    for (let row = top; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        const dx = (column + 0.5) / scaleX - centerX;
        const dy = (row + 0.5) / scaleY - centerY;
        const distance =
          (Math.hypot((dx * cos + dy * sin) / stretch, dy * cos - dx * sin) / drawnRadius) *
          (0.75 + 0.5 * noiseA((centerX + dx) * 2.2 + n, (centerY + dy) * 2.2));
        const amount = smoothstep(1, 0.55, distance) * thickness * Math.min(1, radius / drawnRadius);
        const index = row * width + column;
        if (amount > splashes[index]) splashes[index] = amount;
      }
    }
  }
  return splashes;
}
