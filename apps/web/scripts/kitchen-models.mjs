/**
 * Sculpts the people in Mom's kitchen (Our story) and writes them to public/models/mom-kitchen.glb.
 *
 *   node scripts/kitchen-models.mjs
 *
 * Each part is a signed distance field: simple solids melted together with a smooth union, the way clay is pressed
 * together, so a nose grows out of a face and fingers out of a palm with no seams. A surface-nets pass turns the
 * field into a mesh. Colours, faces and movement are added in src/kitchen.
 */
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt, simplify } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

/* Solids. Each is (x, y, z) => distance ----------------------------------- */

const len = Math.hypot;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const ball = (cx, cy, cz, r) => (x, y, z) => len(x - cx, y - cy, z - cz) - r;
const egg = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const X = x - cx;
  const Y = y - cy;
  const Z = z - cz;
  const a = len(X / rx, Y / ry, Z / rz);
  const b = len(X / (rx * rx), Y / (ry * ry), Z / (rz * rz));
  return b < 1e-6 ? -Math.min(rx, ry, rz) : (a * (a - 1)) / b;
};
/** A limb: a line from a to b, its radius going from r1 to r2. */
const limb = (a, b, r1, r2 = r1) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / dd, 0, 1);
    return len(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - (r1 + (r2 - r1) * t);
  };
};
const box = (cx, cy, cz, hx, hy, hz, r) => (x, y, z) => {
  const X = Math.abs(x - cx) - hx + r;
  const Y = Math.abs(y - cy) - hy + r;
  const Z = Math.abs(z - cz) - hz + r;
  return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r;
};
const ring =
  (cy, R, r, squash = 1, cz = 0) =>
  (x, y, z) =>
    len(len(x, (z - cz) / squash) - R, y - cy) - r;

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** Press solids together; k is how softly they melt into each other. */
const melt =
  (k, ...fs) =>
  (x, y, z) =>
    fs.reduce((d, f) => smin(d, f(x, y, z), k), 1e3);
const carve = (k, f, g) => (x, y, z) => -smin(-f(x, y, z), g(x, y, z), k);
const both = (k, f, g) => (x, y, z) => -smin(-f(x, y, z), -g(x, y, z), k);
const mirror = (f) => (x, y, z) => f(Math.abs(x), y, z);
const grow = (f, r) => (x, y, z) => f(x, y, z) - r;
/** A strand: limbs through a list of [x, y, z, radius]. */
const strand = (k, pts) => melt(k, ...pts.slice(1).map((p, i) => limb(pts[i], p, pts[i][3], p[3])));

/* Surface nets ------------------------------------------------------------- */

function mesh(f, [x0, y0, z0], [x1, y1, z1], cell) {
  const n = [x1 - x0, y1 - y0, z1 - z0].map((s) => Math.ceil(s / cell) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const v = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++) v[at(i, j, k)] = f(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const id = new Int32Array(v.length).fill(-1);
  const pos = [];
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]);
  const edges = [];
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const c = corner.map(([a, b, d]) => v[at(i + a, j + b, k + d)]);
        const p = [0, 0, 0];
        let hits = 0;
        for (const [a, b] of edges) {
          if (c[a] < 0 === c[b] < 0) continue;
          const t = c[a] / (c[a] - c[b]);
          for (let q = 0; q < 3; q++) p[q] += corner[a][q] + (corner[b][q] - corner[a][q]) * t;
          hits++;
        }
        if (!hits) continue;
        id[at(i, j, k)] = pos.length / 3;
        pos.push(x0 + (i + p[0] / hits) * cell, y0 + (j + p[1] / hits) * cell, z0 + (k + p[2] / hits) * cell);
      }
  const idx = [];
  const step = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++)
        for (let q = 0; q < 3; q++) {
          const s = step[q];
          const a = v[at(i, j, k)] < 0;
          if (a === v[at(i + s[0], j + s[1], k + s[2])] < 0) continue;
          const u = step[(q + 1) % 3];
          const w = step[(q + 2) % 3];
          const cellAt = (m, o) => id[at(i - u[0] * m - w[0] * o, j - u[1] * m - w[1] * o, k - u[2] * m - w[2] * o)];
          const [A, B, C, D] = [cellAt(0, 0), cellAt(1, 0), cellAt(1, 1), cellAt(0, 1)];
          if (a) idx.push(A, B, C, A, C, D);
          else idx.push(A, C, B, A, D, C);
        }
  // Slide every point onto the surface itself, and read its normal off the field
  const nor = new Float32Array(pos.length);
  const e = cell * 0.35;
  for (let i = 0; i < pos.length; i += 3) {
    for (let pass = 0; pass < 2; pass++) {
      const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
      const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
      const l = len(...g) || 1;
      const d = clamp(f(x, y, z), -cell / 2, cell / 2);
      for (let q = 0; q < 3; q++) {
        nor[i + q] = g[q] / l;
        if (!pass) pos[i + q] -= (g[q] / l) * d * 0.9;
      }
    }
  }
  return { pos: new Float32Array(pos), nor, idx: new Uint32Array(idx) };
}

