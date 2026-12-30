// Емблеми служб. Рятувальники, Нацгвардія і СБУ: Wikimedia Commons, суспільне надбання.
// Решту намальовано за зразками наказу МВС № 166.

const FILES = {
  E: 'rescue',
  B: 'border-guard',
  G: 'national-guard',
  C: 'security-service',
  S: 'state-protection',
  P: 'police',
  militia: 'militia',
};

const loadImage = (name) => {
  const image = new Image();
  image.src = new URL(`../../assets/emblems/${name}.svg`, import.meta.url);
  return image;
};

/** Ключ — літера служби на знаку, P — поліція, militia — зірка міліції. */
export const EMBLEMS = Object.fromEntries(
  Object.entries(FILES).map(([letter, name]) => [letter, loadImage(name)]),
);

export const emblemsReady = Promise.all(
  Object.values(EMBLEMS).map((image) => image.decode().catch(() => {})),
);
