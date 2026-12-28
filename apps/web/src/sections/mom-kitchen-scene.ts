/**
 * The moving picture of Mom's kitchen. Mom and the children are paper cut-outs (public/kitchen/family.webp, drawn by
 * scripts/kitchen-art) that turn at the neck, shoulder and elbow between a painted wall and a painted counter, all on
 * one canvas. The stage is 1000 high with x = 0 in the middle; the canvas shows as much of its width as it has room for.
 */
import { gsap, scatter } from '../fx/gsap';
import cuts from './mom-kitchen-family.json';

type Cut = keyof typeof cuts;

/** One loop of the little story, in seconds. */
export const LOOP = 16;
const HIGH = 1000;
/** The painted wall and counter, on the stage: x, y, width, height. */
const WALL = [-1600, 0, 3200, 1000] as const;
const COUNTER = [-1600, 600, 3200, 400] as const;
const SPRINKLES = ['#d9303c', '#ffd166', '#7cc6e8', '#a5d48a', '#ef6f84', '#fffaf1'];
const LIGHTS = Array.from({ length: 5 }, (_, i) => i);

export type Kitchen = {
  play(on: boolean): void;
  /** Draws the story at one moment, for the still picture and for tests. */
  seek(seconds: number): void;
  resize(): void;
  dispose(): void;
};

const load = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

