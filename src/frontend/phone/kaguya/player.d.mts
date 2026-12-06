export type StageAction = 'hello' | 'wave' | 'wink' | 'turn' | 'wind';
export interface KaguyaPlayer {
  paint(dt: number, near: boolean): void;
  play(action: StageAction): void;
  look(x: number, y: number): void;
  readonly acting: boolean;
  frameRate: number;
  dispose(): void;
}
export function openKaguya(canvas: HTMLCanvasElement, signal: AbortSignal): Promise<KaguyaPlayer>;
