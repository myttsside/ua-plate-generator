// Контур знака й рамка.

import { roundedRect } from './canvas.js';

const plateRadius = ([width]) => (width < 400 ? 9 : 11);
const frameRadius = (type) => type.frameRadius || (type.size[0] < 200 ? 5.5 : 6.5);

/** Контур, зсунутий досередини на inset мм. */
function traceOutline(context, type, inset, radius) {
  const [width, height] = type.size;
  if (type.cutCorner) traceCutOutline(context, type, inset, radius);
  else roundedRect(context, inset, inset, width - 2 * inset, height - 2 * inset, radius);
}

/** У причепів і тракторів зрізані нижні кути; cutCorner — [висота, де починається зріз, його ширина]. */
function traceCutOutline(context, { size: [width, height], cutCorner }, inset, radius) {
  const [cutTop, cutWidth] = cutCorner;
  const cutHeight = height - cutTop;
  // зсув похилої сторони по горизонталі
  const sideShift = (inset * Math.hypot(cutWidth, cutHeight)) / cutHeight;
  const bottom = height - inset;
  const bottomLeft =
    bottom <= cutTop ? inset : Math.max(inset, ((bottom - cutTop) * cutWidth) / cutHeight + sideShift);
  const cutStart = cutTop + ((inset - sideShift) * cutHeight) / cutWidth;

  const corners = [
    [width / 2, inset],
    [width - inset, inset],
    [width - inset, cutStart],
    [width - bottomLeft, bottom],
    [bottomLeft, bottom],
    [inset, cutStart],
    [inset, inset],
  ];
  context.beginPath();
  context.moveTo(...corners[0]);
  for (let i = 1; i < corners.length; i++) {
    context.arcTo(...corners[i], ...corners[(i + 1) % corners.length], radius);
  }
  context.closePath();
}

export function fillPlate(context, type) {
  context.fillStyle = type.background;
  traceOutline(context, type, 0, plateRadius(type.size));
  context.fill();
}

export function strokeFrame(context, type) {
  context.lineWidth = type.borderWidth;
  traceOutline(context, type, type.inset + type.borderWidth / 2, frameRadius(type));
  context.stroke();
}

/** Далі малюємо лише всередині рамки. */
export function clipToFrame(context, type) {
  const { size: [width, height], inset, borderWidth } = type;
  const edge = inset + borderWidth / 2;
  const innerWidth = width - 2 * inset - borderWidth;
  const innerHeight = height - 2 * inset - borderWidth;
  roundedRect(context, edge, edge, innerWidth, innerHeight, frameRadius(type));
  context.clip();
}
