import { CanvasTexture, SRGBColorSpace } from 'three';

// The faces are painted on a canvas and laid over the sculpted heads from the front, so eyes can blink, look about
// and smile without a single extra shape. Coordinates are the head's own: x and y from -1 to 1, y up.

export type Mood = {
  /** How open the eyes are: 0 shut, 1 wide. */
  open: number;
  /** Shut eyes curve up, laughing (1), or down, resting (0). */
  laugh: number;
  lookX: number;
  lookY: number;
  /** The corners of the mouth, and how far it is open. */
  smile: number;
  mouth: number;
  brow: number;
  blush: number;
};

export type FaceLook = {
  skin: string;
  shade: string;
  blush: string;
  iris: string;
  irisDark: string;
  hair: string;
  lips: string;
  eye: { x: number; y: number; w: number; h: number };
  mouthY: number;
  lashes: boolean;
  freckleFlour?: boolean;
};

const SIZE = 1024;

export function paintFace(ctx: CanvasRenderingContext2D, look: FaceLook, mood: Mood) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = look.skin;
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Head space, with y still pointing down; every y below is negated by hand
  ctx.setTransform(SIZE / 2, 0, 0, SIZE / 2, SIZE / 2, SIZE / 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const glow = (x: number, y: number, r: number, colour: string, alpha: number) => {
    const g = ctx.createRadialGradient(x, -y, 0, x, -y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, `${colour}00`);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, -y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  };
  const { x: ex, y: ey, w, h } = look.eye;
  for (const s of [-1, 1]) glow(s * (ex + 0.13), ey - 0.27, 0.23, look.blush, 0.55 * mood.blush);
  glow(0, ey - 0.16, 0.09, look.blush, 0.28);

  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * ex, -ey);
    if (mood.open < 0.14) {
      // Shut: one lash line
      const dip = mood.laugh > 0.5 ? -h * 0.62 : h * 0.42;
      ctx.strokeStyle = '#3a2018';
      ctx.lineWidth = 0.034;
      ctx.beginPath();
      ctx.moveTo(-w, h * 0.12);
      ctx.quadraticCurveTo(0, h * 0.12 + dip * 1.7, w, h * 0.12);
      ctx.stroke();
      if (look.lashes) {
        ctx.lineWidth = 0.022;
        ctx.beginPath();
        ctx.moveTo(s * w, h * 0.12);
        ctx.lineTo(s * (w + 0.055), h * 0.12 + (dip > 0 ? 0.035 : -0.02));
        ctx.moveTo(s * w * 0.8, h * 0.12 + dip * 0.3);
        ctx.lineTo(s * (w * 0.8 + 0.055), h * 0.12 + dip * 0.3 + (dip > 0 ? 0.055 : -0.05));
        ctx.stroke();
      }
    } else {
      // The top lid comes down over a round eye
      const top = -h + (1 - Math.min(mood.open, 1)) * h * 1.35;
      const shape = () => {
        ctx.beginPath();
        ctx.moveTo(-w, h * 0.05);
        ctx.bezierCurveTo(-w * 0.75, top * 1.28, w * 0.75, top * 1.28, w, h * 0.05);
        ctx.bezierCurveTo(w * 0.72, h * 1.12, -w * 0.72, h * 1.12, -w, h * 0.05);
        ctx.closePath();
      };
      ctx.save();
      shape();
      ctx.fillStyle = '#fffdfa';
      ctx.fill();
      ctx.clip();
      const ix = mood.lookX * w * 0.42;
      const iy = -mood.lookY * h * 0.42 + h * 0.03;
      const r = h * 0.79;
      const g = ctx.createRadialGradient(ix, iy + r * 0.45, r * 0.1, ix, iy, r);
      g.addColorStop(0, look.iris);
      g.addColorStop(0.75, look.irisDark);
      g.addColorStop(1, '#2a140d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(ix, iy, r * 0.9, r, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#1d0d08';
      ctx.beginPath();
      ctx.ellipse(ix, iy - r * 0.04, r * 0.44, r * 0.5, 0, 0, 7);
      ctx.fill();
      // The lid's shadow, then the lights
      const sh = ctx.createLinearGradient(0, top, 0, top + h * 0.6);
      sh.addColorStop(0, 'rgba(70,30,20,0.5)');
      sh.addColorStop(1, 'rgba(70,30,20,0)');
      ctx.fillStyle = sh;
      ctx.fillRect(-w, -h * 1.2, w * 2, h * 2.4);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(ix - r * 0.32, Math.max(iy - r * 0.38, top + h * 0.3), r * 0.25, r * 0.28, 0, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(ix + r * 0.36, iy + r * 0.42, r * 0.13, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
      // Lash line, a small wing, and the crease above
      ctx.strokeStyle = '#33190f';
      ctx.lineWidth = look.lashes ? 0.036 : 0.028;
      ctx.beginPath();
      ctx.moveTo(-w, h * 0.05);
      ctx.bezierCurveTo(-w * 0.75, top * 1.28, w * 0.75, top * 1.28, w, h * 0.05);
      ctx.stroke();
      if (look.lashes) {
        ctx.lineWidth = 0.024;
        ctx.beginPath();
        ctx.moveTo(s * w * 0.98, h * 0.02);
        ctx.quadraticCurveTo(s * (w + 0.03), -h * 0.05, s * (w + 0.06), -h * 0.24);
        ctx.moveTo(s * w * 0.86, top * 0.42);
        ctx.quadraticCurveTo(s * (w + 0.0), top * 0.6, s * (w + 0.035), top * 0.62 - h * 0.18);
        ctx.stroke();
      }
      ctx.strokeStyle = look.shade;
      ctx.lineWidth = 0.013;
      ctx.beginPath();
      ctx.moveTo(-w * 0.78, -h * 0.82 + top * 0.12);
      ctx.quadraticCurveTo(0, -h * 1.42 + top * 0.1, w * 0.78, -h * 0.82 + top * 0.12);
      ctx.stroke();
    }
    ctx.restore();

    // Brows
    const by = -(ey + h + 0.105 + mood.brow * 0.05);
    ctx.strokeStyle = look.hair;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = look.lashes ? 0.032 : 0.042;
    ctx.beginPath();
    ctx.moveTo(s * (ex - w * 0.8), by + 0.015);
    ctx.quadraticCurveTo(s * (ex + w * 0.2), by - 0.065, s * (ex + w * 1.05), by + 0.035);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // The mouth
  const my = -look.mouthY;
  const mw = 0.115 + mood.smile * 0.075;
  const up = 0.02 + mood.smile * 0.035;
  if (mood.mouth > 0.08) {
    const drop = 0.05 + mood.mouth * 0.17;
    ctx.beginPath();
    ctx.moveTo(-mw, my - up);
    ctx.quadraticCurveTo(0, my + 0.025, mw, my - up);
    ctx.bezierCurveTo(mw * 0.9, my + drop, -mw * 0.9, my + drop, -mw, my - up);
    ctx.closePath();
    ctx.fillStyle = '#8c2a2c';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#f08a8c';
    ctx.beginPath();
    ctx.ellipse(0, my + drop * 0.82, mw * 0.62, drop * 0.36, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.moveTo(-mw, my - up - 0.02);
    ctx.quadraticCurveTo(0, my + 0.02, mw, my - up - 0.02);
    ctx.lineTo(mw * 0.86, my + 0.012);
    ctx.quadraticCurveTo(0, my + 0.066, -mw * 0.86, my + 0.012);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = look.lips;
    ctx.lineWidth = 0.026;
    ctx.stroke();
  } else {
    if (look.lashes) {
      ctx.fillStyle = look.lips;
      ctx.beginPath();
      ctx.moveTo(-mw * 0.82, my - up * 0.7);
      ctx.quadraticCurveTo(-mw * 0.2, my - 0.028, 0, my - 0.004);
      ctx.quadraticCurveTo(mw * 0.2, my - 0.028, mw * 0.82, my - up * 0.7);
      ctx.quadraticCurveTo(0, my + 0.095, -mw * 0.82, my - up * 0.7);
      ctx.fill();
    }
    ctx.strokeStyle = '#8f3a35';
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(-mw, my - up);
    ctx.quadraticCurveTo(0, my + 0.045, mw, my - up);
    ctx.stroke();
  }

  if (look.freckleFlour) {
    // Flour on her nose and one cheek
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y, rx, ry, a] of [
      [0.03, 0.15, 0.075, 0.042, 0.2],
      [0.42, 0.3, 0.07, 0.03, -0.5],
      [0.46, 0.36, 0.05, 0.022, -0.4],
      [0.1, 0.2, 0.016, 0.014, 0],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, a, 0, 7);
      ctx.fill();
    }
  }
}

export class Face {
  readonly texture: CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private last = '';

  constructor(
    private look: FaceLook,
    readonly mood: Mood,
  ) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    this.ctx = canvas.getContext('2d')!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.update();
  }

  /** Paints the face again, only when it has changed enough to see. */
  update() {
    const key = Object.values(this.mood)
      .map((v) => Math.round(v * 24))
      .join();
    if (key === this.last) return;
    this.last = key;
    paintFace(this.ctx, this.look, this.mood);
    this.texture.needsUpdate = true;
  }
}
