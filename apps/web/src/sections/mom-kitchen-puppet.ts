/**
 * Brings the cut-out of Mom and the girls to life. The cut-out is one picture (public/kitchen/family.webp); a small
 * shader bends it at the neck and ponytail and swings Mom's forearm (arm.webp), the way a paper puppet moves. Positions are in the drawing's own
 * units: the cut-out starts at (200, 14) and is 416 wide and 376 high.
 */
import { gsap } from '../fx/gsap';

/** How far each joint has moved: degrees for the turns, drawing units for the slides, 0 to 1 for the eyes. */
export type Pose = Record<Turn | Slide | 'spoon' | 'blink', number>;

type Turn = 'mom' | 'big' | 'small' | 'ponytail' | 'bunch' | 'plait';
type Slide = 'laugh' | 'roll' | 'press' | 'lean';

/** The part that turns (an ellipse: x, y, half width, half height), how much of it is stiff, and the joint. */
const turns: [Turn, number, number, number, number, number, number, number][] = [
  ['mom', 452, 98, 92, 108, 0.62, 455, 188],
  ['big', 272, 178, 76, 76, 0.62, 285, 245],
  ['small', 524, 226, 74, 62, 0.62, 520, 280],
  ['ponytail', 586, 240, 28, 50, 0.35, 572, 212],
  ['bunch', 474, 230, 20, 42, 0.3, 482, 200],
  ['plait', 226, 262, 24, 56, 0.3, 236, 205],
];

/** The part that slides, how much of it is stiff, and the direction. */
const slides: [Slide, number, number, number, number, number, number, number][] = [
  ['laugh', 450, 170, 120, 190, 0.5, 0, -1],
  ['roll', 330, 318, 70, 34, 0.45, 1, -0.12],
  ['press', 455, 332, 44, 32, 0.4, 0, 1],
  ['lean', 285, 215, 92, 112, 0.5, 1, 0.1],
];

const vertex = `#version 300 es
in vec2 corner;
out vec2 at;
void main() {
  at = vec2(200., 14.) + vec2(416., 376.) * vec2(corner.x, 1. - corner.y);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 at;
out vec4 colour;
uniform sampler2D art;
uniform sampler2D lids;
uniform vec4 turnPart[${turns.length}];
uniform vec4 turnJoint[${turns.length}]; // stiff, joint x, joint y, angle
uniform vec4 slidePart[${slides.length}];
uniform vec4 slideMove[${slides.length}]; // stiff, x, y
uniform sampler2D arm;
uniform float spoon;
uniform float blink;

float hold(vec4 part, float stiff) {
  return 1. - smoothstep(stiff, 1., length((at - part.xy) / part.zw));
}

void main() {
  vec2 from = at;
  for (int i = 0; i < ${turns.length}; i++) {
    vec4 j = turnJoint[i];
    float w = hold(turnPart[i], j.x);
    float c = cos(j.w), s = sin(j.w);
    vec2 r = at - j.yz;
    from += w * (vec2(c * r.x + s * r.y, c * r.y - s * r.x) - r);
  }
  vec2 elbow = vec2(385., 254.);
  for (int i = 0; i < ${slides.length}; i++) {
    vec2 move = hold(slidePart[i], slideMove[i].x) * slideMove[i].yz;
    from -= move;
    if (i == 0) elbow += move; // her laugh lifts the elbow too
  }
  vec2 uv = (from - vec2(200., 14.)) / vec2(416., 376.);
  colour = uv == clamp(uv, 0., 1.) ? texture(art, uv) : vec4(0.);
  vec2 eye = (from - vec2(256., 160.)) / vec2(68., 44.);
  if (blink > 0. && eye == clamp(eye, 0., 1.) && from.x < 317.5) colour = mix(colour, texture(lids, eye), blink);

  // Her forearm is a piece of its own, tucked under the rolled-up sleeve
  float c = cos(spoon), s = sin(spoon);
  vec2 r = at - elbow;
  vec2 hand = (vec2(c * r.x + s * r.y, c * r.y - s * r.x) + vec2(385., 254.) - vec2(316., 170.)) / vec2(84., 112.);
  if (hand == clamp(hand, 0., 1.)) colour += texture(arm, hand) * (1. - colour.a);
}`;

function picture(src: string) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

export interface Puppet {
  draw: (pose: Pose) => void;
  destroy: () => void;
}