/* Hands: the wrist at the origin, fingers down -y, the palm facing +z, the thumb at +x -------- */

function hand({ curl, spread = 0.12, thumb }) {
  const palm = melt(
    0.07,
    box(0, -0.17, 0, 0.135, 0.13, 0.062, 0.055),
    limb([0, 0.03, 0], [0, -0.1, 0], 0.088, 0.1),
    egg(0.085, -0.12, 0.035, 0.07, 0.1, 0.055),
  );
  const fingers = [-0.105, -0.036, 0.034, 0.102].map((x, i) => {
    const long = [0.8, 0.96, 1, 0.92][i];
    const r = [0.039, 0.043, 0.044, 0.043][i];
    let p = [x, -0.27, 0];
    let bend = 0;
    const bits = [];
    for (let j = 0; j < 3; j++) {
      bend += curl[j];
      const l = [0.125, 0.09, 0.066][j] * long;
      const q = [p[0] + x * spread * (j ? 0.3 : 1), p[1] - Math.cos(bend) * l, p[2] + Math.sin(bend) * l];
      bits.push(limb(p, q, r * (1 - j * 0.05), r * (0.95 - j * 0.05)));
      p = q;
    }
    return melt(0.012, ...bits);
  });
  const fingersTogether = melt(0.014, ...fingers);
  return melt(0.035, palm, fingersTogether, strand(0.02, thumb));
}

const grip = hand({
  curl: [0.95, 1.35, 0.95],
  spread: 0,
  thumb: [
    [0.1, -0.09, 0.03, 0.055],
    [0.155, -0.19, 0.1, 0.05],
    [0.13, -0.27, 0.17, 0.045],
    [0.09, -0.32, 0.2, 0.04],
  ],
});
const rest = hand({
  curl: [0.22, 0.32, 0.25],
  thumb: [
    [0.1, -0.09, 0.02, 0.055],
    [0.19, -0.19, 0.045, 0.047],
    [0.22, -0.29, 0.07, 0.041],
  ],
});
const hold = hand({
  curl: [0.62, 0.85, 0.7],
  spread: 0.1,
  thumb: [
    [0.1, -0.09, 0.03, 0.055],
    [0.17, -0.16, 0.13, 0.05],
    [0.17, -0.22, 0.24, 0.045],
    [0.13, -0.26, 0.31, 0.04],
  ],
});
const pinch = hand({
  curl: [0.7, 0.75, 0.4],
  spread: 0,
  thumb: [
    [0.1, -0.09, 0.04, 0.055],
    [0.13, -0.2, 0.13, 0.047],
    [0.09, -0.31, 0.19, 0.041],
  ],
});

/* Heads, their middle at the origin, looking down +z ---------------------------------------- */

const momHead = melt(
  0.05,
  melt(
    0.3,
    egg(0, 0.13, -0.02, 0.77, 0.8, 0.76),
    egg(0, -0.28, 0.1, 0.64, 0.5, 0.62),
    egg(0, -0.56, 0.27, 0.27, 0.17, 0.26),
  ),
  limb([0, -0.08, 0.755], [0, -0.19, 0.81], 0.03, 0.062),
  mirror(melt(0.03, egg(0.77, -0.1, 0, 0.075, 0.17, 0.11), ball(0.76, -0.25, 0.02, 0.055))),
);
const kidHead = (ears) =>
  melt(
    0.05,
    melt(
      0.3,
      egg(0, 0.12, -0.02, 0.76, 0.73, 0.74),
      mirror(egg(0.26, -0.27, 0.16, 0.45, 0.4, 0.5)),
      egg(0, -0.5, 0.26, 0.25, 0.14, 0.26),
    ),
    egg(0, -0.17, 0.755, 0.068, 0.055, 0.075),
    mirror(egg(0.77, -0.1, 0, ears, 0.17, 0.12)),
  );

/** Combed grooves, running from the parting at (px, pz) down over the head. */
const combed = (f, px, pz, count, depth) => (x, y, z) => {
  const a = Math.atan2(x - px, z - pz);
  return f(x, y, z) + Math.sin(a * count) * depth * clamp(len(x - px, z - pz) * 2, 0, 1);
};

