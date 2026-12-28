import {
  AdditiveBlending,
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShadowMaterial,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  type CanvasTexture,
  type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { add, cloth, drawn, glossy, sculpt, shape, v, type Parts } from './people';

const WALL = -1.9;
const box = (w: number, h: number, d: number, r = 0.06) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const steel = () => new MeshStandardMaterial({ color: '#d5dade', roughness: 0.28, metalness: 0.75 });
const wood = (c = '#cf9862') => new MeshStandardMaterial({ color: c, roughness: 0.65 });
const lathe = (pts: [number, number][], n = 48) =>
  new LatheGeometry(
    pts.map(([x, y]) => new Vector2(x, y)),
    n,
  );
const tube = (pts: [number, number, number][], r: number, n = 40) =>
  new TubeGeometry(new CatmullRomCurve3(pts.map((p) => v(...p))), n, r, 10);

const heartPath = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  c.beginPath();
  c.moveTo(x, y + s);
  c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.2, x, y - s * 0.35);
  c.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.5, y - s * 0.1, x, y + s);
  c.fill();
};
const words = (text: string, color: string, size: number, w = 256, h = 96, back?: string) =>
  drawn(w, h, (c) => {
    if (back) {
      c.fillStyle = back;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = color;
    c.font = `italic 600 ${size}px Fraunces, Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2);
  });
const picture = (w: number, h: number, map: CanvasTexture) => {
  const m = shape(new PlaneGeometry(w, h), new MeshStandardMaterial({ map, roughness: 0.9, transparent: true }));
  m.castShadow = false;
  return m;
};

/** What moves in the room on its own. */
export type Room = {
  sway: { object: Object3D; axis: 'x' | 'y' | 'z'; by: number; speed: number; at: number; rest: number }[];
  bulbs: { bulb: MeshStandardMaterial; glow: SpriteMaterial; at: number }[];
  steam: { sprite: Sprite; x: number; y: number; at: number; size: number }[];
  kite: Object3D;
  minute: Object3D;
  cake: Object3D;
  oven: MeshStandardMaterial;
};

function outside() {
  return drawn(640, 512, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#a9d2f0');
    sky.addColorStop(0.75, '#fdeccb');
    c.fillStyle = sky;
    c.fillRect(0, 0, 640, 512);
    const sun = c.createRadialGradient(470, 150, 20, 470, 150, 150);
    sun.addColorStop(0, '#fff8dc');
    sun.addColorStop(0.3, '#fff1bfcc');
    sun.addColorStop(1, '#fff1bf00');
    c.fillStyle = sun;
    c.fillRect(300, 0, 340, 320);
    for (const [x, y, w, col] of [
      [0, 390, 130, '#edc3a5'],
      [120, 330, 110, '#e8b79a'],
      [230, 370, 110, '#f2d0b4'],
      [330, 310, 130, '#eabda2'],
      [450, 380, 90, '#f0cbb0'],
      [530, 340, 110, '#e6b498'],
    ] as const) {
      c.fillStyle = col;
      c.fillRect(x, y, w, 512 - y);
      c.fillStyle = '#fff3d6';
      for (let i = 18; i < w - 25; i += 38) c.fillRect(x + i, y + 26, 18, 26);
    }
    c.fillStyle = '#8a6142';
    c.fillRect(66, 300, 20, 212);
    for (const [x, y, r, col] of [
      [40, 250, 84, '#8db273'],
      [130, 220, 76, '#9cc081'],
      [70, 150, 78, '#a9ca8e'],
      [150, 300, 50, '#7ea264'],
    ] as const) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  });
}

export function makeRoom(parts: Parts, root: Group): Room {
  const room: Room = {
    sway: [],
    bulbs: [],
    steam: [],
    kite: new Group(),
    minute: new Group(),
    cake: new Group(),
    oven: new MeshStandardMaterial(),
  };
  const sway = (object: Object3D, axis: 'x' | 'y' | 'z', by: number, speed: number, at = 0) =>
    room.sway.push({ object, axis, by, speed, at, rest: object.rotation[axis] });
  const cream = cloth('#fff6e6');
  const pink = cloth('#f3b1bb');
  const blue = cloth('#a9c9e6');

  /* The wall. Its top half is only the shadows falling on the page's own polka dots */
  const wall = add(
    root,
    new Mesh(new PlaneGeometry(60, 12), new ShadowMaterial({ color: '#7a3b2c', opacity: 0.2 })),
    0,
    6,
    WALL,
  );
  wall.receiveShadow = true;
  const tiles = drawn(
    256,
    256,
    (c) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#d3e5f4';
      c.beginPath();
      c.roundRect(7, 7, 242, 242, 18);
      c.fill();
      c.fillStyle = '#f6c3ca';
      heartPath(c, 128, 128, 34);
    },
    [80, 6],
  );
  const tiled = add(
    root,
    shape(new PlaneGeometry(60, 4.5), new MeshStandardMaterial({ map: tiles, roughness: 0.45 })),
    0,
    0.45,
    WALL + 0.02,
  );
  tiled.castShadow = false;
  add(root, shape(box(60, 0.16, 0.16), wood()), 0, 2.74, WALL + 0.08);

  /* Fairy lights */
  const string: [number, number, number][] = [];
  const glow = drawn(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,214,130,1)');
    g.addColorStop(1, 'rgba(255,214,130,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  for (let i = -26; i <= 26; i++) {
    const t = (((i % 6) + 6) % 6) / 6;
    const x = i * 1.02;
    const y = 6.02 - Math.sin(t * Math.PI) * 0.5;
    string.push([x, y, WALL + 0.12]);
    const bulb = new MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb84a', emissiveIntensity: 1 });
    add(root, new Mesh(new SphereGeometry(0.085, 16, 12), bulb), x, y - 0.13, WALL + 0.14);
    const halo = new SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.7 });
    add(root, new Sprite(halo), x, y - 0.13, WALL + 0.2).scale.setScalar(0.75);
    room.bulbs.push({ bulb, glow: halo, at: i * 1.7 });
  }
  add(root, shape(tube(string, 0.018, 320), wood('#8a5a3c')));

  /* The window */
  const win = add(root, new Group(), -5.35, 4.15, WALL);
  add(win, new Mesh(new PlaneGeometry(3.2, 2.5), new MeshBasicMaterial({ map: outside() })), 0, 0, 0.04);
  for (const [w, h, x, y] of [
    [3.5, 0.2, 0, 1.3],
    [3.5, 0.2, 0, -1.3],
    [0.2, 2.7, -1.65, 0],
    [0.2, 2.7, 1.65, 0],
    [0.11, 2.5, 0, 0],
    [3.2, 0.11, 0, 0.1],
  ] as const)
    add(win, shape(box(w, h, 0.16), cream), x, y, 0.1);
  add(win, shape(box(3.9, 0.13, 0.62), wood()), 0, -1.42, 0.3);
  const rod = add(win, shape(new CylinderGeometry(0.055, 0.055, 4.3, 16), wood('#a66f42')), 0, 1.5, 0.34);
  rod.rotation.z = Math.PI / 2;
  const kite = shape(
    new CylinderGeometry(0.24, 0.24, 0.02, 4),
    new MeshStandardMaterial({ color: '#c1272d', roughness: 0.8, emissive: '#c1272d', emissiveIntensity: 0.25 }),
  );
  kite.castShadow = false;
  kite.rotation.x = Math.PI / 2;
  room.kite.add(
    kite,
    new Mesh(
      tube(
        [
          [0, -0.24, 0],
          [0.09, -0.45, 0],
          [-0.04, -0.7, 0],
          [0.05, -0.95, 0],
        ],
        0.008,
      ),
      wood('#8a5a3c'),
    ),
  );
  add(win, room.kite, 0.45, 0.72, 0.09);
  const check = drawn(256, 256, (c) => {
    c.fillStyle = '#fff8f2';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(235,125,142,0.42)';
    for (let i = 0; i < 256; i += 64) {
      c.fillRect(i, 0, 32, 256);
      c.fillRect(0, i, 256, 32);
    }
  });
  for (const s of [-1, 1]) {
    // Curtains: gathered at the rod, tied back at the side
    const g = new PlaneGeometry(1, 2.3, 40, 24);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5;
      const d = 0.5 - p.getY(i) / 2.3;
      const width = 1.35 - Math.sin(Math.min(d / 0.72, 1) * Math.PI * 0.5) * 0.95 + Math.max(d - 0.72, 0) * 1.3;
      p.setXYZ(i, s * (1.95 - u * width), 1.5 - d * 2.35, 0.36 + Math.sin(u * 22) * 0.055 * (1 - d * 0.3));
    }
    g.computeVertexNormals();
    const curtain = shape(g, new MeshStandardMaterial({ map: check, roughness: 0.95, side: DoubleSide }));
    const pivot = add(win, new Group());
    pivot.add(curtain);
    const tie = add(pivot, shape(new TorusGeometry(0.2, 0.045, 10, 24), cloth('#c1272d')), s * 1.75, -0.2, 0.36);
    tie.rotation.x = Math.PI / 2 - 0.2;
    sway(pivot, 'x', 0.012, 0.9, s);
  }

  /* On the sill: tulsi, and the cat who isn't allowed on the counter */
  const tulsi = add(win, new Group(), -0.85, -1.35, 0.42);
  add(
    tulsi,
    shape(
      lathe([
        [0, 0],
        [0.19, 0],
        [0.26, 0.38],
        [0.3, 0.38],
        [0.3, 0.48],
        [0.24, 0.48],
        [0.23, 0.42],
        [0, 0.42],
      ]),
      cloth('#cf7150'),
    ),
  );
  const plant = add(tulsi, new Group(), 0, 0.42, 0);
  const leaf = new SphereGeometry(0.11, 12, 10);
  leaf.scale(0.62, 1, 0.3);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const h = 0.12 + (i / 26) * 0.72;
    const r = 0.3 * (1 - i / 34);
    const one = add(
      plant,
      shape(leaf, cloth(['#7fa85b', '#93b96f', '#6d9650'][i % 3]!)),
      Math.sin(a) * r,
      h,
      Math.cos(a) * r * 0.7,
    );
    one.rotation.set(Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.95);
  }
  add(plant, shape(new CylinderGeometry(0.02, 0.03, 0.8, 8), wood('#6d8f4e')), 0, 0.4, 0);
  sway(plant, 'z', 0.035, 1.3);
  const kitty = add(win, new Group(), 0.85, -1.36, 0.42);
  const fur = new MeshStandardMaterial({ color: '#3b2c2b', roughness: 0.75 });
  kitty.add(sculpt(parts, 'cat', fur));
  kitty.rotation.y = 0.18;
  for (const s of [-1, 1]) {
    const eye = add(kitty, new Mesh(new SphereGeometry(0.048, 16, 12), glossy('#f5cf68')), s * 0.1, 0.81, 0.262);
    eye.scale.z = 0.4;
    add(eye, new Mesh(new SphereGeometry(0.026, 12, 10), glossy('#1a0f0c')), 0, 0, 0.04).scale.x = 0.55;
  }
  add(kitty, new Mesh(new SphereGeometry(0.022, 10, 8), glossy('#ec94a0')), 0, 0.745, 0.32);
  const band = add(kitty, shape(new TorusGeometry(0.19, 0.03, 10, 30), cloth('#c1272d')), 0, 0.59, 0.05);
  band.rotation.x = Math.PI / 2 + 0.15;
  add(kitty, shape(new SphereGeometry(0.042, 14, 12), glossy('#f2c14e')), 0, 0.54, 0.25);
  const tail = add(kitty, new Group(), 0.24, 0.07, 0.06);
  tail.add(
    shape(
      tube(
        [
          [0, 0, 0],
          [0.24, 0, 0.08],
          [0.4, 0.14, 0.08],
          [0.38, 0.36, 0.04],
          [0.28, 0.42, 0.02],
        ],
        0.058,
      ),
      fur,
    ),
  );
  sway(tail, 'z', 0.16, 2.1);

  /* The children's drawing */
  const paper = add(
    root,
    picture(
      1.15,
      1.4,
      drawn(384, 468, (c) => {
        c.fillStyle = '#fffdf6';
        c.fillRect(0, 0, 384, 468);
        c.lineWidth = 13;
        c.lineCap = c.lineJoin = 'round';
        const line = (color: string, d: string) => {
          c.strokeStyle = color;
          c.stroke(new Path2D(d));
        };
        line('#d98a56', 'M192 128a52 52 0 1 0 1 0M150 262L70 226M234 262L314 226');
        line('#5b86b5', 'M150 132V82q-34-30 6-44 12-28 38-12 30-14 40 12 36 16 4 44v50');
        line('#5e3b2b', 'M172 172v4M212 172v4M168 200q24 24 48 0');
        line('#e2707f', 'M192 232L118 366H266Z');
        c.fillStyle = '#c1272d';
        heartPath(c, 318, 120, 26);
        c.font = 'italic 600 52px Fraunces, Georgia, serif';
        c.textAlign = 'center';
        c.fillText('my mumma', 192, 430);
      }),
    ),
    -2.42,
    4.2,
    WALL + 0.05,
  );
  paper.rotation.z = 0.07;
  const tape = add(
    root,
    picture(
      0.4,
      0.17,
      drawn(8, 8, (c) => {
        c.fillStyle = 'rgba(246,214,120,0.85)';
        c.fillRect(0, 0, 8, 8);
      }),
    ),
    -2.46,
    4.9,
    WALL + 0.07,
  );
  tape.rotation.z = 0.02;

  /* The clock */
  const clock = add(root, new Group(), 2.5, 4.35, WALL + 0.1);
  add(clock, shape(new TorusGeometry(0.48, 0.085, 16, 56), glossy('#e78c9b')));
  add(clock, shape(new CircleGeometry(0.48, 48), cream));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = add(
      clock,
      new Mesh(box(0.025, i % 3 ? 0.05 : 0.1, 0.02, 0.01), wood('#5a3626')),
      Math.sin(a) * 0.38,
      Math.cos(a) * 0.38,
      0.02,
    );
    tick.rotation.z = -a;
  }
  const hour = add(clock, new Group(), 0, 0, 0.04);
  add(hour, shape(box(0.045, 0.24, 0.025, 0.012), wood('#5a3626')), 0, 0.1, 0);
  hour.rotation.z = 1.0;
  add(clock, room.minute, 0, 0, 0.07);
  add(room.minute, shape(box(0.035, 0.34, 0.025, 0.012), cloth('#c1272d')), 0, 0.15, 0);
  add(clock, shape(new SphereGeometry(0.05, 16, 12), wood('#5a3626')), 0, 0, 0.08);

  /* The shelf: flour, sugar and the ingredient she never measures */
  const shelf = add(root, new Group(), 5.55, 3.85, WALL);
  add(shelf, shape(box(4.1, 0.13, 0.7), wood()), 0, 0, 0.36);
  for (const x of [-1.6, 1.6]) add(shelf, shape(box(0.11, 0.42, 0.42, 0.05), wood('#a66f42')), x, -0.24, 0.22);
  const glass = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.32 });
  (
    [
      ['maida', '#fff6e2', 0.72],
      ['cheeni', '#ffe9ee', 0.6],
      ['pyaar', '#d9434d', 0.78],
    ] as const
  ).forEach(([label, fill, level], i) => {
    const jar = add(shelf, new Group(), -1.4 + i * 0.95, 0.07, 0.38);
    const g = add(
      jar,
      shape(
        lathe([
          [0, 0],
          [0.33, 0],
          [0.37, 0.05],
          [0.37, 0.82],
          [0.31, 0.92],
          [0.31, 0.96],
        ]),
        glass,
      ),
    );
    g.castShadow = false;
    add(
      jar,
      shape(
        lathe([
          [0, 0.02],
          [0.32, 0.02],
          [0.34, 0.06],
          [0.34, level],
          [0, level + 0.05],
        ]),
        cloth(fill),
      ),
    );
    add(jar, shape(new CylinderGeometry(0.36, 0.36, 0.17, 40), wood()), 0, 1.03, 0);
    const tag = new CylinderGeometry(0.378, 0.378, 0.3, 32, 1, true, -0.78, 1.56);
    add(
      jar,
      new Mesh(
        tag,
        new MeshStandardMaterial({ map: words(label, '#7a2a2a', 62, 256, 128, '#fffaf0'), roughness: 0.9 }),
      ),
      0,
      0.42,
      0,
    );
  });
  const tins = add(shelf, new Group(), 1.45, 0.07, 0.38);
  add(tins, shape(new CylinderGeometry(0.33, 0.33, 0.44, 40), steel()), 0, 0.22, 0);
  add(tins, shape(new CylinderGeometry(0.28, 0.28, 0.36, 40), steel()), 0, 0.63, 0);
  add(tins, shape(new SphereGeometry(0.05, 14, 12), steel()), 0, 0.85, 0);

  /* Cabinets and the back worktop, left and right of the oven */
  for (const [from, to] of [
    [-30, -1.2],
    [6.95, 30],
  ] as const) {
    const w = to - from;
    add(root, shape(box(w, 0.13, 1.15), cream), from + w / 2, 0.98, WALL + 0.6);
    add(root, shape(box(w, 3, 1), blue), from + w / 2, -0.55, WALL + 0.52);
    for (let x = from + 0.9; x < to - 0.5; x += 1.6) {
      add(root, shape(box(1.42, 1.5, 0.07), cloth('#b9d5ed')), x, 0.08, WALL + 1.04);
      add(root, shape(new SphereGeometry(0.055, 14, 12), glossy('#f2c14e')), x + 0.5, 0.45, WALL + 1.12);
    }
  }

  /* Her stand mixer */
  const mixer = add(root, new Group(), -4.95, 1.05, WALL + 0.62);
  const red = glossy('#c92f36');
  add(mixer, shape(box(1.35, 0.16, 0.7, 0.08), red), 0, 0.08, 0);
  add(mixer, shape(box(0.34, 1.0, 0.42, 0.13), red), 0.46, 0.6, 0);
  const top = add(mixer, shape(new SphereGeometry(0.34, 32, 24), red), 0, 1.2, 0);
  top.scale.set(2.1, 0.86, 0.95);
  add(mixer, shape(new CylinderGeometry(0.1, 0.1, 0.05, 24), steel()), -0.72, 1.2, 0).rotation.z = Math.PI / 2;
  add(mixer, shape(new CylinderGeometry(0.05, 0.05, 0.3, 16), steel()), -0.28, 0.85, 0);
  add(
    mixer,
    shape(
      lathe([
        [0, 0],
        [0.2, 0],
        [0.34, 0.18],
        [0.4, 0.5],
        [0.42, 0.5],
        [0.42, 0.53],
        [0.38, 0.53],
      ]),
      steel(),
    ),
    -0.28,
    0.17,
    0,
  );

  /* The oven, a cake rising in it */
  const oven = add(root, new Group(), 5.2, 0, WALL + 0.62);
  add(oven, shape(box(3.3, 5, 1.2, 0.16), pink), 0, -0.1, 0);
  add(oven, shape(box(3.34, 0.62, 1.26, 0.14), cloth('#e8909e')), 0, 2.14, 0);
  for (const x of [-1.25, -0.75, 0.75, 1.25]) {
    const knob = add(oven, shape(new CylinderGeometry(0.15, 0.17, 0.14, 28), cream), x, 2.12, 0.68);
    knob.rotation.x = Math.PI / 2;
    add(oven, new Mesh(box(0.035, 0.12, 0.03, 0.01), cloth('#c1272d')), x, 2.17, 0.77);
  }
  add(
    oven,
    new Mesh(
      new PlaneGeometry(0.6, 0.3),
      new MeshBasicMaterial({ map: words('180°', '#ffcf7a', 64, 192, 96, '#4d2c1f') }),
    ),
    0,
    2.13,
    0.645,
  );
  const handle = add(oven, shape(new CylinderGeometry(0.055, 0.055, 2.5, 20), cream), 0, 1.6, 0.76);
  handle.rotation.z = Math.PI / 2;
  add(oven, shape(box(2.75, 1.65, 0.1, 0.16), cloth('#e8909e')), 0, 0.62, 0.61);
  room.oven = new MeshStandardMaterial({
    emissive: '#ffffff',
    emissiveMap: drawn(256, 160, (c) => {
      const g = c.createRadialGradient(128, 100, 10, 128, 90, 160);
      g.addColorStop(0, '#ffd486');
      g.addColorStop(0.5, '#f0973f');
      g.addColorStop(1, '#7c3517');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 160);
      c.fillStyle = '#5a2a19';
      c.fillRect(0, 132, 256, 4);
    }),
    color: '#000000',
  });
  add(oven, new Mesh(new PlaneGeometry(2.35, 1.28), room.oven), 0, 0.62, 0.667);
  add(oven, room.cake, 0, 0.18, 0.7);
  const baked = new MeshStandardMaterial({
    color: '#d58d48',
    roughness: 0.8,
    emissive: '#a34f18',
    emissiveIntensity: 0.4,
  });
  const dome = add(
    room.cake,
    new Mesh(new SphereGeometry(0.5, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), baked),
    0,
    0.26,
    0,
  );
  dome.scale.set(1, 0.75, 0.12);
  add(
    room.cake,
    new Mesh(box(1.12, 0.3, 0.1, 0.05), new MeshStandardMaterial({ color: '#8f8078', roughness: 0.5 })),
    0,
    0.14,
    0,
  );
  const ovenGlow = new SpriteMaterial({
    map: glow,
    transparent: true,
    depthWrite: false,
    opacity: 0.35,
    blending: AdditiveBlending,
  });
  add(oven, new Sprite(ovenGlow), 0, 0.6, 1.0).scale.set(4.6, 3.6, 1);

  /* The counter */
  const planks = drawn(
    1024,
    256,
    (c) => {
      c.fillStyle = '#dba671';
      c.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 90; i++) {
        c.strokeStyle = `rgba(150,92,50,${0.05 + (i % 5) * 0.022})`;
        c.lineWidth = 1 + (i % 3);
        const y = (i * 67) % 256;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(340, y + ((i * 13) % 14) - 7, 680, y - ((i * 7) % 12) + 6, 1024, y);
        c.stroke();
      }
      c.fillStyle = 'rgba(120,70,36,0.35)';
      c.fillRect(0, 84, 1024, 3);
      c.fillRect(0, 170, 1024, 3);
    },
    [7, 1],
  );
  const slab = add(
    root,
    shape(new BoxGeometry(60, 0.24, 2.75), new MeshStandardMaterial({ map: planks, roughness: 0.55 })),
    0,
    -0.12,
    2.1,
  );
  slab.castShadow = false;
  add(root, shape(new BoxGeometry(60, 3, 2.4), cloth('#eeb0b8')), 0, -1.74, 2.1);
  return room;
}

/* On the counter ------------------------------------------------------------- */

export type Props = { swirl: Object3D; whisk: Group; jar: Group; berry: Object3D; snack: Object3D; drops: Mesh[] };

export function makeProps(parts: Parts, root: Group): Props {
  const cream = cloth('#fffaf0');
  const cherry = cloth('#c1272d');

  /* The mixing bowl */
  const bowl = add(root, new Group(), 0, 0, 1.62);
  const hearts = drawn(1024, 256, (c) => {
    c.fillStyle = '#f2a9b5';
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = '#fff8f0';
    for (let i = 0; i < 16; i++) {
      heartPath(c, 32 + i * 64, 78, 15);
      heartPath(c, i * 64, 146, 15);
    }
  });
  const side = new MeshStandardMaterial({ map: hearts, roughness: 0.3, side: DoubleSide });
  add(
    bowl,
    shape(
      lathe(
        [
          [0.42, 0.0],
          [0.5, 0.02],
          [0.74, 0.16],
          [0.96, 0.4],
          [1.08, 0.68],
          [1.12, 0.86],
        ],
        72,
      ),
      side,
    ),
  );
  add(bowl, shape(new TorusGeometry(1.12, 0.055, 14, 72), glossy('#fffaf0')), 0, 0.87, 0).rotation.x = Math.PI / 2;
  add(
    bowl,
    shape(
      lathe(
        [
          [1.1, 0.86],
          [1.04, 0.6],
          [0.9, 0.4],
        ],
        60,
      ),
      new MeshStandardMaterial({ color: '#e68f9e', roughness: 0.4, side: DoubleSide }),
    ),
  );
  const batter = new MeshStandardMaterial({ color: '#fbe3ae', roughness: 0.38 });
  const pool = add(bowl, shape(new CircleGeometry(1.06, 56), batter), 0, 0.7, 0);
  pool.rotation.x = -Math.PI / 2;
  const swirl = add(bowl, new Group(), 0, 0.7, 0);
  const curl: [number, number, number][] = Array.from({ length: 50 }, (_, i) => {
    const a = i * 0.33;
    const r = 0.12 + i * 0.0165;
    return [Math.cos(a) * r, 0, Math.sin(a) * r];
  });
  const ridge = add(swirl, shape(tube(curl, 0.055, 220), batter));
  ridge.scale.y = 0.6;

  /* The whisk: its tip at the origin, its handle up */
  const whisk = add(root, new Group());
  const wire = steel();
  for (let i = 0; i < 4; i++) {
    const loop = shape(
      tube(
        [
          [0, 0.98, 0],
          [0.14, 0.7, 0],
          [0.2, 0.36, 0],
          [0.12, 0.07, 0],
          [0, 0, 0],
          [-0.12, 0.07, 0],
          [-0.2, 0.36, 0],
          [-0.14, 0.7, 0],
          [0, 0.98, 0],
        ],
        0.013,
        60,
      ),
      wire,
    );
    loop.rotation.y = (i / 4) * Math.PI;
    whisk.add(loop);
  }
  add(whisk, shape(new CylinderGeometry(0.05, 0.045, 0.16, 20), wire), 0, 1.02, 0);
  add(whisk, shape(box(0.13, 0.75, 0.13, 0.06), wood('#b97a48')), 0, 1.44, 0);

  /* The sprinkle jar: held by its middle, its mouth up */
  const jar = add(root, new Group());
  const glass = new MeshStandardMaterial({ color: '#bcdcf3', roughness: 0.08, transparent: true, opacity: 0.5 });
  add(
    jar,
    shape(
      lathe([
        [0, -0.3],
        [0.13, -0.3],
        [0.15, -0.27],
        [0.15, 0.2],
        [0.12, 0.26],
      ]),
      glass,
    ),
  ).castShadow = false;
  const tones = ['#ee7f92', '#6fa6d6', '#f0bf45', '#c1272d', '#8dbb7b'].map((c) => glossy(c));
  const crumb = new CylinderGeometry(0.014, 0.014, 0.075, 8);
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4;
    const r = 0.105 * Math.sqrt((i % 9) / 9);
    const one = add(jar, new Mesh(crumb, tones[i % 5]!), Math.cos(a) * r, -0.27 + (i / 90) * 0.4, Math.sin(a) * r);
    one.rotation.set(i, i * 1.3, i * 0.7);
  }
  add(jar, shape(new CylinderGeometry(0.145, 0.145, 0.1, 28), cherry), 0, 0.3, 0);
  const drops = Array.from({ length: 22 }, (_, i) => {
    const one = add(root, new Mesh(new CylinderGeometry(0.021, 0.021, 0.11, 8), tones[i % 5]!));
    one.visible = false;
    return one;
  });

  /* Strawberries */
  const red = new MeshStandardMaterial({ color: '#d92f38', roughness: 0.36 });
  const green = cloth('#6f9a4e');
  const strawberry = () => {
    const b = new Group();
    b.add(sculpt(parts, 'berry', red), sculpt(parts, 'leaves', green));
    return b;
  };
  const dish = add(root, new Group(), 4.02, 0, 1.75);
  const spots = drawn(512, 128, (c) => {
    c.fillStyle = '#9fc4e4';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#fffaf0';
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.arc(i * 32 + 8, i % 2 ? 52 : 82, 6.5, 0, 7);
      c.fill();
    }
  });
  add(
    dish,
    shape(
      lathe(
        [
          [0.26, 0],
          [0.34, 0.02],
          [0.52, 0.16],
          [0.62, 0.36],
          [0.65, 0.44],
        ],
        56,
      ),
      new MeshStandardMaterial({ map: spots, roughness: 0.3, side: DoubleSide }),
    ),
  );
  add(dish, shape(new TorusGeometry(0.65, 0.035, 12, 56), glossy('#fffaf0')), 0, 0.44, 0).rotation.x = Math.PI / 2;
  const spotsFor: [number, number, number, number][] = [
    [0.3, 0.42, 0.22, 0.6],
    [0.38, 0.42, -0.12, -0.9],
    [0.02, 0.42, 0.36, 1.2],
    [-0.32, 0.42, 0.22, 0.2],
    [0.05, 0.42, -0.34, 2],
    [-0.36, 0.42, -0.15, -1.4],
    [0.17, 0.6, 0.04, 0.9],
  ];
  for (const [x, y, z, t] of spotsFor) {
    const b = add(dish, strawberry(), x, y, z);
    b.rotation.set(Math.sin(t) * 0.9, t, Math.cos(t) * 0.9);
    b.scale.setScalar(1.18);
  }
  const berry = add(dish, strawberry(), -0.16, 0.62, 0.1);
  berry.rotation.set(0.25, 0.3, 0.35);
  berry.scale.setScalar(1.18);
  const snack = strawberry();
  snack.visible = false;

  /* A finished cake, because one is always finished */
  const cake = add(root, new Group(), -4.35, 0, 1.75);
  add(
    cake,
    shape(
      lathe(
        [
          [0, 0],
          [0.4, 0],
          [0.34, 0.05],
          [0.1, 0.1],
          [0.09, 0.3],
          [0.2, 0.37],
          [0.92, 0.4],
          [0.94, 0.45],
          [0, 0.45],
        ],
        56,
      ),
      glossy('#fffaf2'),
    ),
  );
  const icing = new MeshStandardMaterial({ color: '#f7b7c3', roughness: 0.45 });
  add(
    cake,
    shape(
      lathe(
        [
          [0, 0.45],
          [0.7, 0.45],
          [0.72, 0.5],
          [0.72, 1.12],
          [0.66, 1.2],
          [0, 1.22],
        ],
        64,
      ),
      icing,
    ),
  );
  const chocolate = glossy('#5a3020');
  add(
    cake,
    shape(
      lathe(
        [
          [0, 1.2],
          [0.62, 1.2],
          [0.71, 1.17],
          [0.735, 1.08],
          [0.72, 1.04],
        ],
        64,
      ),
      chocolate,
    ),
  );
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const l = 0.1 + ((i * 7) % 5) * 0.06;
    add(
      cake,
      shape(new CylinderGeometry(0.052, 0.058, l, 12), chocolate),
      Math.sin(a) * 0.715,
      1.07 - l / 2,
      Math.cos(a) * 0.715,
    );
    add(cake, shape(new SphereGeometry(0.062, 12, 10), chocolate), Math.sin(a) * 0.715, 1.07 - l, Math.cos(a) * 0.715);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    add(cake, shape(new SphereGeometry(0.085, 14, 12), glossy('#fffaf2')), Math.sin(a) * 0.75, 0.5, Math.cos(a) * 0.75);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const x = Math.sin(a) * 0.45;
    const z = Math.cos(a) * 0.45;
    const cream1 = add(
      cake,
      shape(
        lathe(
          [
            [0, 0],
            [0.15, 0],
            [0.16, 0.05],
            [0.1, 0.11],
            [0.08, 0.14],
            [0, 0.2],
          ],
          24,
        ),
        cream,
      ),
      x,
      1.2,
      z,
    );
    cream1.rotation.y = a;
    const b = add(cake, strawberry(), x, 1.47, z);
    b.rotation.set(Math.PI + 0.1, a, 0);
  }

  /* Her recipe notebook */
  const book = add(root, new Group(), -2.75, 0.02, 2.55);
  book.rotation.y = 0.12;
  const page = (left: boolean) =>
    drawn(384, 480, (c) => {
      c.fillStyle = '#fffaf0';
      c.fillRect(0, 0, 384, 480);
      c.fillStyle = '#9b3b3b';
      c.font = 'italic 600 46px Fraunces, Georgia, serif';
      c.textAlign = 'center';
      c.fillText(left ? 'Sunday cake' : 'with love', 192, 74);
      c.strokeStyle = '#c39a7c';
      c.lineWidth = 7;
      c.lineCap = 'round';
      for (let i = 0; i < (left ? 8 : 3); i++) {
        c.beginPath();
        c.moveTo(46, 130 + i * 42);
        c.quadraticCurveTo(190, 122 + i * 42, 336 - ((i * 53) % 90), 130 + i * 42);
        c.stroke();
      }
      if (!left) {
        c.fillStyle = '#ee9aa8';
        c.scale(1, 1.5);
        heartPath(c, 192, 222, 66);
      }
    });
  for (const s of [-1, 1]) {
    const cover = add(book, shape(box(0.82, 0.04, 1.02, 0.02), cloth('#a8353b')), s * 0.41, 0.0, 0);
    cover.rotation.z = s * 0.02;
    const g = new PlaneGeometry(0.76, 0.94, 16, 1);
    g.rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) * s + 0.38) / 0.76;
      p.setY(i, 0.05 + Math.sin(Math.min(u * 1.5 + 0.1, 1) * Math.PI) * 0.075);
    }
    g.computeVertexNormals();
    add(book, shape(g, new MeshStandardMaterial({ map: page(s < 0), roughness: 0.95 })), s * 0.39, 0, 0);
  }

  /* Chai, going cold as usual */
  const chai = add(root, new Group(), 1.62, 0, 2.3);
  add(
    chai,
    shape(
      lathe(
        [
          [0, 0],
          [0.17, 0],
          [0.18, 0.02],
          [0.225, 0.5],
          [0.235, 0.52],
          [0.21, 0.52],
          [0.2, 0.45],
        ],
        40,
      ),
      steel(),
    ),
  );
  add(chai, new Mesh(new CircleGeometry(0.205, 32), glossy('#b87a49')), 0, 0.46, 0).rotation.x = -Math.PI / 2;

  /* Cookies, cooling */
  const rack = add(root, new Group(), 5.75, 0, 1.95);
  for (let i = 0; i < 9; i++) {
    const rung = add(rack, shape(new CylinderGeometry(0.014, 0.014, 1.15, 8), steel()), -0.88 + i * 0.22, 0.13, 0);
    rung.rotation.x = Math.PI / 2;
  }
  for (const z of [-0.56, 0.56])
    add(rack, shape(new CylinderGeometry(0.02, 0.02, 1.85, 8), steel()), 0, 0.13, z).rotation.z = Math.PI / 2;
  const dough = cloth('#d99a55');
  for (let i = 0; i < 6; i++) {
    const cookie = add(rack, new Group(), -0.6 + (i % 3) * 0.6, 0.19, i < 3 ? -0.27 : 0.27);
    add(cookie, shape(new SphereGeometry(0.265, 28, 18), dough)).scale.y = 0.27;
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + i;
      const r = 0.075 * Math.sqrt(j);
      add(
        cookie,
        shape(new SphereGeometry(0.036, 10, 8), chocolate),
        Math.cos(a) * r,
        0.062 - r * 0.07,
        Math.sin(a) * r,
      );
    }
  }

  /* Flour: the bag, and what got away */
  const bag = add(root, new Group(), -6.35, 0, 1.55);
  add(bag, shape(box(0.95, 1.25, 0.56, 0.1), cloth('#fdf0dc')), 0, 0.62, 0);
  add(bag, shape(box(0.99, 0.2, 0.6, 0.07), cloth('#ecd7b9')), 0, 1.28, 0);
  add(bag, picture(0.92, 0.34, words('eggless', '#fffaf0', 76, 384, 140, '#e78c9b')), 0, 0.48, 0.285);
  const spill = add(
    root,
    new Mesh(
      new PlaneGeometry(3.6, 1.2),
      new MeshStandardMaterial({
        transparent: true,
        depthWrite: false,
        roughness: 1,
        map: drawn(512, 200, (c) => {
          for (let i = 0; i < 260; i++) {
            const a = i * 2.4;
            const r = Math.sqrt(i / 260);
            const x = 256 + Math.cos(a) * r * 215;
            const y = 100 + Math.sin(a) * r * 78;
            const s = 26 * (1.15 - r) + ((i * 7) % 6);
            const g = c.createRadialGradient(x, y, 0, x, y, s);
            g.addColorStop(0, 'rgba(255,253,248,0.55)');
            g.addColorStop(1, 'rgba(255,253,248,0)');
            c.fillStyle = g;
            c.fillRect(x - s, y - s, s * 2, s * 2);
          }
        }),
      }),
    ),
    0,
    0.006,
    2.35,
  );
  spill.rotation.x = -Math.PI / 2;
  spill.receiveShadow = true;
  const pin = add(root, new Group(), 1.0, 0.13, 3.0);
  pin.rotation.set(0, 0.16, Math.PI / 2);
  add(pin, shape(new CylinderGeometry(0.125, 0.125, 1.2, 28), wood('#dcab77')));
  for (const s of [-1, 1]) add(pin, shape(new CylinderGeometry(0.05, 0.06, 0.3, 16), cloth('#c1272d')), 0, s * 0.74, 0);
  return { swirl, whisk, jar, berry, snack, drops };
}

export function makeHearts(root: Group) {
  const s = new Shape();
  s.moveTo(0, -0.2);
  s.bezierCurveTo(-0.34, 0.04, -0.2, 0.28, 0, 0.09);
  s.bezierCurveTo(0.2, 0.28, 0.34, 0.04, 0, -0.2);
  const g = new ExtrudeGeometry(s, {
    depth: 0.05,
    bevelSize: 0.035,
    bevelThickness: 0.04,
    bevelSegments: 6,
    curveSegments: 20,
  });
  return ['#d42f3a', '#f08a9b', '#d42f3a'].map((c) => {
    const h = add(root, shape(g, glossy(c)));
    h.visible = false;
    return h;
  });
}

/** A wisp of steam. */
export function makeSteam(room: Room, root: Group) {
  const puff = drawn(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  for (const [x, y, z, size] of [
    [1.62, 0.55, 2.3, 0.34],
    [6.2, 2.5, WALL + 0.8, 0.5],
  ] as const)
    for (let i = 0; i < 6; i++) {
      const sprite = add(
        root,
        new Sprite(new SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })),
        x,
        y,
        z,
      );
      room.steam.push({ sprite, x, y, at: i / 6, size });
    }
}
