import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three';
import { Face, type FaceLook, type Mood } from './face';

/** The sculpted parts by name (public/models/mom-kitchen.glb, made by scripts/kitchen-models.mjs). */
export type Parts = (name: string) => { geometry: BufferGeometry; matrix: Matrix4 };

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export const cloth = (color: string, map: CanvasTexture | null = null) =>
  new MeshStandardMaterial({ color, map, roughness: 0.88 });
export const glossy = (color: string) => new MeshStandardMaterial({ color, roughness: 0.32 });
const hairStuff = (color: string) => new MeshStandardMaterial({ color, roughness: 0.52 });
const skinStuff = (color: string) => new MeshStandardMaterial({ color, roughness: 0.62 });

export function drawn(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

export function add<T extends Object3D>(parent: Object3D, child: T, x = 0, y = 0, z = 0): T {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

export function shape(geometry: BufferGeometry, material: Material) {
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A sculpted part as a mesh. `flat` lays a picture over it from the front, `flat` units across. */
export function sculpt(parts: Parts, name: string, material: Material, flat?: number) {
  const { geometry: packed, matrix } = parts(name);
  let geometry = packed;
  if (flat) {
    // Points are packed small in the file; unpack them to work out where each one falls on the picture
    geometry = packed.clone();
    const p = packed.getAttribute('position');
    const uv = new Float32Array(p.count * 2);
    const at = new Vector3();
    for (let i = 0; i < p.count; i++) {
      at.fromBufferAttribute(p, i).applyMatrix4(matrix);
      uv[i * 2] = at.x / flat + 0.5;
      uv[i * 2 + 1] = at.y / flat + 0.5;
    }
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  }
  const mesh = shape(geometry, material);
  mesh.applyMatrix4(matrix);
  const holder = new Group();
  holder.add(mesh);
  return holder;
}

/* Arms --------------------------------------------------------------------- */

const RINGS = 22;
const SIDES = 16;

/** A soft tube, reshaped every frame to follow a bent arm. */
class Tube {
  readonly mesh: Mesh;
  private pos = new Float32Array((RINGS + 1) * (SIDES + 1) * 3);
  private nor = new Float32Array(this.pos.length);

  constructor(
    material: Material,
    private radius: (t: number) => number,
  ) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('normal', new BufferAttribute(this.nor, 3).setUsage(DynamicDrawUsage));
    const index: number[] = [];
    for (let i = 0; i < RINGS; i++)
      for (let j = 0; j < SIDES; j++) {
        const a = i * (SIDES + 1) + j;
        const b = a + SIDES + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    geometry.setIndex(index);
    this.mesh = shape(geometry, material);
    this.mesh.frustumCulled = false;
  }

  follow(path: (t: number, out: Vector3) => void, from: number, to: number) {
    const p = new Vector3();
    const q = new Vector3();
    const dir = new Vector3();
    const side = new Vector3();
    const up = new Vector3();
    for (let i = 0; i <= RINGS; i++) {
      const s = i / RINGS;
      const t = from + (to - from) * s;
      path(t, p);
      path(t + 0.01, q);
      dir.subVectors(q, p).normalize();
      side.crossVectors(dir, Z).normalize();
      up.crossVectors(side, dir);
      const r = this.radius(s);
      for (let j = 0; j <= SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const c = Math.cos(a);
        const n = Math.sin(a);
        const k = (i * (SIDES + 1) + j) * 3;
        for (const [o, axis] of AXES) {
          const d = side[axis] * c + up[axis] * n;
          this.nor[k + o] = d;
          this.pos[k + o] = p[axis] + d * r;
        }
      }
    }
    const { position, normal } = this.mesh.geometry.attributes;
    position!.needsUpdate = normal!.needsUpdate = true;
  }
}
const Z = v(0.05, 0.02, 1).normalize();
const AXES = [
  [0, 'x'],
  [1, 'y'],
  [2, 'z'],
] as const;

/** Where a tool sits in each closed hand, from the wrist. */
const HOLD = {
  handGrip: v(0, -0.33, 0.13),
  handHold: v(0, -0.32, 0.235),
  handPinch: v(0, -0.42, 0.24),
  handRest: v(0, 0, 0),
};
/** Hands are a little big for their arms, as in any good storybook. */
const HANDS = 1.28;

export type HandPose = {
  /** The way the fingers leave the wrist, and the way the palm faces. */
  fingers: Vector3;
  palm: Vector3;
};

export class Arm {
  readonly group = new Group();
  readonly hand = new Group();
  /** What the arm reaches for: the wrist, or for a closed hand the thing it holds. */
  readonly target: Vector3;
  private sleeve: Tube;
  private forearm: Tube;
  private cuff: Tube;
  private wrist = new Vector3();
  private elbow = new Vector3();

  constructor(
    parts: Parts,
    private o: {
      shoulder: Vector3;
      bones: [number, number];
      /** The way the elbow falls. */
      elbow: Vector3;
      target: Vector3;
      hand: keyof typeof HOLD;
      /** The person's own right hand, which is on the left as we look at them. */
      right?: boolean;
      size: number;
      sleeve: Material;
      cuff: Material;
      skin: string;
      pose: HandPose;
    },
  ) {
    this.target = o.target.clone();
    const s = o.size;
    this.sleeve = new Tube(o.sleeve, (t) => s * (0.27 - 0.045 * t + 0.02 * Math.sin(t * 9)));
    this.forearm = new Tube(skinStuff(o.skin), (t) => s * (0.17 - 0.052 * t * t));
    this.cuff = new Tube(o.cuff, (t) => s * (t < 0.08 || t > 0.92 ? 0.225 : 0.262));
    const palm = sculpt(parts, o.hand, skinStuff(o.skin));
    palm.scale.set(o.right ? -s : s, s, s).multiplyScalar(HANDS);
    this.hand.add(palm);
    this.group.add(this.sleeve.mesh, this.forearm.mesh, this.cuff.mesh, this.hand);
    this.pose(o.pose);
    this.update(0);
  }

  pose({ fingers, palm }: HandPose) {
    const y = fingers.clone().normalize().negate();
    const x = y.clone().cross(palm).normalize();
    this.hand.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
  }

  /** `lift` is how far the body has risen, taking the shoulder with it. */
  update(lift: number) {
    const { shoulder, bones, elbow: fall, size } = this.o;
    const s = shoulder.clone();
    s.y += lift;
    this.wrist.copy(this.target);
    this.wrist.sub(
      HOLD[this.o.hand]
        .clone()
        .multiplyScalar(size * HANDS)
        .applyQuaternion(this.hand.quaternion),
    );
    this.hand.position.copy(this.wrist);
    const reach = this.wrist.clone().sub(s);
    const [a, b] = bones;
    const d = Math.min(reach.length(), a + b - 0.01);
    reach.normalize();
    const along = (a * a + d * d - b * b) / (2 * d);
    const out = Math.sqrt(Math.max(a * a - along * along, 0));
    const pole = fall.clone().addScaledVector(reach, -fall.dot(reach)).normalize();
    this.elbow.copy(s).addScaledVector(reach, along).addScaledVector(pole, out);
    const [e, w] = [this.elbow, this.wrist];
    // Straight, round the elbow, straight again
    const bend = 0.3;
    const path = (t: number, p: Vector3) => {
      const u = t * 2;
      if (u < 1 - bend) p.lerpVectors(s, e, u);
      else if (u > 1 + bend) p.lerpVectors(e, w, u - 1);
      else {
        const k = (u - 1 + bend) / (2 * bend);
        const p0 = s.clone().lerp(e, 1 - bend);
        const p1 = e.clone().lerp(w, bend);
        p.copy(p0)
          .multiplyScalar((1 - k) * (1 - k))
          .addScaledVector(e, 2 * k * (1 - k))
          .addScaledVector(p1, k * k);
      }
    };
    this.sleeve.follow(path, 0, 0.6);
    this.cuff.follow(path, 0.57, 0.67);
    this.forearm.follow(path, 0.5, 1.02);
  }
}

/* People --------------------------------------------------------------------- */

export type Person = {
  group: Group;
  head: Group;
  face: Face;
  arms: [Arm, Arm];
  /** Plaits, which swing. */
  hair: Object3D[];
};

const calm: Mood = { open: 1, laugh: 0, lookX: 0, lookY: 0, smile: 0.8, mouth: 0, brow: 0, blush: 1 };

function headOf(parts: Parts, name: string, look: FaceLook, mood: Partial<Mood>) {
  const face = new Face(look, { ...calm, ...mood });
  const head = new Group();
  head.add(sculpt(parts, name, new MeshStandardMaterial({ map: face.texture, roughness: 0.6 }), 2));
  return { head, face };
}

const HAIR = { mom: '#4a2c20', kids: '#3f261c' };
const SKIN = { mom: '#f6cfb2', kids: '#f8d3b7' };

export function makeMom(parts: Parts): Person {
  const group = new Group();
  const white = cloth('#fffaf2');
  const pink = cloth('#f0a3b0');
  const cherry = cloth('#c1272d');
  group.add(sculpt(parts, 'momNeck', skinStuff(SKIN.mom)));
  group.add(sculpt(parts, 'momJacket', white));
  group.add(sculpt(parts, 'momApron', pink));
  group.add(sculpt(parts, 'scarf', cherry));
  const heart = add(group, sculpt(parts, 'heart', cherry), 0, 1.1, 0.57);
  heart.rotation.x = -0.1;
  // Two rows of buttons on her jacket, and the straps of the apron
  for (const x of [-0.17, 0.17])
    for (const [y, z] of [
      [1.72, 0.475],
      [1.5, 0.525],
    ] as const) {
      const button = add(group, shape(new SphereGeometry(0.05, 18, 14), glossy('#c1272d')), x, y, z);
      button.scale.z = 0.6;
    }
  for (const x of [-1, 1]) {
    const line = new CatmullRomCurve3([
      v(x * 0.38, 1.3, 0.49),
      v(x * 0.38, 1.55, 0.45),
      v(x * 0.34, 1.82, 0.35),
      v(x * 0.27, 2.05, 0.18),
    ]);
    group.add(shape(new TubeGeometry(line, 24, 0.045, 10), pink));
  }

  const { head, face } = headOf(
    parts,
    'momHead',
    {
      skin: SKIN.mom,
      shade: '#d99a7c',
      blush: '#ee7f7c',
      iris: '#a5673c',
      irisDark: '#5d3220',
      hair: '#5a3626',
      lips: '#d9606a',
      eye: { x: 0.295, y: -0.06, w: 0.162, h: 0.18 },
      mouthY: -0.42,
      lashes: true,
    },
    { open: 0.76, lookY: -0.55, smile: 1, brow: 0.5 },
  );
  const hair = hairStuff(HAIR.mom);
  head.add(sculpt(parts, 'momHair', hair));
  const plait = add(head, new Group(), 0.66, -0.55, 0.05);
  plait.rotation.set(-0.38, 0.2, 0.1);
  plait.add(sculpt(parts, 'momPlait', hair));
  add(plait, sculpt(parts, 'tuft', hair), 0, -1.38, 0.04);
  const tie = add(plait, sculpt(parts, 'bow', cherry), 0, -1.33, 0.13);
  tie.scale.setScalar(0.62);
  const hat = add(head, new Group(), -0.03, 0.72, -0.12);
  hat.rotation.set(-0.12, 0, 0.09);
  hat.add(sculpt(parts, 'toque', white), sculpt(parts, 'toqueBand', cloth('#fffdf8')));
  const badge = add(hat, sculpt(parts, 'heart', cherry), 0, 0.13, 0.67);
  badge.scale.setScalar(0.62);
  for (const x of [-0.78, 0.78]) add(head, shape(new SphereGeometry(0.045, 16, 12), glossy('#f2c14e')), x, -0.33, 0.05);
  add(group, head, 0, 3.12, 0.06);

  const arms: [Arm, Arm] = [
    new Arm(parts, {
      shoulder: v(-0.74, 1.76, 0.02),
      bones: [1.12, 1.1],
      elbow: v(-1, -0.4, -0.2),
      target: v(-1.4, 0.56, 1.7),
      hand: 'handRest',
      right: true,
      size: 0.92,
      sleeve: white,
      cuff: cloth('#f0a3b0'),
      skin: SKIN.mom,
      pose: { fingers: v(0.62, -0.16, 0.85), palm: v(0.85, -0.25, -0.6) },
    }),
    new Arm(parts, {
      shoulder: v(0.74, 1.76, 0.02),
      bones: [0.92, 0.88],
      elbow: v(1, -0.5, -0.1),
      target: v(0.4, 1.5, 1.45),
      hand: 'handGrip',
      size: 0.92,
      sleeve: white,
      cuff: cloth('#f0a3b0'),
      skin: SKIN.mom,
      pose: { fingers: v(-0.55, 0.05, 1), palm: v(-1, 0, -0.5) },
    }),
  ];
  return { group, head, face, arms, hair: [plait] };
}

/** A picture laid over the children's clothes, 2 units across. */
const stripes = () =>
  drawn(64, 512, (c) => {
    c.fillStyle = '#fffaf0';
    c.fillRect(0, 0, 64, 512);
    c.fillStyle = '#d0393f';
    for (let y = 8; y < 512; y += 52) c.fillRect(0, y, 64, 24);
  });
const gingham = () =>
  drawn(512, 512, (c) => {
    c.fillStyle = '#fffaf2';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(236,130,146,0.45)';
    for (let i = 0; i < 512; i += 48) {
      c.fillRect(i, 0, 24, 512);
      c.fillRect(0, i, 512, 24);
    }
  });

export function makeGirl(parts: Parts): Person {
  const group = new Group();
  const cherry = cloth('#cc333a');
  group.add(sculpt(parts, 'kidNeck', skinStuff(SKIN.kids)));
  group.add(sculpt(parts, 'kidTorso', cherry));
  group.add(sculpt(parts, 'girlApron', cloth('#ffffff', gingham()), 2));
  for (const x of [-1, 1]) {
    const strap = shape(new CylinderGeometry(0.05, 0.05, 0.42, 12), cloth('#fffaf2'));
    strap.scale.z = 0.5;
    add(group, strap, x * 0.24, 0.72, 0.31);
    strap.rotation.x = -0.45;
  }
  const { head, face } = headOf(
    parts,
    'girlHead',
    {
      skin: SKIN.kids,
      shade: '#dc9f80',
      blush: '#f0807c',
      iris: '#8f5835',
      irisDark: '#4c281a',
      hair: '#4a2d21',
      lips: '#dc6a70',
      eye: { x: 0.3, y: -0.1, w: 0.155, h: 0.18 },
      mouthY: -0.42,
      lashes: true,
      freckleFlour: true,
    },
    { mouth: 0.6, smile: 1, lookX: 0.4, lookY: -0.2 },
  );
  const hair = hairStuff(HAIR.kids);
  head.add(sculpt(parts, 'girlHair', hair));
  const plaits = [-1, 1].map((x) => {
    const plait = add(head, new Group(), x * 0.8, -0.42, 0.1);
    plait.rotation.set(-0.12, 0, x * 0.2);
    plait.add(sculpt(parts, 'girlPlait', hair));
    add(plait, sculpt(parts, 'tuft', hair), 0, -0.72, 0.02).scale.setScalar(0.8);
    add(plait, sculpt(parts, 'bow', cherry), 0, -0.7, 0.13).scale.setScalar(0.85);
    return plait;
  });
  add(group, head, 0, 1.74, 0.08).scale.setScalar(0.94);

  const arms: [Arm, Arm] = [
    new Arm(parts, {
      shoulder: v(-0.46, 0.68, 0.02),
      bones: [0.6, 0.62],
      elbow: v(-1, -0.2, -0.1),
      target: v(-0.62, 0.15, 1.12),
      hand: 'handRest',
      right: true,
      size: 0.72,
      sleeve: cherry,
      cuff: cloth('#fffaf2'),
      skin: SKIN.kids,
      pose: { fingers: v(0.85, -0.1, 0.75), palm: v(0, -1, -0.1) },
    }),
    new Arm(parts, {
      shoulder: v(0.46, 0.7, 0.05),
      bones: [0.68, 0.68],
      elbow: v(0.3, -1, 0),
      target: v(1.42, 1.32, 1.05),
      hand: 'handHold',
      size: 0.72,
      sleeve: cherry,
      cuff: cloth('#fffaf2'),
      skin: SKIN.kids,
      pose: { fingers: v(0.2, 0.25, 1), palm: v(-0.35, 1, -0.2) },
    }),
  ];
  return { group, head, face, arms, hair: plaits };
}

export function makeBoy(parts: Parts): Person {
  const group = new Group();
  const shirt = cloth('#ffffff', stripes());
  const cream = cloth('#fffaf0');
  group.add(sculpt(parts, 'kidNeck', skinStuff(SKIN.kids)));
  group.add(sculpt(parts, 'kidTorso', shirt, 2));
  const { head, face } = headOf(
    parts,
    'boyHead',
    {
      skin: SKIN.kids,
      shade: '#dc9f80',
      blush: '#f0807c',
      iris: '#8f5835',
      irisDark: '#4c281a',
      hair: '#4a2d21',
      lips: '#c9595c',
      eye: { x: 0.3, y: -0.1, w: 0.15, h: 0.18 },
      mouthY: -0.41,
      lashes: false,
    },
    { smile: 0.9 },
  );
  head.add(sculpt(parts, 'boyHair', hairStuff(HAIR.kids)));
  add(group, head, 0, 1.74, 0.08).scale.setScalar(0.94);
  const arms: [Arm, Arm] = [
    new Arm(parts, {
      shoulder: v(-0.46, 0.68, 0.02),
      bones: [0.6, 0.62],
      elbow: v(-1, -0.2, -0.1),
      target: v(-0.62, 0.51, 1.12),
      hand: 'handRest',
      right: true,
      size: 0.72,
      sleeve: cream,
      cuff: cloth('#d0393f'),
      skin: SKIN.kids,
      pose: { fingers: v(0.85, -0.1, 0.75), palm: v(0, -1, -0.1) },
    }),
    new Arm(parts, {
      shoulder: v(0.46, 0.68, 0.05),
      bones: [0.64, 0.66],
      elbow: v(1, -0.6, 0),
      target: v(1.0, 0.75, 1.0),
      hand: 'handPinch',
      size: 0.72,
      sleeve: cream,
      cuff: cloth('#d0393f'),
      skin: SKIN.kids,
      pose: { fingers: v(0.1, -0.75, 0.7), palm: v(-0.3, -0.7, -0.7) },
    }),
  ];
  return { group, head, face, arms, hair: [] };
}

export const bangle = (color: string, r: number) => shape(new TorusGeometry(r, 0.018, 10, 32), glossy(color));
