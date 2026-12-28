/**
 * What happens in Mom's kitchen, in 16 seconds: the bigger girl rolls the dough, Mom stirs her bowl and watches them
 * both, the smaller girl stamps out stars that hop to the plate. Then Mom reaches over and dabs batter on her
 * daughter's nose, everyone laughs, and it is back to work.
 */
import { gsap } from '../fx/gsap';
import { cuts, restPose, type Pose } from './mom-kitchen-rig';

const LOOP = 16;
const TURN = Math.PI * 2;

export function kitchenStory(scene: HTMLElement, draw: (pose: Pose) => void) {
  const pose = restPose();
  const { mom, big, small, hand, cutter, holes } = pose;
  // The rolling and stirring are circles that swell and fade; everything else is posed
  const work = { roll: 0, rolling: 1, stir: 0, stirring: 1, laugh: 0, laughing: 0 };
  const reach = { x: 0, y: 0 };
  const lean = { big: 0, mom: 0, small: 0 };
  const dip = { big: 0, mom: 0, small: 0 };

  const show = () => {
    const push = Math.sin(work.roll) * work.rolling;
    // Head and shoulders follow the hands a moment later
    const after = Math.sin(work.roll - 0.5) * work.rolling;
    const ha = Math.abs(Math.sin(work.laugh)) * work.laughing;
    const hee = Math.abs(Math.sin(work.laugh + 0.9)) * work.laughing;
    pose.pin.x = 322 - push * 4;
    pose.pin.y = 339 + push * 11;
    pose.dough = 0.985 + 0.02 * push * work.rolling;
    big.lean = lean.big + after * 6;
    big.dip = dip.big + 1 + after * 5 - hee * 3.5;
    big.swing = -Math.sin(work.roll - 1.3) * 7 * work.rolling + Math.sin(work.laugh * 2) * 5 * work.laughing;
    mom.lean = lean.mom + Math.cos(work.stir) * 1.6 * work.stirring;
    mom.dip = dip.mom + Math.sin(work.stir) * 0.8 * work.stirring - ha * 4;
    small.lean = lean.small;
    small.dip = dip.small - hee * 4;
    small.swing = dip.small * 1.4 + Math.sin(work.laugh * 2 + 1) * 8 * work.laughing;
    hand.x = 374 + reach.x + Math.cos(work.stir) * 11 * work.stirring;
    hand.y = 236 + reach.y + Math.sin(work.stir) * 4 * work.stirring - ha * 2;
    draw(pose);
  };

  const find = gsap.utils.selector(scene);
  const stars = find('.kitchen__star');
  const tl = gsap.timeline({ repeat: -1, paused: true, onUpdate: show, defaults: { ease: 'sine.inOut' } });
  /** A move that starts at a time and lasts a while. */
  const at = (time: number, who: object, to: gsap.TweenVars, duration = 0.5, ease = 'sine.inOut') =>
    tl.to(who, { ...to, duration, ease }, time);
  const blink = (time: number, who: { shut: number } | { open: number }) =>
    'shut' in who
      ? tl.to(who, { shut: 1, duration: 0.07, repeat: 1, yoyo: true, repeatDelay: 0.04 }, time)
      : tl.to(who, { open: 0, duration: 0.07, repeat: 1, yoyo: true, repeatDelay: 0.05 }, time);

  tl.set(big, { down: 1, nod: 3.5, tilt: 2, turn: 0.5, mouth: -0.55 }, 0)
    .set(mom, { open: 1, turn: 2, nod: 3, tilt: 2, mouth: -0.5 }, 0)
    .set(small, { open: 1, turn: -2, nod: 2.5, tilt: -2, mouth: -0.5 }, 0);

  // Rolling: a stroke every second and a half, resting while Mom has her fun
  tl.fromTo(work, { roll: 0 }, { roll: TURN * 4, duration: 6, ease: 'none' }, 0)
    .to(work, { rolling: 0, duration: 0.6 }, 5.5)
    .set(work, { roll: 0 }, 6.2)
    .to(work, { roll: TURN * 4, duration: 6, ease: 'none' }, 10)
    .to(work, { rolling: 1, duration: 0.7 }, 10);
  // Stirring: once round in just under a second
  tl.fromTo(work, { stir: 0 }, { stir: TURN * 6, duration: 5.6, ease: 'none' }, 0)
    .to(work, { stirring: 0, duration: 0.5 }, 5.1)
    .set(work, { stir: 0 }, 6)
    .to(work, { stir: TURN * 6, duration: 5.6, ease: 'none' }, 10.4)
    .to(work, { stirring: 1, duration: 0.5 }, 10.4);

  // Mom looks from one girl to the other as she stirs
  at(1.3, mom, { turn: 5, tilt: 7, nod: 4, mouth: 0 }, 0.7);
  at(3.4, mom, { turn: -4, tilt: -3, nod: 3, mouth: -0.4 }, 0.8);
  blink(2.6, mom);
  blink(4.9, mom);
  blink(1.1, big);
  blink(3.9, small);

  // The smaller girl's stars
  [1.7, 4, 12.3].forEach((time, i) => {
    const [x, y] = cuts[i] ?? [454, 341];
    at(time - 0.95, cutter, { x: x + 8, y: y - 34 }, 0.5, 'power2.out');
    at(time - 0.95, dip, { small: -6 }, 0.5, 'power2.out');
    at(time - 0.95, small, { nod: 0, tilt: 3, mouth: 0.2 }, 0.5);
    at(time - 0.17, cutter, { x, y: y - 2 }, 0.17, 'power3.in');
    at(time - 0.17, dip, { small: 7 }, 0.2, 'power2.in');
    at(time - 0.17, small, { nod: 4, tilt: -5, mouth: -0.7 }, 0.2);
    // A little twist to free it
    tl.to(cutter, { x: x + 2.5, duration: 0.09, repeat: 3, yoyo: true }, time + 0.08);
    tl.set(holes, { [i]: 1 }, time + 0.45);
    at(time + 0.45, cutter, { x: x + 6, y: y - 22 }, 0.35, 'power2.out');
    at(time + 0.45, dip, { small: -2 }, 0.4, 'power2.out');
    at(time + 0.45, small, { nod: 0, turn: 3, tilt: 4, mouth: 0.3 }, 0.4);
    at(time + 1.25, cutter, { x: 454, y: 336 }, 0.5);
    at(time + 1.25, dip, { small: 0 }, 0.5);
    at(time + 1.25, small, { turn: -2, nod: 2, tilt: -1, mouth: -0.4 }, 0.5);

    tl.fromTo(
      find('.kitchen__puff i'),
      { scale: 0.2, x: 0, y: 0, autoAlpha: 0.95 },
      {
        ...{ scale: 1.5, autoAlpha: 0, duration: 0.8, ease: 'power2.out', immediateRender: false },
        x: (n: number) => (n - 2) * 22 - (450 - x),
        y: (n: number) => -10 - (n % 2) * 14,
      },
      time,
    );
    const star = stars[i];
    if (!star) return;
    // From the cutter to its place on the plate, in hundredths of its own size
    const from = {
      x: ((x + 6 - Number(star.dataset.x)) / 40) * 100,
      y: ((y - 14 - Number(star.dataset.y)) / 30) * 100,
    };
    const hop = time + 0.62;
    tl.set(star, { autoAlpha: 1 }, hop)
      .fromTo(
        star,
        { xPercent: from.x, rotation: -200, scale: 0.6 },
        { xPercent: 0, rotation: 0, scale: 1, duration: 0.85, ease: 'none', immediateRender: false },
        hop,
      )
      .fromTo(
        star,
        { yPercent: from.y },
        { yPercent: from.y - 150, duration: 0.34, ease: 'power2.out', immediateRender: false },
        hop,
      )
      .to(star, { yPercent: 0, duration: 0.51, ease: 'power2.in' }, hop + 0.34)
      .to(star, { scaleY: 0.8, scaleX: 1.12, duration: 0.08, repeat: 1, yoyo: true }, hop + 0.85);
  });

  // Mom lifts the spoon out of the bowl, and has an idea
  at(5.5, reach, { x: 2, y: -40 }, 0.55, 'power2.out');
  at(5.5, mom, { turn: -5, tilt: -4, nod: 2, mouth: 0.1 }, 0.5);
  tl.set(hand, { dab: 1 }, 5.95);
  at(5.95, hand, { turn: 50 }, 0.6);
  at(5.9, big, { down: 0, nod: -1, turn: 2, tilt: -3, mouth: 0.1 }, 0.4);
  at(6.1, small, { turn: -5, nod: -1, tilt: -4, mouth: 0 }, 0.5);
  // Back a little, then dab
  at(6.45, reach, { x: 5, y: -26 }, 0.3);
  at(6.45, lean, { mom: 4 }, 0.3);
  at(6.78, reach, { x: -11, y: -46 }, 0.24, 'power2.in');
  at(6.78, hand, { turn: 81 }, 0.24, 'power2.in');
  at(6.78, lean, { mom: -9 }, 0.26, 'power2.in');
  tl.set(pose, { batter: 1 }, 7.03);
  at(7.0, big, { shut: 1 }, 0.06);
  at(7.02, big, { tilt: -10, nod: -3, turn: -4, mouth: -0.8 }, 0.18, 'power2.out');
  at(7.02, lean, { big: -7 }, 0.2, 'power2.out');
  at(7.3, reach, { x: 10, y: -28 }, 0.45, 'power2.out');
  at(7.3, hand, { turn: 52 }, 0.45);
  at(7.35, lean, { mom: 2 }, 0.5);
  // She opens her eyes, and they all laugh
  at(7.55, big, { shut: 0, tilt: -2, turn: 3, nod: 0, mouth: 0.4 }, 0.2);
  at(7.6, lean, { big: 0 }, 0.4);
  at(7.7, mom, { open: 0, mouth: 0.6, tilt: -7, turn: -3, nod: -2 }, 0.25);
  at(7.8, small, { open: 0, mouth: 0.6, tilt: 6, turn: -3, nod: -2 }, 0.25);
  at(8.05, big, { shut: 1, tilt: 6, nod: -2, mouth: 0.7 }, 0.2);
  tl.fromTo(work, { laugh: 0 }, { laugh: Math.PI * 7, duration: 2.1, ease: 'none' }, 7.8)
    .to(work, { laughing: 1, duration: 0.25 }, 7.8)
    .to(work, { laughing: 0, duration: 0.6 }, 9.3);
  at(8.6, mom, { tilt: 4, turn: 0 }, 0.7);
  at(8.8, big, { tilt: -4 }, 0.6);
  tl.fromTo(
    find('.kitchen__heart'),
    { y: 0, scale: 0, autoAlpha: 1, rotation: -14 },
    {
      ...{ y: -70, scale: 1, rotation: 12, duration: 1.7, ease: 'power1.out', stagger: 0.22 },
      immediateRender: false,
    },
    7.9,
  ).to(find('.kitchen__heart'), { autoAlpha: 0, duration: 0.5, stagger: 0.22 }, 9.1);

  // Back to work, nose and all
  at(9.35, hand, { turn: 0 }, 0.55);
  at(9.35, reach, { x: 2, y: -44 }, 0.5);
  tl.set(hand, { dab: 0 }, 9.9);
  at(9.9, reach, { x: 0, y: 0 }, 0.45, 'power2.inOut');
  at(9.4, lean, { mom: 0 }, 0.6);
  at(9.5, mom, { open: 1, turn: -3, tilt: -2, nod: 3, mouth: -0.2 }, 0.3);
  at(9.8, small, { open: 1, turn: -2, tilt: -2, nod: 2.5, mouth: -0.4 }, 0.4);
  at(9.7, big, { shut: 0, turn: 0.5, tilt: 0, nod: 1, mouth: 0 }, 0.3);
  at(10.1, big, { down: 1, nod: 3.5, tilt: 2, mouth: -0.4 }, 0.3);
  at(12.1, mom, { turn: 5, tilt: 6, nod: 4, mouth: 0.1 }, 0.7);
  blink(11.4, mom);
  blink(13.6, mom);
  blink(12.7, big);

  // A shake of the head, and the batter is gone
  at(14.2, big, { down: 0, shut: 1, nod: 0 }, 0.15);
  tl.to(big, { turn: 7, tilt: 6, duration: 0.11, repeat: 5, yoyo: true }, 14.3);
  tl.to(pose, { batter: 0, duration: 0.3 }, 14.5);
  at(15, big, { down: 1, shut: 0, nod: 3.5, tilt: 2, turn: 0.5, mouth: -0.55 }, 0.35);
  at(14.4, mom, { turn: 2, tilt: 2, nod: 3, mouth: -0.5 }, 0.8);
  // The plate goes to the oven, and the dough is ready for more stars
  tl.to(stars, { autoAlpha: 0, scale: 0.4, duration: 0.3, stagger: 0.1, ease: 'power2.in' }, 15.2);
  tl.to(holes, { 0: 0, 1: 0, 2: 0, duration: 0.5 }, 15.3);
  tl.set({}, {}, LOOP);
  gsap.set(stars, { autoAlpha: 0 });
  return tl;
}
