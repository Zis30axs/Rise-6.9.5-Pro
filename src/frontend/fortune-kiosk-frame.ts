// The physical objects and their keyboard/touch targets share one SVG coordinate space.
const boxes = {
  ticket: [791, 790, 356, 225],
  sign: [1158, 485, 229, 502],
} as const;

export function fortuneFrame(width: number, height: number) {
  const ratio = Math.max(.01, width / Math.max(1, height));
  const h = Math.max(686 / ratio, Math.min(1270, 1190 - ratio * 103), 935);
  const w = h * ratio;
  const x = 1120 - w / 2;
  const y = 618 - h * .5;
  return { x, y, w, h, viewBox: [x, y, w, h].join(' ') };
}

export function fortuneTarget(frame: ReturnType<typeof fortuneFrame>, kind: keyof typeof boxes) {
  const [x, y, w, h] = boxes[kind];
  return {
    left: `${(x - frame.x) / frame.w * 100}%`,
    top: `${(y - frame.y) / frame.h * 100}%`,
    width: `${w / frame.w * 100}%`,
    height: `${h / frame.h * 100}%`,
  };
}