/** Null where WebGL 2 is missing: the still cut-out stays up. */
export async function puppet(canvas: HTMLCanvasElement): Promise<Puppet | null> {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const pictures = await Promise.all(['family', 'eyes-shut', 'arm'].map((name) => picture(`/kitchen/${name}.webp`)));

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

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  pictures.forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  const spot = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(spot('art'), 0);
  gl.uniform1i(spot('lids'), 1);
  gl.uniform1i(spot('arm'), 2);
  gl.uniform4fv(
    spot('turnPart'),
    turns.flatMap((t) => t.slice(1, 5) as number[]),
  );
  gl.uniform4fv(
    spot('slidePart'),
    slides.flatMap((s) => s.slice(1, 5) as number[]),
  );
  const turnJoint = spot('turnJoint');
  const slideMove = spot('slideMove');
  const blink = spot('blink');
  const spoon = spot('spoon');

  const fit = () => {
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.min(1664, Math.round(canvas.clientWidth * sharp));
    canvas.height = Math.round((canvas.width * 376) / 416);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  let last: Pose | null = null;
  const draw = (pose: Pose) => {
    last = pose;
    gl.uniform4fv(
      turnJoint,
      turns.flatMap(([name, , , , , stiff, x, y]) => [stiff, x, y, (pose[name] * Math.PI) / 180]),
    );
    gl.uniform4fv(
      slideMove,
      slides.flatMap(([name, , , , , stiff, x, y]) => [stiff, x * pose[name], y * pose[name], 0]),
    );
    gl.uniform1f(blink, pose.blink);
    gl.uniform1f(spoon, (pose.spoon * Math.PI) / 180);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  fit();
  const resized = new ResizeObserver(() => {
    fit();
    if (last) draw(last);
  });
  resized.observe(canvas);
  return {
    draw,
    destroy: () => {
      resized.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** When the smaller girl presses her cutter, in seconds: each press sends a star to the plate. */
const presses = [1.6, 5, 8.4];
const LOOP = 12;

/** One 12-second round of baking. `scene` holds the stars, flour puff and hearts that go with it. */
export function baking(scene: HTMLElement, draw: (pose: Pose) => void) {
  const pose: Pose = {
    ...{ mom: 0, big: 0, small: 0, spoon: 0, ponytail: 0, bunch: 0, plait: 0 },
    ...{ laugh: 0, roll: 0, press: 0, lean: 0, blink: 0 },
  };
  const find = gsap.utils.selector(scene);
  const stars = find('.kitchen__star');
  const tl = gsap.timeline({ repeat: -1, paused: true, onUpdate: () => draw(pose) });
  const sway = (part: keyof Pose, from: number, to: number, times: number, at = 0) =>
    tl.fromTo(
      pose,
      { [part]: from },
      {
        [part]: to,
        duration: LOOP / times / 2,
        ease: 'sine.inOut',
        repeat: times * 2 - 1,
        yoyo: true,
        immediateRender: false,
      },
      at,
    );

  // The dough goes back and forth under the bigger girl's hands, and she leans into it
  sway('roll', -5, 6, 6);
  sway('lean', -1.6, 2.4, 6);
  sway('plait', 3.5, -3.5, 6);
  // Mom turns from one girl to the other, conducting with the spoon
  sway('mom', -3.4, 3, 2);
  sway('spoon', -2, 15, 8);
  sway('big', 2, -3.5, 3);
  sway('ponytail', -6, 7, 8);
  sway('bunch', -3, 3, 8);

  for (const at of [0.9, 4.3, 10.8]) {
    tl.to(pose, { blink: 1, duration: 0.07, repeat: 1, yoyo: true, repeatDelay: 0.05 }, at);
  }

  presses.forEach((at, i) => {
    // Up, down on the dough, and a proud nod
    tl.to(pose, { press: -4, small: -3, duration: 0.45, ease: 'sine.out' }, at - 0.6)
      .to(pose, { press: 2.6, small: 4, duration: 0.15, ease: 'power2.in' }, at - 0.15)
      .to(pose, { press: 0, duration: 0.5, ease: 'power2.out' }, at + 0.1)
      .to(pose, { small: 0, duration: 0.7, ease: 'sine.inOut' }, at + 0.15);
    tl.fromTo(
      find('.kitchen__puff i'),
      { scale: 0.2, x: 0, y: 0, autoAlpha: 0.95 },
      {
        ...{ scale: 1.5, autoAlpha: 0, duration: 0.8, ease: 'power2.out', immediateRender: false },
        x: (n: number) => (n - 2) * 22,
        y: (n: number) => -10 - (n % 2) * 14,
      },
      at,
    );
    // The star hops from the cutter to its place on the plate
    const star = stars[i];
    if (!star) return;
    const from = { x: -Number(star.dataset.x), y: -Number(star.dataset.y) };
    tl.set(star, { autoAlpha: 1 }, at)
      .fromTo(
        star,
        { xPercent: from.x, rotation: -200, scale: 0.6 },
        { xPercent: 0, rotation: 0, scale: 1, duration: 0.85, ease: 'none', immediateRender: false },
        at,
      )
      .fromTo(
        star,
        { yPercent: from.y },
        { yPercent: from.y - 190, duration: 0.36, ease: 'power2.out', immediateRender: false },
        at,
      )
      .to(star, { yPercent: 0, duration: 0.49, ease: 'power2.in' }, at + 0.36)
      .to(star, { scaleY: 0.8, scaleX: 1.12, duration: 0.08, repeat: 1, yoyo: true }, at + 0.85);
  });

  // The third star is worth a laugh
  tl.to(pose, { blink: 1, duration: 0.1 }, 9.1)
    .to(pose, { laugh: 3, duration: 0.14, ease: 'sine.inOut', repeat: 9, yoyo: true }, 9.1)
    .to(pose, { blink: 0, duration: 0.1 }, 10.5)
    .fromTo(
      find('.kitchen__heart'),
      { y: 0, scale: 0, autoAlpha: 1, rotation: -14 },
      {
        ...{ y: -70, scale: 1, rotation: 12, duration: 1.7, ease: 'power1.out', stagger: 0.22 },
        immediateRender: false,
      },
      9.1,
    )
    .to(find('.kitchen__heart'), { autoAlpha: 0, duration: 0.5, stagger: 0.22 }, 10.3);

  // Off to the oven, ready for the next round
  tl.to(stars, { autoAlpha: 0, scale: 0.4, duration: 0.3, stagger: 0.1, ease: 'power2.in' }, 11.35);
  tl.set({}, {}, LOOP);
  gsap.set(stars, { autoAlpha: 0 });
  return tl;
}