export async function openKitchen(canvas: HTMLCanvasElement): Promise<Kitchen> {
  const [wall, counter, sheet] = await Promise.all(
    ['wall', 'counter', 'family'].map((name) => load(`/kitchen/${name}.webp`)),
  );
  const c = canvas.getContext('2d');
  if (!wall || !counter || !sheet || !c) throw new Error('The kitchen could not be painted');

  /* The story ------------------------------------------------------------- */

  const mom = { face: 'fond', head: 0, bob: 0, arm: 0 };
  const girl = { face: 'joy', head: 0, hop: 0, arm: 0 };
  /** His reaching arm: `upper` at the shoulder, `fore` at the elbow, in degrees from how it is drawn. */
  const boy = { face: 'calm', head: 0, hop: 0, upper: 0, fore: 34, snack: 0 };
  const stir = { turn: 0, size: 1 };
  const drops = Array.from({ length: 24 }, () => ({ x: 0, y: 0, turn: 0, show: 0 }));
  const hearts = Array.from({ length: 5 }, () => ({ x: 0, y: 0, size: 0, turn: 0 }));

  const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'sine.inOut' } });
  const face = (who: { face: string }, at: number, to: string) => tl.set(who, { face: to }, at);
  const blink = (who: { face: string }, at: number, shut: string, open: string) => {
    face(who, at, shut);
    face(who, at + 0.13, open);
  };

  tl.to(stir, { turn: Math.PI * 2 * 14, duration: LOOP, ease: 'none' }, 0);
  tl.to(mom, { bob: 1, duration: 1, repeat: 15, yoyo: true }, 0);

  // 1. Sprinkles
  tl.to(mom, { head: -3, duration: 1 }, 0.3);
  tl.to(girl, { head: 4, duration: 0.8 }, 0.3);
  tl.to(girl, { arm: -9, duration: 0.45 }, 0.6);
  tl.to(girl, { arm: 5, duration: 0.17, repeat: 15, yoyo: true }, 1.05);
  tl.to(girl, { arm: 0, duration: 0.6 }, 3.85);
  tl.to(girl, { hop: 5, duration: 0.17, repeat: 15, yoyo: true }, 1.05);
  drops.forEach((drop, i) => {
    const at = 1.15 + i * 0.112;
    const x = scatter(i, -112, -38, 1.7);
    const y = 704 + scatter(i, 0, 18, 2.9);
    tl.set(drop, { show: 1 }, at);
    tl.fromTo(drop, { x: -84 + scatter(i, -8, 8, 2.3) }, { x, duration: 0.34, ease: 'none' }, at);
    tl.fromTo(drop, { y: 676 }, { y, duration: 0.34, ease: 'power1.in' }, at);
    tl.fromTo(drop, { turn: 0 }, { turn: scatter(i, -4, 4, 3.3), duration: 0.34 }, at);
    tl.to(drop, { show: 0, duration: 0.6 }, at + 1.7);
  });
  blink(mom, 2.2, 'laugh', 'fond');
  blink(boy, 2.7, 'blink', 'calm');
  blink(girl, 4.3, 'laugh', 'joy');

  // 2. The raid: a slow hand, one strawberry gone
  face(boy, 4.6, 'sly');
  tl.to(boy, { head: 5, duration: 0.6 }, 4.6);
  tl.to(boy, { fore: -7, duration: 0.9 }, 5);
  tl.to(boy, { fore: 3, duration: 0.25 }, 5.95);
  tl.set(boy, { snack: 1 }, 6.2);
  face(boy, 6.35, 'calm');
  tl.to(boy, { head: -2, duration: 0.6 }, 6.35);
  tl.to(boy, { upper: -72, duration: 0.85 }, 6.35);
  tl.to(boy, { fore: -164, duration: 0.85 }, 6.35);
  tl.set(boy, { snack: 0 }, 7.45);
  face(boy, 7.45, 'chew');
  tl.to(boy, { upper: 0, fore: 34, duration: 0.8 }, 7.6);
  tl.to(boy, { head: 1.5, duration: 0.18, repeat: 9, yoyo: true }, 7.6);

  // 3. Mom noticed. Of course she did
  tl.to(stir, { size: 0.35, duration: 0.6 }, 7.9);
  face(mom, 8.1, 'glance');
  tl.to(mom, { head: 6, duration: 0.7 }, 8.1);
  face(mom, 9.3, 'laugh');
  tl.to(mom, { head: 3, duration: 0.24, repeat: 7, yoyo: true }, 9.3);
  face(girl, 9.6, 'laugh');
  tl.to(girl, { hop: 9, duration: 0.16, repeat: 11, yoyo: true }, 9.6);
  tl.to(girl, { head: -3, duration: 0.32, repeat: 5, yoyo: true }, 9.6);
  face(boy, 9.9, 'laugh');
  tl.to(boy, { hop: 9, duration: 0.16, repeat: 11, yoyo: true }, 9.9);
  tl.to(boy, { head: -5, duration: 0.32, repeat: 5, yoyo: true }, 9.9);
  hearts.forEach((heart, i) => {
    const at = 9.3 + i * 0.36;
    const x = 135 + i * 34;
    tl.fromTo(heart, { x, y: 330 }, { x: x + (i % 2 ? 26 : -14), duration: 2.1 }, at);
    tl.to(heart, { y: 150 + (i % 3) * 28, duration: 2.1, ease: 'power1.out' }, at);
    tl.fromTo(heart, { turn: -12 }, { turn: 12, duration: 0.7, repeat: 2, yoyo: true }, at);
    tl.to(heart, { size: 0.75 + (i % 3) * 0.14, duration: 0.5, ease: 'back.out(2)' }, at);
    tl.to(heart, { size: 0, duration: 0.35 }, at + 1.75);
  });

  // 4. Back to work, everything where it started
  tl.to(stir, { size: 1, duration: 0.7 }, 11.8);
  face(mom, 11.9, 'fond');
  tl.to(mom, { head: 0, duration: 1 }, 11.9);
  face(girl, 11.8, 'joy');
  tl.to(girl, { head: 0, duration: 0.8 }, 11.9);
  face(boy, 12.2, 'calm');
  tl.to(boy, { head: 0, duration: 0.8 }, 12.2);
  blink(girl, 13.3, 'laugh', 'joy');
  blink(boy, 14.1, 'blink', 'calm');
  blink(mom, 14.7, 'laugh', 'fond');
  tl.set({}, {}, LOOP);

  /* Drawing ------------------------------------------------------------------ */

  const cut = (id: Cut) => {
    const { from, to } = cuts[id];
    c.drawImage(sheet, from[0]!, from[1]!, from[2]!, from[3]!, to[0]!, to[1]!, to[2]!, to[3]!);
  };
  /** Draws `what` turned by `degrees` round the joint of `id`, and moved by x, y. */
  const joint = (id: Cut, degrees: number, x: number, y: number, what: () => void) => {
    const [px, py] = cuts[id].pivot as [number, number];
    c.save();
    c.translate(px + x, py + y);
    c.rotate((degrees * Math.PI) / 180);
    c.translate(-px, -py);
    what();
    c.restore();
  };
  const glow = (x: number, y: number, r: number, rgb: string, strength: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${strength})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const stamp = (id: Cut, x: number, y: number, size: number, degrees: number) => {
    if (size < 0.01) return;
    c.save();
    c.translate(x, y);
    c.rotate((degrees * Math.PI) / 180);
    c.scale(size, size);
    c.translate(0, -100);
    cut(id);
    c.restore();
  };

  function draw(clock: number) {
    const { width: w, height: h } = canvas;
    if (!c || !wall || !counter || !w) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    const k = h / HIGH;
    c.setTransform(k, 0, 0, k, w / 2, 0);
    c.imageSmoothingQuality = 'high';

    c.drawImage(wall, ...WALL);
    // Fairy lights, in turn; the kite outside; the oven's own glow
    for (const wave of [-2, -1, 0, 1, 2])
      for (const i of LIGHTS) {
        const [x, y] = BULBS[i]!;
        glow(x + wave * 724, y, 46, '255,205,110', 0.3 + 0.24 * Math.sin(clock * 1.7 + i * 1.9 + wave));
      }
    stamp(
      'kite',
      -512 + Math.sin(clock * 0.6) * 16,
      150 + Math.sin(clock * 0.9) * 9,
      0.72,
      10 + Math.sin(clock * 0.8) * 11,
    );
    glow(618, 672, 210, '255,176,70', 0.2 + 0.09 * Math.sin(clock * 2.3));

    const sway = Math.sin((clock * Math.PI * 2) / 3.2);
    const bob = -4 * mom.bob;
    const cos = Math.cos(stir.turn) * stir.size;
    const sin = Math.sin(stir.turn) * stir.size;

    joint('mom-hair', mom.head * 0.6 + sway * 0.7, 0, bob, () => cut('mom-hair'));
    c.save();
    c.translate(0, bob);
    cut('mom-hug-arm');
    cut('mom-body');
    c.restore();
    joint('mom-head', mom.head, 0, bob, () => {
      cut('mom-head');
      cut(`mom-face-${mom.face}` as Cut);
      cut('mom-fringe');
    });

    const gy = -girl.hop;
    joint('girl-hair', girl.head, 0, gy, () => cut('girl-hair'));
    c.save();
    c.translate(0, gy);
    cut('girl-body');
    c.restore();
    joint('girl-plait-near', sway * 2.5 - girl.head + girl.hop * 0.5, 0, gy, () => cut('girl-plait-near'));
    joint('girl-plait-far', sway * 2.5 - girl.head - girl.hop * 0.5, 0, gy, () => cut('girl-plait-far'));
    joint('girl-head', girl.head, 0, gy, () => {
      cut('girl-head');
      cut(`girl-face-${girl.face}` as Cut);
      cut('girl-fringe');
    });

    const by = -boy.hop;
    joint('boy-hair', boy.head, 0, by, () => cut('boy-hair'));
    c.save();
    c.translate(0, by);
    cut('boy-body');
    c.restore();
    joint('boy-head', boy.head, 0, by, () => {
      cut('boy-head');
      cut(`boy-face-${boy.face}` as Cut);
      cut('boy-fringe');
    });
    joint('boy-upper', boy.upper, 0, by, () => {
      cut('boy-elbow');
      cut('boy-upper');
      joint('boy-fore', boy.fore - boy.upper, 0, 0, () => {
        if (boy.snack) cut('boy-snack');
        cut('boy-fore');
      });
    });
    joint('boy-sleeve', boy.upper * 0.35, 0, by, () => cut('boy-sleeve'));

    // The counter, and all that stands on it
    c.drawImage(counter, ...COUNTER);
    ripples(cos, sin);
    for (const [i, drop] of drops.entries()) {
      if (drop.show < 0.02) continue;
      c.save();
      c.globalAlpha = Math.min(1, drop.show);
      c.translate(drop.x, drop.y);
      c.rotate(drop.turn);
      c.lineCap = 'round';
      c.lineWidth = 6;
      c.strokeStyle = '#5b302299';
      line(-4, 0, 4, 0);
      c.lineWidth = 4;
      c.strokeStyle = SPRINKLES[i % SPRINKLES.length]!;
      line(-4, 0, 4, 0);
      c.restore();
    }

    c.save();
    c.translate(0, gy);
    cut('girl-rest');
    c.translate(0, (bob - gy) * 0.4);
    cut('mom-hug-hand');
    c.restore();
    c.save();
    c.translate(0, by);
    cut('boy-rest');
    c.restore();

    joint('mom-arm', cos * 2, sin * 2, bob, () => {
      joint('whisk', cos * -9 - 4, 0, 0, () => cut('whisk'));
      dip(cos);
      cut('mom-arm');
    });
    joint('girl-arm', girl.arm, 0, gy, () => cut('girl-arm'));

    hearts.forEach((heart, i) => stamp(i % 2 ? 'heart-pink' : 'heart-red', heart.x, heart.y, heart.size, heart.turn));
    // Steam off the chai and the cookies
    for (let i = 0; i < 6; i++) {
      const t = (clock * 0.22 + i / 6) % 1;
      const x = (i % 2 ? 610 : 376) + Math.sin(t * 6 + i) * 9;
      glow(x, (i % 2 ? 775 : 765) - t * 95, 13 + t * 20, '255,255,255', Math.sin(t * Math.PI) * 0.42);
    }
  }
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  };
  /** Rings in the batter, following the whisk. */
  function ripples(cos: number, sin: number) {
    if (!c) return;
    c.save();
    c.beginPath();
    c.ellipse(0, 722, 128, 28, 0, 0, 7);
    c.clip();
    c.strokeStyle = '#b98a4a';
    c.lineWidth = 2;
    for (const [i, r] of [30, 48, 68].entries()) {
      c.globalAlpha = 0.5 - i * 0.13;
      c.beginPath();
      c.ellipse(14 + cos * 14, 730 + sin * 3, r, r * 0.24, 0, stir.turn - i, stir.turn - i + 4.2);
      c.stroke();
    }
    c.restore();
  }
  /** The batter closes over the tip of the whisk. */
  function dip(cos: number) {
    if (!c) return;
    c.fillStyle = '#f3dfb0';
    c.beginPath();
    c.ellipse(16 + cos * 19, 739, 24, 6.5, 0, 0, 7);
    c.fill();
  }

  let clock = 0;
  let playing = false;
  const frame = (_: number, delta: number) => {
    // A long gap (another tab, a stall) must not make the story jump
    clock += Math.min(delta / 1000, 0.1);
    tl.time(clock % LOOP);
    draw(clock);
  };
  const kitchen: Kitchen = {
    play(on) {
      if (on === playing) return;
      playing = on;
      if (on) gsap.ticker.add(frame);
      else gsap.ticker.remove(frame);
    },
    seek(seconds) {
      clock = seconds;
      tl.time(seconds % LOOP);
      draw(clock);
    },
    resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      // The art itself is no sharper than about 1600 high
      const ratio = Math.min(window.devicePixelRatio, 2, 1600 / h);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      draw(clock);
    },
    dispose() {
      kitchen.play(false);
      tl.kill();
    },
  };
  kitchen.resize();
  return kitchen;
}

/** The bulbs along one swag of the string; the next swag is 724 further on. */
const BULBS: [number, number][] = [
  [-361, 90],
  [-241, 81],
  [-120, 59],
  [0, 28],
  [120, 59],
];