const momHair = melt(
  0.16,
  combed(
    carve(0.08, egg(0, 0.17, -0.08, 0.87, 0.86, 0.85), egg(0.02, -0.36, 0.82, 0.68, 0.86, 0.62)),
    0.22,
    0.35,
    17,
    0.012,
  ),
  // Long bangs, swept to both sides from the parting
  strand(0.05, [
    [0.2, 0.78, 0.5, 0.09],
    [-0.1, 0.62, 0.72, 0.12],
    [-0.42, 0.38, 0.7, 0.12],
    [-0.66, 0.05, 0.52, 0.1],
    [-0.74, -0.3, 0.38, 0.07],
    [-0.7, -0.56, 0.36, 0.03],
  ]),
  strand(0.05, [
    [0.02, 0.7, 0.62, 0.05],
    [-0.24, 0.5, 0.74, 0.08],
    [-0.5, 0.26, 0.66, 0.08],
    [-0.68, 0.0, 0.5, 0.05],
  ]),
  strand(0.05, [
    [0.24, 0.78, 0.5, 0.09],
    [0.46, 0.55, 0.62, 0.11],
    [0.67, 0.2, 0.5, 0.1],
    [0.75, -0.2, 0.36, 0.07],
    [0.7, -0.5, 0.36, 0.03],
  ]),
  // The back, gathered low for the plait
  egg(0.1, -0.42, -0.42, 0.62, 0.42, 0.42),
);
/** A pleat of plaited hair, hung from its top. */
const plait = (n, r, drop) =>
  melt(
    0.03,
    ...Array.from({ length: n }, (_, i) => {
      const s = r * (1 - (i / n) * 0.35);
      const y = -i * drop;
      return melt(
        0.02,
        limb([-s * 0.75, y + s * 0.45, 0], [s * 0.1, y - s * 0.45, s * 0.35], s * 0.52, s * 0.6),
        limb([s * 0.75, y + s * 0.45 - drop / 2, 0], [-s * 0.1, y - s * 0.45 - drop / 2, s * 0.35], s * 0.52, s * 0.6),
      );
    }),
  );
const tuft = strand(0.03, [
  [0, 0, 0, 0.06],
  [0.01, -0.1, 0.02, 0.1],
  [0, -0.24, 0.03, 0.07],
  [-0.03, -0.36, 0.05, 0.015],
]);

const toque = (() => {
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return egg(Math.sin(a) * 0.42, 0.66, Math.cos(a) * 0.42, 0.34, 0.33, 0.34);
  });
  return melt(0.07, ...puffs, egg(0, 0.72, 0, 0.55, 0.36, 0.55), limb([0, 0.2, 0], [0, 0.6, 0], 0.5, 0.52));
})();
const toqueBand = (x, y, z) => {
  const d = Math.abs(len(x, z) - 0.6) - 0.05;
  return (
    len(Math.max(d, 0), Math.max(Math.abs(y - 0.13) - 0.17, 0)) +
    Math.min(Math.max(d, Math.abs(y - 0.13) - 0.17), 0) -
    0.02
  );
};

const girlHair = melt(
  0.05,
  combed(carve(0.06, egg(0, 0.17, -0.07, 0.87, 0.82, 0.84), egg(0, -0.42, 0.85, 0.7, 0.86, 0.62)), 0, 0.1, 16, 0.012),
  // A soft full fringe
  ...[-0.5, -0.31, -0.11, 0.1, 0.3, 0.5].map((x) =>
    strand(0.04, [
      [x * 0.35, 0.82, 0.42, 0.09],
      [x * 0.9, 0.56, 0.78 - Math.abs(x) * 0.32, 0.13],
      [x * 1.12, 0.3, 0.81 - Math.abs(x) * 0.4, 0.075],
    ]),
  ),
  mirror(
    strand(0.05, [
      [0.62, 0.35, 0.42, 0.12],
      [0.76, -0.05, 0.24, 0.1],
      [0.8, -0.35, 0.08, 0.12],
    ]),
  ),
  egg(0, -0.25, -0.4, 0.68, 0.42, 0.42),
);

