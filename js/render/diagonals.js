// Похилі частини літер. Їх не можна намалювати лінією однакової товщини, бо кінці зрізані
// горизонтально, тому тут точні многокутники в мм.
//
// Кожна функція приймає ширину літери w, висоту h, товщину штриха t і ознаку іменного шрифту.

/** Горизонтальна товщина похилого штриха, який на dy висоти зсувається на dx. */
export const slantWidth = (t, dx, dy) => t * Math.hypot(1, dx / dy);

const mapPoints = (polygons, transform) => polygons.map((polygon) => polygon.map(transform));
export const mirror = (w, polygons) => mapPoints(polygons, ([x, y]) => [w - x, y]);
export const withMirror = (w, polygons) => [...polygons, ...mirror(w, polygons)];
const flipVertically = (h, polygons) => mapPoints(polygons, ([x, y]) => [x, h - y]);

const rectangle = (left, top, right, bottom) => [
  [left, top], [right, top], [right, bottom], [left, bottom],
];

/** Похилий штрих від (x1, y1) до (x2, y2) із горизонтальною товщиною d. */
const slantedBar = (x1, y1, x2, y2, d) => [[x1, y1], [x1 + d, y1], [x2 + d, y2], [x2, y2]];

/** Товщина залежить від нахилу, а нахил від товщини, тому підбираємо її за кілька кроків. */
function solveWidth(t, runFor, rise) {
  let d = t;
  for (let i = 0; i < 6; i++) d = slantWidth(t, runFor(d), rise);
  return d;
}

function fallingStroke(w, h, t) {
  const d = solveWidth(t, (width) => w - width, h);
  return slantedBar(w - d, 0, 0, h, d);
}

function legOfK(w, h, t, y, x) {
  const d = solveWidth(t, (width) => w - width - x, h - y);
  return [slantedBar(x, y, w - d, h, d)];
}

function shapeV(w, h, t) {
  const x = 0.38 * w;
  return withMirror(w, [slantedBar(0, 0, x, h, slantWidth(t, x, h))]);
}

function shapeA(w, h, t) {
  const bar = 0.73 * h;
  return [
    ...flipVertically(h, shapeV(w, h, t)),
    rectangle(0.2 * w, bar - t / 2, 0.8 * w, bar + t / 2),
  ];
}

const shapeN = (w, h, t) => [
  [
    [0, 0], [0.15 * w, 0], [w - t, 0.6 * h], [w - t, 0], [w, 0],
    [w, h], [0.85 * w, h], [t, 0.4 * h], [t, h], [0, h],
  ],
];

function shapeM(w, h, t) {
  const slope = (0.43 * h) / (0.33 * w);
  const y = 0.71 * h - slope * (w / 2 - t);
  return [
    [
      [0, 0], [0.17 * w, 0], [w / 2, 0.43 * h], [0.83 * w, 0], [w, 0], [w, h],
      [w - t, h], [w - t, y], [w / 2, 0.71 * h], [t, y], [t, h], [0, h],
    ],
  ];
}

function shapeZ(w, h, t) {
  const d = solveWidth(t, (width) => w - width, h - 2 * t);
  return [slantedBar(w - d, t - 0.1, 0, h - t + 0.1, d)];
}

const shapeX = (w, h, t) => withMirror(w, [fallingStroke(w, h, t)]);

function shapeY(w, h, t) {
  const stem = (w - t) / 2;
  const fork = 0.6 * h;
  const d = slantWidth(t, stem, fork);
  const notch = (fork * (w / 2 - d)) / stem;
  return [
    [
      [0, 0], [d, 0], [w / 2, notch], [w - d, 0], [w, 0],
      [stem + t, fork], [stem + t, h], [stem, h], [stem, fork],
    ],
  ];
}

function shapeK(w, h, t) {
  const d = solveWidth(t, (width) => w - width - t, 0.43 * h);
  const slope = (w - d - t) / (0.43 * h);
  return [
    slantedBar(w - d, 0, t - d, 0.43 * h + d / slope, d),
    ...legOfK(w, h, t, 0.46 * h, 0.235 * w),
  ];
}

const shapeR = (w, h, t, vanity) => legOfK(w, h, t, (vanity ? 0.5 : 0.54) * h, 0.4 * w);

function shapeW(w, h, t) {
  const x = 0.13 * w;
  const d = t * 0.98;
  return withMirror(w, [
    slantedBar(0, 0, x, h, d),
    slantedBar(w / 2 - d / 2, 0.08 * h, x, h, d),
  ]);
}

function shape4(w, h, t, vanity) {
  const slope = (((0.7 * w) / 37.8) * 70) / h;
  const d = slantWidth(t, slope, 1);
  const bottom = 0.73 * h;
  return [
    slantedBar(w - d, 0, w - d - slope * bottom, bottom, d),
    rectangle(0, bottom - t, w, bottom),
    slantedBar(w - t, (vanity ? 0.24 : 0.46) * h, w - t, h, t),
  ];
}

function shape7(w, h, t, vanity) {
  if (vanity) return [];
  const d = slantWidth(t, 0.62 * w, h - t);
  return [slantedBar(w - d, t - 0.1, 0.08 * w, h, d)];
}

const shapeI = (w, h, t) => mirror(w, shapeN(w, h, t));

function shapeShortI(w, h, t, vanity) {
  const breve = Array.from({ length: 21 }, (_, i) => [
    w / 2 - 0.16 * w * Math.cos((i * Math.PI) / 20),
    0.075 * h * Math.sin((i * Math.PI) / 20),
  ]);
  return vanity ? shapeI(w, h, t) : [...shapeI(w, h, t), breve];
}

/** Дві крапки над Ї. */
function shapeYi(w, h, t, vanity) {
  if (vanity) return [];
  const radius = t * 0.56;
  return [radius, w - radius].map((x) =>
    Array.from({ length: 32 }, (_, i) => [
      x + radius * Math.cos((i * Math.PI) / 16),
      radius * (1 + Math.sin((i * Math.PI) / 16)),
    ]),
  );
}

function shapeZhe(w, h, t, vanity) {
  const x = (vanity ? 0.12 : 0.24) * w;
  const d = slantWidth(t, x, h / 2);
  return [
    ...withMirror(w, [slantedBar(0, 0, x, h / 2, d), slantedBar(x, h / 2, 0, h, d)]),
    rectangle(0.3 * w, h / 2 - t / 2, 0.7 * w, h / 2 + t / 2),
  ];
}

function shapeU(w, h, t, vanity) {
  if (vanity) return [];
  return [slantedBar(0, 0, 0.38 * w, 0.62 * h, slantWidth(t, 0.38 * w, 0.62 * h))];
}

export const DIAGONALS = {
  4: shape4,
  7: shape7,
  A: shapeA,
  K: shapeK,
  M: shapeM,
  N: shapeN,
  R: shapeR,
  V: shapeV,
  W: shapeW,
  X: shapeX,
  Y: shapeY,
  Z: shapeZ,
  Ж: shapeZhe,
  И: shapeI,
  Й: shapeShortI,
  Ї: shapeYi,
  У: shapeU,
  Я: (w, h, t, vanity) => mirror(w, shapeR(w, h, t, vanity)),
};
