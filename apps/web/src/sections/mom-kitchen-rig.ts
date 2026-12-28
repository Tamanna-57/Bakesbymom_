/**
 * The puppets behind Mom's kitchen. The drawing was cut into heads, bodies, arms and tools, all packed in one picture
 * (public/kitchen/puppets.webp, their cream paper edge in puppets-edge.webp). Each piece is a small mesh: heads turn
 * on their necks, and arms have a shoulder, an elbow and a wrist that follow the hand.
 *
 * Positions are in the drawing's own units (x from about 200 to 600, the counter's back edge at y = 318).
 */
import sheet from './mom-kitchen-parts.json';

/** The part of the drawing the canvas shows: left, top, width, height. */
export const view = [180, 6, 456, 386] as const;

type Point = [number, number];
type Move = (x: number, y: number) => Point;
type Part = keyof typeof sheet.parts;

const person = {
  /** How far the body leans to the right at head height, and how far it dips. */
  lean: 0,
  dip: 0,
  /** The head: tilt in degrees, then how far the face turns right and down. */
  tilt: 0,
  turn: 0,
  nod: 0,
  /** Below 0 the mouth closes, above 0 it opens wider. */
  mouth: 0,
  /** How far plaits and ponytails swing, in degrees. */
  swing: 0,
};

export const restPose = () => ({
  mom: { ...person, open: 0 },
  big: { ...person, down: 0, shut: 0 },
  small: { ...person, open: 0 },
  /** Mom's hand and how far it has turned, in degrees; `dab` is 1 while the spoon is out of the bowl. */
  hand: { x: 372, y: 233, turn: 0, dab: 0 },
  pin: { x: 322, y: 338 },
  cutter: { x: 452, y: 338 },
  dough: 1,
  holes: [0, 0, 0],
  batter: 0,
});
export type Pose = ReturnType<typeof restPose>;