const boyHair = (() => {
  const tufts = [
    [-0.55, 0.62, 0.42, -0.74, 0.36, 0.5],
    [-0.36, 0.76, 0.5, -0.52, 0.42, 0.72],
    [-0.12, 0.82, 0.52, -0.24, 0.42, 0.83],
    [0.12, 0.84, 0.5, 0.06, 0.46, 0.85],
    [0.34, 0.78, 0.48, 0.36, 0.44, 0.78],
    [0.54, 0.62, 0.4, 0.62, 0.36, 0.6],
    [0.1, 0.86, 0.1, 0.3, 1.1, 0.16],
    [-0.12, 0.88, 0, -0.16, 1.12, 0.06],
    [-0.4, 0.78, 0, -0.62, 0.94, 0.06],
    [0.42, 0.78, 0, 0.62, 0.92, 0.04],
  ];
  return melt(
    0.05,
    combed(carve(0.06, egg(0, 0.2, -0.09, 0.84, 0.76, 0.82), egg(0, -0.42, 0.72, 0.9, 0.84, 0.72)), 0, 0, 15, 0.012),
    ...tufts.map(([a, b, c, d, e, f]) => limb([a, b, c], [d, e, f], 0.17, 0.035)),
  );
})();

/** A ribbon bow, its knot at the origin. */
const bow = melt(
  0.02,
  mirror(
    carve(
      0.04,
      melt(0.05, egg(0.2, 0.05, 0, 0.15, 0.13, 0.07), limb([0.02, 0, 0], [0.18, 0.04, 0], 0.04, 0.09)),
      egg(0.23, 0.05, 0.075, 0.08, 0.07, 0.045),
    ),
  ),
  mirror(limb([0.02, -0.03, 0], [0.11, -0.25, 0.01], 0.03, 0.05)),
  egg(0, 0, 0.02, 0.065, 0.07, 0.065),
);

/* Bodies, the counter's top at y = 0 --------------------------------------------------------- */

const momTorso = melt(
  0.28,
  egg(0, 1.42, 0.02, 0.76, 0.72, 0.5),
  egg(0, 0.45, 0, 0.66, 0.8, 0.46),
  egg(0, -0.5, 0, 0.85, 0.8, 0.55),
  mirror(limb([0, 1.88, -0.02], [0.66, 1.76, 0], 0.27, 0.27)),
);
const momJacket = melt(0.03, momTorso, ring(2.12, 0.29, 0.075, 0.95));
const neck = (r, top) => limb([0, top - 0.75, -0.04], [0, top, 0], r * 1.1, r);
/** An apron: the front of a body, a little proud of it. */
const apron = (torso, top, half, flare) =>
  both(0.03, grow(torso, 0.055), (x, y, z) => {
    const w = Math.abs(x) - (y > top - 0.55 ? half : half + flare * clamp((top - 0.55 - y) * 1.6, 0, 1));
    return Math.max(w, y - top, -z + 0.02, -y - 1);
  });
const scarf = melt(
  0.03,
  ring(2.17, 0.31, 0.095, 0.95, 0.02),
  egg(0.02, 2.05, 0.38, 0.09, 0.085, 0.08),
  limb([0, 2.03, 0.38], [-0.17, 1.8, 0.5], 0.05, 0.085),
  limb([0.03, 2.03, 0.38], [0.15, 1.76, 0.5], 0.05, 0.08),
);
const heart = both(
  0.02,
  melt(0.03, mirror(limb([0.095, 0.05, 0], [0, -0.13, 0], 0.105, 0.03))),
  (x, y, z) => Math.abs(z) - 0.045,
);

const kidTorso = melt(
  0.2,
  egg(0, 0.4, 0, 0.5, 0.62, 0.4),
  egg(0, -0.4, 0, 0.62, 0.6, 0.48),
  mirror(limb([0, 0.74, 0], [0.4, 0.66, 0], 0.2, 0.2)),
);
const collar = (cy) => ring(cy, 0.25, 0.055, 0.95);

/* The cat, sitting */
const cat = melt(
  0.08,
  egg(0, 0.3, 0, 0.27, 0.34, 0.25),
  egg(0, 0.1, 0.02, 0.33, 0.16, 0.3),
  melt(
    0.03,
    egg(0, 0.78, 0.06, 0.27, 0.23, 0.23),
    mirror(limb([0.15, 0.92, 0.04], [0.2, 1.08, 0.04], 0.09, 0.02)),
    egg(0, 0.72, 0.25, 0.1, 0.07, 0.07),
  ),
  mirror(limb([0.1, 0.3, 0.17], [0.1, 0.04, 0.25], 0.075, 0.08)),
);

/* A strawberry, its tip down */
const berry = (x, y, z) => {
  const d = melt(0.12, egg(0, 0.03, 0, 0.135, 0.11, 0.135), ball(0, -0.09, 0, 0.055))(x, y, z);
  const a = Math.atan2(x, z);
  return d + 0.006 * Math.max(0, Math.cos(a * 9) * Math.cos(y * 75) - 0.35);
};
const leaves = melt(
  0.015,
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return limb([0, 0.14, 0], [Math.sin(a) * 0.13, 0.105, Math.cos(a) * 0.13], 0.025, 0.012);
  }),
  limb([0, 0.13, 0], [0.02, 0.22, 0], 0.014),
);

