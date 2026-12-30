export const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);

/** Плавний перехід від 0 до 1, поки value йде від from до to. */
export const smoothstep = (from, to, value) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export const nearestPowerOfTwo = (value) => 2 ** Math.round(Math.log2(value));

/** '#rrggbb' → [r, g, b] */
export const hexToRgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

export function hashString(text) {
  return [...text].reduce(
    (hash, char) => Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0,
    2166136261,
  );
}

/** Генератор випадкових чисел 0–1 (mulberry32): те саме зерно завжди дає той самий ряд. */
export function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Двовимірний шум 0–1 із плавними переходами між вузлами сітки 256 × 256. */
export function createNoise(seed) {
  const random = createRandom(seed);
  const grid = Float32Array.from({ length: 65536 }, random);

  return (x, y) => {
    const column = Math.floor(x);
    const row = Math.floor(y);
    let u = x - column;
    let v = y - row;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);

    const top = (row & 255) << 8;
    const bottom = ((row + 1) & 255) << 8;
    const left = column & 255;
    const right = (column + 1) & 255;
    const topLeft = grid[top | left];
    const bottomLeft = grid[bottom | left];

    return (
      topLeft +
      (grid[top | right] - topLeft) * u +
      (bottomLeft + (grid[bottom | right] - bottomLeft) * u - topLeft - (grid[top | right] - topLeft) * u) * v
    );
  };
}

/** Кілька шарів шуму один на одному, кожен наступний удвічі дрібніший і слабший. */
export function layeredNoise(noise, x, y, layers) {
  let sum = 0;
  let total = 0;
  let amplitude = 0.5;
  for (let i = 0; i < layers; i++) {
    sum += amplitude * noise(x + i * 17.3, y + i * 9.1);
    total += amplitude;
    amplitude *= 0.5;
    x *= 2.03;
    y *= 2.03;
  }
  return sum / total;
}
