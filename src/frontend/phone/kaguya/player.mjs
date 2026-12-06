import {createStageCore} from '../../../../vendor/live2d/kaguya-cubism-core.mjs';
import motions from '../../../../assets/kaguya-live/live2d/motions.json';
import strandDelays from '../../../../assets/kaguya-live/live2d/strands.json';
import {createCanvasRenderer} from './canvas.mjs';
import {createGlRenderer} from './webgl.mjs';

const assetRoot = '../../../../assets/kaguya-live/live2d/';
const mocParts = import.meta.glob('../../../../assets/kaguya-live/live2d/kaguya.moc3.*.bin', {eager: true, query: '?url', import: 'default'});
const atlasUrls = import.meta.glob('../../../../assets/kaguya-live/live2d/atlas*.png', {eager: true, query: '?url', import: 'default'});
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function sample(segments, time) {
  let at = segments[0], value = segments[1];
  for (let i = 2; i < segments.length; i += 3) {
    const end = segments[i + 1], target = segments[i + 2];
    if (time <= end) return value + (target - value) * clamp((time - at) / (end - at), 0, 1);
    at = end;
    value = target;
  }
  return value;
}

function applyMotion(motion, time, pose) {
  for (const curve of motion.Curves) pose[curve.Id] = sample(curve.Segments, time);
}

function animate(model, renderer) {
  const parameters = model.parameters;
  const ids = parameters.ids;
  const rest = Object.fromEntries(ids.map((id, i) => [id, parameters.defaultValues[i]]));
  const strands = Object.entries(strandDelays).map(([id, delay]) => ({id, frequency: 2.6 / delay, value: 0, speed: 0}));
  let time = 0, elapsed = 0, action = null, x = 0, y = 0, targetX = 0, targetY = 0;

  function paint(dt, near) {
    time = (time + dt) % motions.idle.Meta.Duration;
    elapsed += dt;
    if (action && elapsed >= motions[action].Meta.Duration) action = null;
    const pose = {...rest};
    applyMotion(motions.idle, time, pose);
    if (action) applyMotion(motions[action], elapsed, pose);

    const phase = time % 4.8;
    const breath = phase <= 1.85 ? phase / 1.85 : (4.8 - phase) / 2.95;
    pose.ParamBreath = .04 + .93 * (1 - Math.cos(Math.PI * breath)) / 2;
    const follow = 1 - Math.exp(-8 * dt);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    pose.ParamAngleX += x * 27;
    pose.ParamAngleY += y * 20;
    pose.ParamBodyAngleX += x * 3.5;
    pose.ParamBodyAngleZ -= x * 1.8;
    pose.ParamEyeBallX += x * .85;
    pose.ParamEyeBallY += y * .85;
    const target = clamp(.017 * pose.ParamAngleX - .027 * pose.ParamAngleZ + .56 * pose.ParamHairSwing, -1, 1);
    const steps = Math.max(1, Math.ceil(dt * 120)), step = dt / steps;
    for (const strand of strands) {
      const f = strand.frequency;
      for (let i = 0; i < steps; i++) {
        strand.speed += (f * f * (target - strand.value) - 1.44 * f * strand.speed) * step;
        strand.value += step * strand.speed;
      }
      pose[strand.id] = clamp(strand.value, -1, 1);
    }
    for (let i = 0; i < ids.length; i++) parameters.values[i] = clamp(pose[ids[i]], parameters.minimumValues[i], parameters.maximumValues[i]);
    model.update();
    renderer.paint(near);
    model.drawables.resetDynamicFlags();
  }

  return {
    paint,
    play(name) { if (Object.hasOwn(motions, name)) { action = name; elapsed = 0; } },
    look(horizontal, vertical) { targetX = clamp(horizontal, -1, 1); targetY = clamp(vertical, -1, 1); },
    get acting() { return action !== null; },
  };
}

export async function openKaguya(canvas, signal) {
  const win = canvas.ownerDocument.defaultView;
  // Reassemble the original gzip stream; the material pack can address each chunk by hash.
  const parts = [0, 1, 2].map(index => mocParts[assetRoot + 'kaguya.moc3.' + index + '.bin']);
  const modelSource = Promise.all(parts.map(async url => {
    const response = await win.fetch(url, {signal});
    if (!response.ok) throw Error('缺少辉夜的舞台素材');
    return response.blob();
  })).then(chunks => {
    signal.throwIfAborted();
    const bytes = new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'), {signal});
    return new Response(bytes).arrayBuffer();
  });
  const images = [0, 1, 2].map(index => {
    const image = new win.Image();
    image.src = atlasUrls[assetRoot + 'atlas' + index + '.png'];
    return image;
  });
  const [source] = await Promise.all([modelSource, ...images.map(image => image.decode())]);
  signal.throwIfAborted();
  const core = createStageCore();
  // The standalone SDK completes its asynchronous initialisation before using the MOC.
  await core.ready;
  signal.throwIfAborted();
  const moc = core.Moc.fromArrayBuffer(source);
  if (!moc) throw Error('未能打开辉夜的模型');
  let model, renderer, gl;
  function dispose() {
    renderer?.dispose();
    model?.release();
    moc._release();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  try {
    model = core.Model.fromMoc(moc);
    if (!model) throw Error('未能打开辉夜的舞台');
    model.update();
    gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, stencil: true, antialias: true, powerPreference: 'low-power'});
    renderer = gl ? createGlRenderer(canvas, gl, model, images) : createCanvasRenderer(canvas, model, images);
    const player = animate(model, renderer);
    return Object.assign(player, {dispose, frameRate: gl ? 30 : 15});
  } catch (error) {
    dispose();
    throw error;
  }
}