/** Where the stars are cut from the dough. */
export const cuts: Point[] = [
  [454, 341],
  [434, 352],
  [415, 341],
];

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const spin = (x: number, y: number, about: Point, degrees: number): Point => {
  const a = (degrees * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [dx, dy] = [x - about[0], y - about[1]];
  return [about[0] + c * dx - s * dy, about[1] + s * dx + c * dy];
};

function body(p: typeof person, aside: number): Move {
  return (x, y) => {
    const up = Math.max(0, (318 - y) / 100);
    return [x + aside + p.lean * up, y + p.dip * Math.min(1, up * 1.4)];
  };
}

interface Head {
  neck: Point;
  /** Centre and half size. */
  face: [number, number, number, number];
  mouth: [number, number, number, number];
  /** Hair that swings: where it hangs from and which way, and its reach. */
  hair: { root: Point; to: Point; wide: number }[];
}

const heads: Record<'mom' | 'big' | 'small', Head> = {
  mom: { neck: [456, 176], face: [432, 122, 56, 62], mouth: [434, 141, 25, 20], hair: [] },
  big: {
    neck: [282, 222],
    face: [292, 184, 46, 50],
    mouth: [293, 204, 21, 17],
    hair: [
      { root: [236, 212], to: [222, 290], wide: 22 },
      { root: [254, 220], to: [272, 290], wide: 20 },
    ],
  },
  small: {
    neck: [518, 266],
    face: [505, 236, 46, 42],
    mouth: [502, 250, 20, 15],
    hair: [
      { root: [570, 208], to: [588, 270], wide: 34 },
      { root: [468, 192], to: [460, 262], wide: 13 },
    ],
  },
};

function head(h: Head, p: typeof person, on: Move): Move {
  const neck = on(...h.neck);
  return (x0, y0) => {
    let [x, y] = [x0, y0];
    const near = ([cx, cy, rx, ry]: number[], soft: number) =>
      1 - smooth(soft, 1, Math.hypot((x0 - cx!) / rx!, (y0 - cy!) / ry!));
    for (const lock of h.hair) {
      const long = Math.hypot(lock.to[0] - lock.root[0], lock.to[1] - lock.root[1]);
      const [ux, uy] = [(lock.to[0] - lock.root[0]) / long, (lock.to[1] - lock.root[1]) / long];
      const [dx, dy] = [x0 - lock.root[0], y0 - lock.root[1]];
      const along = (dx * ux + dy * uy) / long;
      const beside = 1 - smooth(0.7, 1, Math.abs(dx * uy - dy * ux) / lock.wide);
      if (along > 0 && beside > 0) [x, y] = spin(x, y, lock.root, p.swing * smooth(0, 0.8, along) * beside);
    }
    // The lower lip and chin move; the upper lip stays
    const lip = near(h.mouth, 0.45) * smooth(-0.35, 0.35, (y0 - h.mouth[1]) / h.mouth[3]);
    y += p.mouth * 4.5 * lip;
    const face = near(h.face, 0.35);
    x += p.turn * (0.35 + 0.65 * face);
    y += p.nod * (0.25 + 0.75 * face);
    [x, y] = spin(x, y, h.neck, p.tilt);
    return [x + neck[0] - h.neck[0], y + neck[1] - h.neck[1]];
  };
}

/** Shoulder, elbow and hand as drawn, and how far the wrist is from the hand. */
interface Arm {
  joints: [Point, Point, Point];
  wrist: number;
}

const arms = {
  mom: {
    joints: [
      [415, 184],
      [386, 260],
      [341, 231],
    ],

    wrist: 17,
  },
  bigLeft: {
    joints: [
      [250, 246],
      [254, 292],
      [311, 324],
    ],

    wrist: 12,
  },
  bigRight: {
    joints: [
      [318, 240],
      [341, 283],
      [353, 312],
    ],

    wrist: 9,
  },
  smallLeft: {
    joints: [
      [489, 266],
      [469, 298],
      [447, 322],
    ],

    wrist: 10,
  },
  smallRight: {
    joints: [
      [535, 276],
      [526, 308],
      [474, 338],
    ],

    wrist: 10,
  },
} satisfies Record<string, Arm>;

const gap = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Carries a point along with a bone that went from a–b to c–d. */
function bone(a: Point, b: Point, c: Point, d: Point): Move {
  const [was, is] = [gap(a, b), gap(c, d)];
  const [ux, uy] = [(b[0] - a[0]) / was, (b[1] - a[1]) / was];
  const [vx, vy] = [(d[0] - c[0]) / is, (d[1] - c[1]) / is];
  return (x, y) => {
    const along = ((x - a[0]) * ux + (y - a[1]) * uy) * (is / was);
    const beside = (y - a[1]) * ux - (x - a[0]) * uy;
    return [c[0] + vx * along - vy * beside, c[1] + vy * along + vx * beside];
  };
}

/** `turn` is the hand's own turn in degrees. */
function arm({ joints: [s, e, h], wrist }: Arm, shoulder: Point, hand: Point, turn: number): Move {
  let [upper, lower] = [gap(s, e), gap(e, h)];
  const reach = Math.max(1, gap(shoulder, hand));
  // A cartoon arm may stretch a little to get there
  const stretch = Math.max(1, reach / ((upper + lower) * 0.985));
  upper *= stretch;
  lower *= stretch;
  // The elbow stays on the side it was drawn on
  const side = (e[0] - s[0]) * (h[1] - s[1]) - (e[1] - s[1]) * (h[0] - s[0]);
  const along = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper ** 2 - along ** 2)) * Math.sign(side);
  const [ux, uy] = [(hand[0] - shoulder[0]) / reach, (hand[1] - shoulder[1]) / reach];
  const elbow: Point = [shoulder[0] + ux * along - uy * -out, shoulder[1] + uy * along + ux * -out];
  const first = bone(s, e, shoulder, elbow);
  const second = bone(e, h, elbow, hand);
  const [a1, a2] = [gap(s, e), gap(e, h)];
  const [fx, fy] = [(h[0] - e[0]) / a2, (h[1] - e[1]) / a2];
  let [bx, by] = [(e[0] - s[0]) / a1 + fx, (e[1] - s[1]) / a1 + fy];
  const b = Math.hypot(bx, by);
  bx /= b;
  by /= b;
  return (x, y) => {
    const past = smooth(-13, 13, (x - e[0]) * bx + (y - e[1]) * by);
    const held = smooth(-wrist - 6, -wrist + 6, (x - h[0]) * fx + (y - h[1]) * fy) * past;
    const p = first(x, y);
    const q = second(x, y);
    const r = spin(x + hand[0] - h[0], y + hand[1] - h[1], hand, turn);
    const mix = (i: 0 | 1) => (p[i] * (1 - past) + q[i] * past) * (1 - held) + r[i] * held;
    return [mix(0), mix(1)];
  };
}