/* Everything ---------------------------------------------------------------- */

const parts = {
  handGrip: [grip, [-0.25, -0.55, -0.14], [0.3, 0.16, 0.36], 0.016],
  handHold: [hold, [-0.25, -0.65, -0.14], [0.32, 0.16, 0.45], 0.016],
  handRest: [rest, [-0.25, -0.65, -0.14], [0.32, 0.16, 0.3], 0.016],
  handPinch: [pinch, [-0.25, -0.6, -0.14], [0.3, 0.16, 0.36], 0.016],
  momHead: [momHead, [-0.98, -0.95, -0.95], [0.98, 1.05, 1.02], 0.036],
  momHair: [momHair, [-1.05, -1.0, -1.1], [1.05, 1.15, 1.05], 0.032],
  momPlait: [plait(7, 0.17, 0.2), [-0.35, -1.6, -0.25], [0.35, 0.3, 0.3], 0.026],
  toque: [toque, [-0.95, 0, -0.95], [0.95, 1.2, 0.95], 0.036],
  toqueBand: [toqueBand, [-0.8, -0.12, -0.8], [0.8, 0.4, 0.8], 0.03],
  momJacket: [momJacket, [-1.15, -1, -0.8], [1.15, 2.35, 0.8], 0.045],
  momNeck: [neck(0.215, 2.65), [-0.35, 1.8, -0.4], [0.35, 2.8, 0.35], 0.04],
  momApron: [apron(momTorso, 1.36, 0.44, 0.42), [-1.15, -1, -0.2], [1.15, 1.65, 0.85], 0.034],
  scarf: [scarf, [-0.5, 1.6, -0.5], [0.5, 2.4, 0.7], 0.026],
  heart: [heart, [-0.27, -0.25, -0.1], [0.27, 0.25, 0.1], 0.018],
  girlHead: [kidHead(0.075), [-0.98, -0.85, -0.95], [0.98, 1.0, 1.0], 0.036],
  girlHair: [girlHair, [-1.1, -0.9, -1.05], [1.1, 1.1, 1.05], 0.032],
  girlPlait: [plait(4, 0.15, 0.18), [-0.3, -0.9, -0.2], [0.3, 0.25, 0.26], 0.026],
  tuft: [tuft, [-0.2, -0.45, -0.15], [0.2, 0.1, 0.2], 0.024],
  bow: [bow, [-0.42, -0.36, -0.14], [0.42, 0.26, 0.18], 0.02],
  kidTorso: [melt(0.03, kidTorso, collar(0.93)), [-0.85, -0.9, -0.7], [0.85, 1.1, 0.7], 0.04],
  kidNeck: [neck(0.17, 1.2), [-0.3, 0.5, -0.35], [0.3, 1.35, 0.3], 0.04],
  girlApron: [apron(kidTorso, 0.62, 0.3, 0.3), [-0.85, -0.9, -0.2], [0.85, 0.75, 0.7], 0.03],
  boyHead: [kidHead(0.1), [-1.0, -0.85, -0.95], [1.0, 1.0, 1.0], 0.036],
  boyHair: [boyHair, [-1.1, -0.8, -1.05], [1.1, 1.25, 1.05], 0.032],
  cat: [cat, [-0.45, -0.1, -0.4], [0.45, 1.15, 0.45], 0.03],
  berry: [berry, [-0.2, -0.2, -0.2], [0.2, 0.2, 0.2], 0.017],
  leaves: [leaves, [-0.2, 0.05, -0.2], [0.2, 0.28, 0.2], 0.014],
};

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
let total = 0;
for (const [name, args] of Object.entries(parts)) {
  const { pos, nor, idx } = mesh(...args);
  total += pos.length / 3;
  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buffer))
    .setIndices(doc.createAccessor().setArray(idx).setBuffer(buffer));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
// Flat stretches need far fewer points than fingers do
await doc.transform(
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.3, error: 0.0012 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);
const out = fileURLToPath(new URL('../public/models/mom-kitchen.glb', import.meta.url));
mkdirSync(new URL('../public/models/', import.meta.url), { recursive: true });
await new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
  .write(out, doc);
console.log(`${Object.keys(parts).length} parts, ${total} points, ${(statSync(out).size / 1024).toFixed(0)} KB`);
