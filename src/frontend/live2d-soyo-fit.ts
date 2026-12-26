import { portraitTop, type PortraitFrame } from './portrait-framing';

/** The model's anchor is bottom centre. Story framing keeps the head near the top of the stage. */
export function fitSoyoPortrait(viewWidth: number, viewHeight: number, modelWidth: number, modelHeight: number,
  frame?: PortraitFrame, crop: 'full' | 'waist' = 'full') {
  if (![viewWidth, viewHeight, modelWidth, modelHeight].every(value => Number.isFinite(value) && value > 0)) return null;
  if (!frame) return {
    scale: Math.min(viewWidth / modelWidth, viewHeight / modelHeight),
    x: viewWidth / 2,
    y: viewHeight,
  };
  // The original mobile-game art already stops around the waist. Match
  // the apparent head size of the full-height models, including after a drag.
  const zoom = crop === 'waist' ? frame.zoom * .6 : frame.zoom;
  // Cubism canvases include wide transparent margins. In a narrow pair slot,
  // fit by height, limiting the visible shoulders to about one column.
  const scale = Math.min(viewHeight, viewWidth * 2.5) / modelHeight * zoom;
  return {
    scale,
    x: viewWidth * (.5 + frame.x),
    y: viewHeight * portraitTop({ ...frame, zoom }) + modelHeight * scale,
  };
}
