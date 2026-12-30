// Малий герб України: щит і тризуб без спрощень, контур 165 × 230,5.

const HEIGHT = 230.5;

const SHIELD = new Path2D(
  'M-81.25 1.25h162.5v172.5a31.25 31.25 0 0 1-18.578 28.565L0 228.867l-62.672-27.802A31.25 31.25 0 0 1-81.25 172.5z',
);

const TRIDENT_CENTER = new Path2D(
  'M5.986 78.824a104.079 104.079 0 0 0 14.053 56.017 55 55 0 0 1-13.219 70.637A20 20 0 0 0 0 212.5' +
    'a20 20 0 0 0-6.82-7.022 55 55 0 0 1-13.219-70.637A104.079 104.079 0 0 0-5.986 78.824l-1.599-45.261' +
    'A30.104 30.104 0 0 1 0 12.5a30.104 30.104 0 0 1 7.585 21.063zM5 193.625a45 45 0 0 0 6.396-53.755' +
    'A114.079 114.079 0 0 1 0 112.734a114.079 114.079 0 0 1-11.396 27.136A45 45 0 0 0-5 193.625V162.5H5z',
);

const TRIDENT_WING = new Path2D(
  'M27.78 75.175A62.65 62.65 0 0 1 60 27.5v145H0l-5-10a22.5 22.5 0 0 1 17.561-21.951l14.634-3.293' +
    'a10 10 0 1 0-4.427-19.504zm5.998 34.354a20 20 0 0 1-4.388 37.483l-14.634 3.293A12.5 12.5 0 0 0 5 162.5' +
    'h45V48.265a52.65 52.65 0 0 0-12.284 28.038zM42 122.5h10v10H42z',
);

/** x, y — центр щита, height — його висота, у мм. */
export function drawCoatOfArms(context, { x, y, height }) {
  context.save();
  context.translate(x, y - height / 2);
  context.scale(height / HEIGHT, height / HEIGHT);
  context.fillStyle = context.strokeStyle = '#ffd500';
  context.lineWidth = 5;
  context.stroke(SHIELD);
  context.fill(TRIDENT_CENTER);
  context.fill(TRIDENT_WING);
  context.scale(-1, 1);
  context.fill(TRIDENT_WING);
  context.restore();
}
