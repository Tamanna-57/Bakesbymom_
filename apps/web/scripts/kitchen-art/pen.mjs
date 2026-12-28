/** A pen, a brush and a way to draw hair: the tools that family.mjs draws Mom and her children with. Everything returns SVG. */

let seed = 7;
export const rand = (lo = 0, hi = 1) => {
  seed = (seed * 16807) % 2147483647;
  return lo + ((seed - 1) / 2147483646) * (hi - lo);
};
export const reseed = (n) => (seed = n);

const f = (n) => Math.round(n * 100) / 100;
export const INK = '#5b3022';

/** Points along a smooth line through `pts`, `n` to a span. */
export function along(pts, closed = false, n = 14) {
  const out = [];
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  const spans = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const q = (j) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
}

const poly = (pts, closed = true) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + (closed ? 'Z' : '');
export const blob = (pts) => poly(along(pts, true));

/** A pen line that swells in the middle and thins at its ends. `ends` is how much is left of it there. */
export function ink(
  pts,
  w = 2.4,
  { color = INK, ends = 0.25, start = ends, end = ends, closed = false, opacity = 1, smooth = true } = {},
) {
  const line = smooth ? along(pts, closed) : pts;
  if (closed) line.push(line[0], line[1]);
  const [L, R] = [[], []];
  const wob = rand(0, 6);
  line.forEach((p, i) => {
    const t = i / (line.length - 1);
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const swell = closed
      ? 1
      : t < 0.5
        ? start + (1 - start) * Math.sin(t * Math.PI) ** 0.7
        : end + (1 - end) * Math.sin(t * Math.PI) ** 0.7;
    const h = (w / 2) * swell * (1 + 0.16 * Math.sin(t * 9 + wob));
    const nx = (-(b[1] - a[1]) / len) * h;
    const ny = ((b[0] - a[0]) / len) * h;
    L.push([p[0] + nx, p[1] + ny]);
    R.push([p[0] - nx, p[1] - ny]);
  });
  return `<path d="${poly([...L, ...R.reverse()])}" fill="${color}"${opacity < 1 ? ` opacity="${f(opacity)}"` : ''}/>`;
}

let ids = 0;
/** A painted shape: flat colour, then whatever is in `inside` kept within its edge, then its ink line. */
export function paint(pts, fill, { inside = '', line = 2.4, color = INK, sharp = false } = {}) {
  const d = sharp ? poly(pts) : blob(pts);
  const id = `c${ids++}`;
  return (
    `<path d="${d}" fill="${fill}"/>` +
    (inside ? `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inside}</g>` : '') +
    (line ? ink(sharp ? [...pts, pts[0]] : pts, line, { closed: !sharp, color, smooth: !sharp, ends: 0.8 }) : '')
  );
}

/** A soft wash of shade. */
export const wash = (pts, color, blur = 5, opacity = 0.5) =>
  `<path d="${blob(pts)}" fill="${color}" opacity="${opacity}" filter="url(#blur${blur})"/>`;
export const dab = (x, y, rx, ry, color, blur = 5, opacity = 0.5, turn = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${opacity}" transform="rotate(${turn} ${x} ${y})" filter="url(#blur${blur})"/>`;

/** Pencil hatching, a few light strokes side by side. */
export function hatch(x, y, w, h, color, { n = 6, lean = 0.5, opacity = 0.35, width = 1.3 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const px = x + (w * i) / (n - 1) + rand(-1, 1);
    const top = y + rand(-2, 2);
    s += ink(
      [
        [px + h * lean, top],
        [px + h * lean * 0.45, top + h * 0.5],
        [px, top + h + rand(-3, 3)],
      ],
      width,
      { color, opacity },
    );
  }
  return s;
}

const mix = (A, B, s, t0 = 0, t1 = 1, n = 9) => {
  const a = along(A, false, 10);
  const b = along(B, false, 10);
  const pick = (l, t) => l[Math.round(t * (l.length - 1))];
  return Array.from({ length: n }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / (n - 1);
    const [p, q] = [pick(a, t), pick(b, t)];
    return [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
  });
};

/** A lock of hair between two edges that run from root to tip, drawn strand by strand. `shine` is where the light sits. */
export function lock(A, B, tone, { n = 14, shine = 0.35, line = 2.3, gloss = 1 } = {}) {
  const a = along(A);
  const b = along(B);
  const d = poly([...a, ...b.slice().reverse()]);
  const id = `c${ids++}`;
  let s = '';
  for (let i = 0; i < n; i++) {
    const k = (i + rand(0.1, 0.9)) / n;
    const t0 = rand(0, 0.3);
    s += ink(mix(A, B, k, t0, rand(0.7, 1)), rand(1, 2.6), { color: tone.dark, opacity: rand(0.25, 0.6), ends: 0 });
  }
  // Light catches a band of strands, brightest in the middle of the lock
  for (let i = 0; i < n * gloss; i++) {
    const k = rand(0.12, 0.88);
    const half = rand(0.08, 0.2) * (1 - Math.abs(k - 0.5));
    s += ink(mix(A, B, k, Math.max(0, shine - half), Math.min(1, shine + half), 6), rand(1.2, 2.8), {
      color: tone.light,
      opacity: rand(0.4, 0.85),
      ends: 0,
    });
  }
  return (
    `<path d="${d}" fill="${tone.base}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${s}</g>` +
    (line ? ink(A, line, { ends: 0.2, color: tone.line }) + ink(B, line, { ends: 0.2, color: tone.line }) : '')
  );
}

/** A few loose hairs. */
export const wisps = (lines, tone, w = 1.6) => lines.map((l) => ink(l, w, { color: tone.line, ends: 0.05 })).join('');

export const group = (s, transform = '') => `<g${transform ? ` transform="${transform}"` : ''}>${s}</g>`;

export const DEFS = `<defs>${[2, 3, 5, 9, 14]
  .map(
    (b) =>
      `<filter id="blur${b}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${b}"/></filter>`,
  )
  .join('')}
<filter id="paper" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="3" result="w"/>
  <feDisplacementMap in="SourceGraphic" in2="w" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="art"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.55 0.75" numOctaves="3" seed="8"/>
  <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .28  0 0 0 0 .2  .55 .55 0 0 -.565" result="grain"/>
  <feComposite in="grain" in2="art" operator="in" result="g"/>
  <feMerge><feMergeNode in="art"/><feMergeNode in="g"/></feMerge>
</filter></defs>`;
