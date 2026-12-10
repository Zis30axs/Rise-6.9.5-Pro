import * as T from 'three';

/** Front is +Z, bridge at x≈0, nut at x=3.5. The four hardware groups are independently pickable. */
export function makeInstrument(build: string, guitar = false, generic = false) {
  const instrument = new T.Group();
  const hardware: T.Group[] = Array.from({ length: 4 }, (_, slot) => {
    const group = new T.Group();
    group.userData.slot = slot;
    instrument.add(group);
    return group;
  });
  const surface = (color: T.ColorRepresentation, metalness = 0, roughness = 0.48) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const maple = surface('#dbad69'),
    inlay = surface('#28202a'),
    black = surface('#26252a'),
    pearl = surface('#eee8da', 0.14);
  const metal = (digit: string) =>
    surface(['#c5c5c3', '#e8c37e', '#89969e'][Math.floor(+digit / 3)], 0.65, 0.25);
  function box(
    parent: T.Group,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
  ) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, depth), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function cylinder(
    parent: T.Group,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    radius: number,
    depth: number,
  ) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, depth, 16), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function plate(
    parent: T.Group,
    shape: T.Shape,
    mat: T.Material | T.Material[],
    z: number,
    depth: number,
    bevel: number,
  ) {
    const geometry = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 20,
    });
    const mesh = new T.Mesh(geometry, mat);
    mesh.position.z = z;
    parent.add(mesh);
    return geometry;
  }
  const body = new T.Shape();
  body.moveTo(-0.63, 0.05);
  body.bezierCurveTo(-0.71, 0.5, -0.48, 0.7, -0.13, 0.61);
  body.bezierCurveTo(0.18, 0.53, 0.25, 0.36, 0.56, 0.49);
  body.bezierCurveTo(0.92, 0.68, 1.23, 0.46, 1.18, 0.36);
  body.bezierCurveTo(1.13, 0.28, 0.71, 0.37, 0.76, 0.13);
  body.lineTo(0.71, -0.14);
  body.bezierCurveTo(0.64, -0.36, 0.89, -0.35, 0.9, -0.45);
  body.bezierCurveTo(0.89, -0.62, 0.59, -0.64, 0.35, -0.49);
  body.bezierCurveTo(0.08, -0.33, -0.02, -0.58, -0.32, -0.6);
  body.bezierCurveTo(-0.64, -0.66, -0.72, -0.32, -0.63, 0.05);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.translate(240, 192);
  ctx.scale(1.42, 1);
  const burst = ctx.createRadialGradient(0, 0, 24, 0, 0, 190);
  burst.addColorStop(0, generic ? '#547b82' : '#f8b651');
  burst.addColorStop(0.55, generic ? '#42717b' : '#d18735');
  burst.addColorStop(0.79, generic ? '#2c5058' : '#8b3d23');
  burst.addColorStop(1, '#302427');
  ctx.fillStyle = burst;
  ctx.fillRect(-400, -200, 800, 400);
  ctx.restore();
  for (let i = 0; i < 84; i++) {
    const y = i * 4.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(140, y - 9 * Math.sin(i), 330, y + 5 * Math.cos(i), 512, y);
    ctx.strokeStyle = 'rgba(60,30,20,.09)';
    ctx.stroke();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const lacquer = new T.MeshStandardMaterial({ map: texture, roughness: 0.28, metalness: 0.08 });
  const geo = plate(instrument, body, [lacquer, surface('#452b28')], -0.14, 0.19, 0.035);
  const pos = geo.getAttribute('position'),
    uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 0.73) / 1.99, (pos.getY(i) + 0.66) / 1.36);
  const guard = new T.Shape();
  guard.moveTo(-0.04, 0.16);
  guard.bezierCurveTo(0.19, 0.28, 0.41, 0.14, 0.65, 0.25);
  guard.lineTo(0.96, 0.38);
  guard.bezierCurveTo(0.72, 0.39, 0.65, 0.24, 0.71, 0.1);
  guard.lineTo(0.7, -0.11);
  guard.bezierCurveTo(0.55, -0.29, 0.71, -0.29, 0.73, -0.39);
  guard.bezierCurveTo(0.68, -0.47, 0.54, -0.46, 0.42, -0.38);
  guard.bezierCurveTo(0.22, -0.23, 0.02, -0.31, -0.1, -0.21);
  guard.bezierCurveTo(-0.21, -0.12, -0.16, 0.06, -0.04, 0.16);
  plate(instrument, guard, pearl, 0.085, 0.01, 0.006);
  const fretboard = new T.Shape();
  fretboard.moveTo(0.62, -0.132);
  fretboard.lineTo(0.62, 0.132);
  fretboard.lineTo(3.51, 0.078);
  fretboard.lineTo(3.51, -0.078);
  fretboard.closePath();
  plate(instrument, fretboard, maple, -0.035, 0.16, 0.012);
  const head = new T.Shape();
  head.moveTo(3.48, 0.075);
  head.bezierCurveTo(3.55, 0.1, 3.54, 0.24, 3.67, 0.26);
  head.lineTo(4.18, 0.3);
  head.bezierCurveTo(4.4, 0.34, 4.43, 0.1, 4.26, 0.055);
  head.bezierCurveTo(3.87, 0.02, 3.73, -0.17, 3.49, -0.08);
  head.closePath();
  plate(instrument, head, maple, -0.05, 0.14, 0.015);
  const chrome = surface('#cdc9be', 0.65, 0.26),
    nut = surface('#f5ebd0'),
    count = guitar ? 6 : 4;
  const bridgeX = -0.32,
    scale = 3.82,
    fretX = (i: number) => bridgeX + scale * Math.pow(2, -i / 12);
  for (let i = 1; i <= 21; i++) {
    const x = fretX(i),
      width = 0.16 + (0.1 * (3.5 - x)) / 2.9;
    box(instrument, chrome, x, 0, 0.141, 0.009, width, 0.008);
    if ([3, 5, 7, 9, 12, 15, 17, 19, 21].includes(i))
      box(instrument, inlay, (x + fretX(i - 1)) / 2, 0, 0.139, 0.052, width * 0.75, 0.004);
  }
  box(instrument, nut, 3.5, 0, 0.151, 0.025, 0.17, 0.026);
  for (const x of [0.12, 0.48]) {
    const single = Math.floor(+build[0] / 3) === 1;
    box(hardware[0], single ? pearl : black, x, 0, 0.126, single ? 0.065 : 0.122, 0.338, 0.055);
    for (let i = 0; i < count; i++)
      cylinder(hardware[0], chrome, x, (i / (count - 1) - 0.5) * 0.245, 0.157, 0.01, 0.005);
  }
  const bridge = metal(build[1]);
  box(hardware[1], bridge, bridgeX, 0, 0.107, +build[1] >= 3 && +build[1] < 6 ? 0.23 : 0.176, 0.37, 0.05);
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1),
      y = (t - 0.5) * 0.28,
      nutY = (t - 0.5) * 0.126,
      tx = 3.62 + (1 - t) * 0.55,
      ty = 0.2 + 0.04 * (1 - t);
    box(hardware[1], chrome, bridgeX + 0.045, y, 0.156, 0.048, 0.035, 0.04);
    cylinder(hardware[2], metal(build[2]), tx, ty, 0.119, 0.034, 0.068);
    box(hardware[2], chrome, tx, ty + 0.093, 0.008, 0.018, 0.15, 0.028);
    box(hardware[2], metal(build[2]), tx, ty + 0.165, 0.012, 0.079, 0.05, 0.039);
    const wire = surface(Math.floor(+build[3] / 3) === 1 ? '#dfbd8e' : '#ddd8c8', 0.5, 0.29);
    const points = [
      new T.Vector3(bridgeX + 0.045, y, 0.181),
      new T.Vector3(3.5, nutY, 0.17),
      new T.Vector3(tx, ty, 0.155),
    ];
    for (let k = 1; k < points.length; k++) {
      const start = points[k - 1],
        end = points[k],
        delta = end.clone().sub(start);
      const mesh = new T.Mesh(
        new T.CylinderGeometry(0.0027 + t * 0.002, 0.0027 + t * 0.002, delta.length(), 6),
        wire,
      );
      mesh.position.copy(start).lerp(end, 0.5);
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
      hardware[3].add(mesh);
    }
  }
  for (const [x, y] of [
    [0.18, -0.31],
    [-0.02, -0.34],
    [-0.19, -0.37],
    [-0.33, -0.39],
    [-0.45, -0.32],
  ])
    cylinder(instrument, chrome, x, y, 0.132, 0.041, 0.061);
  for (const [x, y] of [
    [0.89, 0.34],
    [0.65, -0.34],
    [0.42, -0.31],
    [-0.1, -0.16],
    [0.01, 0.12],
  ])
    cylinder(instrument, chrome, x, y, 0.11, 0.011, 0.007);
  instrument.position.x = -1.8;
  return instrument;
}