const shift =
  (from: Point, to: Point, wide = 1, high = wide): Move =>
  (x, y) => [to[0] + (x - from[0]) * wide, to[1] + (y - from[1]) * high];

interface Layer {
  part: Part;
  move: Move;
  /** The cream paper edge, or the piece itself. */
  edge?: boolean;
  alpha?: number;
}

/** Every layer of one frame, back to front. */
function layers(p: Pose): Layer[] {
  // A step apart, so that everyone has room to work
  const onMom = body(p.mom, 5);
  const onBig = body(p.big, -10);
  const onSmall = body(p.small, 7);
  const momHead = head(heads.mom, p.mom, onMom);
  const bigHead = head(heads.big, p.big, onBig);
  const smallHead = head(heads.small, p.small, onSmall);

  const { hand, pin, cutter } = p;
  const momArm = arm(arms.mom, onMom(...arms.mom.joints[0]), [hand.x, hand.y], hand.turn);
  const spoon: Move = (x, y) => spin(x + hand.x - 341, y + hand.y - 231, [hand.x, hand.y], hand.turn);
  const roller: Move = (x, y) => [pin.x - (x - 254) * 0.8, pin.y + (y - 361) * 0.8];
  const bigLeft = arm(arms.bigLeft, onBig(...arms.bigLeft.joints[0]), [pin.x - 22, pin.y - 2], 0);
  const bigRight = arm(arms.bigRight, onBig(...arms.bigRight.joints[0]), [pin.x + 19, pin.y - 15], 4);
  const cut = arm(arms.smallLeft, onSmall(...arms.smallLeft.joints[0]), [cutter.x - 1, cutter.y - 16], 0);
  const steady = arm(arms.smallRight, onSmall(...arms.smallRight.joints[0]), onSmall(474, 338), 0);
  const bowl = shift([160, 354], [364, 326], 0.76);
  const dough = shift([380, 346], [382, 346], p.dough, 1 + (p.dough - 1) * 0.6);

  const mixing: Layer[] = [
    { part: 'spoon', move: spoon },
    { part: 'Marm', move: momArm },
  ];
  const out = p.hand.dab > 0.5;
  const people: Layer[] = [
    { part: 'Mbody', move: onMom },
    { part: 'Mhead', move: momHead },
    { part: 'Marm', move: momArm },
    { part: 'Bbody', move: onSmall },
    { part: 'Bhead', move: smallHead },
    { part: 'BarmR', move: steady },
    { part: 'BarmL', move: cut },
    { part: 'Abody', move: onBig },
    { part: 'Ahead', move: bigHead },
    { part: 'AarmL', move: bigLeft },
    { part: 'AarmR', move: bigRight },
  ];
  return [
    ...people.map((l) => ({ ...l, edge: true })),
    { part: 'spoon', move: spoon, edge: true },
    { part: 'Mbody', move: onMom },
    { part: 'Mhead', move: momHead },
    { part: 'Mopen', move: momHead, alpha: Math.round(p.mom.open) },
    { part: 'Bbody', move: onSmall },
    { part: 'Bhead', move: smallHead },
    { part: 'Bopen', move: smallHead, alpha: Math.round(p.small.open) },
    { part: 'Abody', move: onBig },
    { part: 'bowl', move: bowl, edge: true },
    { part: 'bowl', move: bowl },
    ...(out ? [] : mixing.slice(0, 1)),
    { part: 'bowlF', move: bowl },
    ...(out ? [] : mixing.slice(1)),
    { part: 'dough', move: dough, edge: true },
    { part: 'dough', move: dough },
    ...cuts.map((at, i): Layer => ({ part: 'hole', move: shift([415, 357], at, 0.85), alpha: p.holes[i] })),
    { part: 'pin', move: roller, edge: true },
    { part: 'pin', move: roller },
    { part: 'AarmR', move: bigRight },
    { part: 'AarmL', move: bigLeft },
    { part: 'Ahead', move: bigHead },
    { part: 'Adown', move: bigHead, alpha: Math.round(p.big.down) },
    { part: 'Ashut', move: bigHead, alpha: Math.round(p.big.shut) },
    { part: 'dab', move: bigHead, alpha: p.batter },
    ...(out ? mixing : []),
    { part: 'BarmR', move: steady },
    { part: 'cutter', move: shift([447, 338], [cutter.x, cutter.y]) },
    { part: 'BarmL', move: cut },
  ];
}

