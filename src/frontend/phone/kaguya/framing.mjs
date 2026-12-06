// Coordinates use the approved model's native 1024 × 1536 canvas.
export function framing(width, height, near) {
  const scale = near ? Math.min(width / .87, height / .98) : Math.min(width / 1.045, height / 1.55);
  return {scale, centerY: near ? .777 - height / (2 * scale) : 0};
}
