import '../../vendor/live2d/cubism2-runtime.js';
import {readyModernCore} from './live2d-modern-core';
import { Application } from 'pixi.js';
import { Cubism2ModelSettings, Live2DModel, MotionPreloadStrategy, MotionPriority, config } from 'pixi-live2d-display/cubism2';
import { createSoyoAssetLease, getSoyoDefinition } from './live2d-soyo-assets';
import { createSoyoExpressionController } from './live2d-soyo-expression';
import type { PortraitFrame } from './portrait-framing';
import { fitSoyoPortrait } from './live2d-soyo-fit';

config.sound = false;

type LegacyDefinition=ConstructorParameters<typeof Cubism2ModelSettings>[0];
type ModernDefinition=ConstructorParameters<typeof import('pixi-live2d-display/cubism4').Cubism4ModelSettings>[0];
export type PortraitSource = ({definition:LegacyDefinition;modernDefinition?:never}|{definition?:never;modernDefinition:ModernDefinition}) & {

  lease: {resolve(file:string):string;release():void};
  emotion(value:string):{expression?:string;motion?:string};
};
let modernRuntime:Promise<typeof import('pixi-live2d-display/cubism4')>|undefined;
function loadModernRuntime(){
  return modernRuntime??=(async()=>{
    // The project already includes the official Redistributable Core used by
    // the Kaguya channel. Give the standard Cubism4 adapter its own shared core.
    await readyModernCore();
    const runtime=await import('pixi-live2d-display/cubism4');
    runtime.config.sound=false;
    return runtime;
  })().catch(error=>{modernRuntime=undefined;throw error;});
}
// pixi-live2d-display 0.4 exports this Cubism 4 singleton at runtime only.
// Its GL binding and compiled programs belong to a single canvas. Pixi updates
// them on first use, but not when another already-initialized canvas draws.
interface CubismShader {
  gl: WebGLRenderingContext;
  _shaderSets: unknown[];
  setGl(gl: WebGLRenderingContext): void;
}
function isolateCubismShaders(model: Live2DModel, runtime: typeof import('pixi-live2d-display/cubism4')) {
  const { CubismShader_WebGL } = runtime as typeof runtime & {
    CubismShader_WebGL: { getInstance(): CubismShader };
  };
  const internal = model.internalModel;
  const draw = internal.draw.bind(internal);
  let context: WebGLRenderingContext | undefined;
  let programs: unknown[] = [];
  internal.draw = gl => {
    if (context !== gl) { context = gl; programs = []; }
    const shader = CubismShader_WebGL.getInstance();
    const previousGL = shader.gl, previousPrograms = shader._shaderSets;
    shader.setGl(gl);
    shader._shaderSets = programs;
    try { draw(gl); }
    finally {
      shader._shaderSets = previousPrograms;
      shader.setGl(previousGL);
    }
  };
}
export async function createSoyoPortrait(canvas: HTMLCanvasElement, signal?: AbortSignal, source?: PortraitSource) {
  const lease = source?.lease ?? await createSoyoAssetLease(signal);
  let application: Application | undefined;
  let model: Live2DModel | undefined;
  let modelLoading = false;
  let disposed = false;
  let expressions: ReturnType<typeof createSoyoExpressionController> | undefined;
  const destroy = () => {
    if (disposed) return;
    disposed = true; expressions?.dispose();
    signal?.removeEventListener('abort', destroy);
    try {
      application?.stop();
      // Pixi normally requests context loss on teardown, even inside the loss event.
      const renderer = application?.renderer;
      if (renderer && 'context' in renderer && renderer.context.isLost) {
        delete renderer.context.extensions.loseContext;
      }
      application?.destroy(false, { children: true, texture: true, baseTexture: true });
    } finally {
      // The loader does not accept AbortSignal. Let a pending local load settle
      // so its textures can be destroyed, instead of revoking URLs mid-decode.
      if (!modelLoading) lease.release();
    }
  };
  try {
    signal?.addEventListener('abort', destroy, { once: true });
    if (signal?.aborted) { destroy(); throw new Error('立绘已关闭。'); }
    const modern=source?.modernDefinition ? await loadModernRuntime() : undefined;
    if(disposed||signal?.aborted)throw Error('立绘已关闭。');
    const app = application = new Application({ view: canvas, width: 1, height: 1, backgroundAlpha: 0, antialias: true,
      autoStart: false, sharedTicker: false, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 2), powerPreference: 'low-power' });
    const definition = modern && source?.modernDefinition
      ? new modern.Cubism4ModelSettings(source.modernDefinition)
      : new Cubism2ModelSettings(source?.definition ?? { ...getSoyoDefinition(), url: 'soyo.model.json' });
    definition.resolveURL = file => lease.resolve(file);
    modelLoading = true;
    try {
      model = await (modern?.Live2DModel??Live2DModel).from(definition, { autoInteract: false, autoUpdate: false,
        idleMotionGroup: source?.emotion('平静').motion ?? '默认', motionPreload: MotionPreloadStrategy.NONE });
    } finally { modelLoading = false; if (disposed) lease.release(); }
    if (disposed) { model.destroy({ children: true, texture: true, baseTexture: true }); throw new Error('立绘已关闭。'); }
    if (modern) isolateCubismShaders(model, modern);
    model.anchor.set(0.5, 1);
    app.stage.addChild(model);
    app.ticker.maxFPS = 30;
    app.ticker.add(() => { if (model && !disposed) model.update(Math.min(app.ticker.deltaMS, 50)); });
    const portrait = model;
    expressions = createSoyoExpressionController({
      cancelPendingExpression() {
        const manager = portrait.internalModel.motionManager.expressionManager;
        if (manager) manager.reserveExpressionIndex = -1;
      },
      stopMotions: () => portrait.internalModel.motionManager.stopAllMotions(),
      expression: name => portrait.expression(name),
      motion: group => portrait.motion(group, 0, MotionPriority.FORCE),
    }, source?.emotion);
    return {
      resize(width: number, height: number, frame?: PortraitFrame) {
        if (disposed || width <= 0 || height <= 0) return;
        const fit = fitSoyoPortrait(width, height, portrait.internalModel.width, portrait.internalModel.height,
          frame, modern ? 'full' : 'waist');
        if (!fit) return;
        // Moving the camera only changes model transforms. Keep the WebGL buffer intact.
        const { resolution } = app.renderer;
        const resized = canvas.width !== Math.round(width * resolution) || canvas.height !== Math.round(height * resolution);
        if (resized) app.renderer.resize(width, height);
        portrait.scale.set(fit.scale);
        portrait.position.set(fit.x, fit.y);
        // Context loss can precede the DOM event on a detached canvas. Don't
        // accept a no-op render as a successful first frame on reattachment.
        if (!app.ticker.started && 'context' in app.renderer && app.renderer.context.isLost)
          throw new Error('Live2D 画布已失效');
        // While dragging, the running ticker already renders the latest position.
        if (resized || !app.ticker.started) app.render();
      },
      setActive(active: boolean) {
        if (disposed) return;
        if (active) app.start(); else app.stop();
      },
      async setEmotion(value: string) {
        if (disposed) return false;
        return expressions!.apply(value);
      },
      destroy,
    };
  } catch (error) { destroy(); throw error; }
}
export type SoyoPortrait = Awaited<ReturnType<typeof createSoyoPortrait>>;