/* Drawing ------------------------------------------------------------------- */

const vertex = `
attribute vec2 at;
attribute vec2 uv;
varying vec2 spot;
void main() {
  spot = uv;
  vec2 p = (at - vec2(${view[0]}., ${view[1]}.)) / vec2(${view[2]}., ${view[3]}.);
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}`;

const fragment = `
precision mediump float;
varying vec2 spot;
uniform sampler2D art;
uniform float alpha;
void main() { gl_FragColor = texture2D(art, spot) * alpha; }`;

/** Mesh squares are about this many units wide: fine enough for lips and elbows. */
const CELL = 5;

interface Mesh {
  corners: Point[];
  /** Where this mesh starts in the index buffer, and how many indices it has. */
  first: number;
  count: number;
}

function picture(src: string) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

export interface Puppets {
  draw: (pose: Pose) => void;
  destroy: () => void;
}

/** Null where WebGL is missing: the still picture stays up. */
export async function puppets(canvas: HTMLCanvasElement): Promise<Puppets | null> {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const pictures = await Promise.all([picture('/kitchen/puppets.webp'), picture('/kitchen/puppets-edge.webp')]);

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const meshes = {} as Record<Part, Mesh>;
  const uvs: number[] = [];
  const order: number[] = [];
  let most = 0;
  for (const [name, [x = 0, y = 0, w = 0, h = 0, left = 0, top = 0]] of Object.entries(sheet.parts)) {
    const [across, down] = [Math.ceil(w / CELL), Math.ceil(h / CELL)];
    const corners: Point[] = [];
    const base = uvs.length / 2;
    const first = order.length;
    for (let j = 0; j <= down; j++) {
      for (let i = 0; i <= across; i++) {
        const [dx, dy] = [(w * i) / across, (h * j) / down];
        corners.push([x + dx, y + dy]);
        uvs.push((left + dx * sheet.scale) / sheet.width, (top + dy * sheet.scale) / sheet.height);
        if (i < across && j < down) {
          const k = base + j * (across + 1) + i;
          order.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
        }
      }
    }
    meshes[name as Part] = { corners, first, count: order.length - first };
    most = Math.max(most, corners.length);
  }

  const buffer = (name: string, data: BufferSource | number, use: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    if (typeof data === 'number') gl.bufferData(gl.ARRAY_BUFFER, data, use);
    else gl.bufferData(gl.ARRAY_BUFFER, data, use);
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  };
  buffer('uv', new Float32Array(uvs), gl.STATIC_DRAW);
  // The positions stay bound: they are rewritten for every layer
  const positions = new Float32Array(uvs.length);
  buffer('at', positions.byteLength, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  pictures.forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const art = gl.getUniformLocation(program, 'art');
  const alpha = gl.getUniformLocation(program, 'alpha');

  const starts = {} as Record<Part, number>;
  let start = 0;
  for (const name of Object.keys(meshes) as Part[]) {
    starts[name] = start;
    start += meshes[name].corners.length;
  }
  const moved = new Float32Array(most * 2);

  let last: Pose | null = null;
  const draw = (pose: Pose) => {
    last = pose;
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const layer of layers(pose)) {
      const strength = layer.alpha ?? 1;
      if (strength <= 0) continue;
      const mesh = meshes[layer.part];
      mesh.corners.forEach(([x, y], i) => {
        const to = layer.move(x, y);
        moved[i * 2] = to[0];
        moved[i * 2 + 1] = to[1];
      });
      gl.bufferSubData(gl.ARRAY_BUFFER, starts[layer.part] * 8, moved.subarray(0, mesh.corners.length * 2));
      gl.uniform1i(art, layer.edge ? 1 : 0);
      gl.uniform1f(alpha, strength);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, mesh.first * 2);
    }
  };

  const fit = () => {
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.min(1600, Math.round(canvas.clientWidth * sharp));
    canvas.height = Math.round((canvas.width * view[3]) / view[2]);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (last) draw(last);
  };
  const resized = new ResizeObserver(fit);
  resized.observe(canvas);
  fit();
  return {
    draw,
    destroy: () => {
      resized.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
