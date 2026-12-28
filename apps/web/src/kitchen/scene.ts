import {
  AmbientLight,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gsap, scatter } from '../fx/gsap';
import type { Mood } from './face';
import { fuse } from './fuse';
import { add, bangle, makeBoy, makeGirl, makeMom, v, type Parts, type Person } from './people';
import { makeHearts, makeProps, makeRoom, makeSteam } from './room';

/** How much of the scene, top to bottom, the camera sees; the width follows the screen. */
const TALL = 8.05;
const FOCUS = v(0, 2.18, 0);
const DISTANCE = 19;
const TILT = 0.2;

/** One loop of the little story, in seconds. */
export const LOOP = 16;

export type Kitchen = {
  play(on: boolean): void;
  /** Draws the story at one moment, for the still picture and for tests. */
  seek(seconds: number): void;
  resize(): void;
  dispose(): void;
};

export async function openKitchen(canvas: HTMLCanvasElement): Promise<Kitchen> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/mom-kitchen.glb');
  // The jars and the notebook are lettered on canvases, which don't wait for a font by themselves
  await document.fonts?.load('italic 600 40px Fraunces').catch(() => undefined);
  gltf.scene.updateMatrixWorld(true);
  const parts: Parts = (name) => {
    let found: Mesh | undefined;
    gltf.scene.getObjectByName(name)?.traverse((o) => {
      if (o instanceof Mesh) found ??= o;
    });
    if (!found) throw new Error(`No part called ${name} in mom-kitchen.glb`);
    return { geometry: found.geometry as BufferGeometry, matrix: found.matrixWorld as Matrix4 };
  };

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  scene.environment = pmrem.fromScene(studio, 0.04).texture;
  scene.environmentIntensity = 0.42;
  studio.dispose();
  pmrem.dispose();

  // Morning, from the window side; a soft pink fill, and the oven's own glow
  scene.add(new AmbientLight('#fff6f0', 0.4), new HemisphereLight('#ffffff', '#f3c3b4', 0.95));
  const sun = new DirectionalLight('#fff5e8', 2.05);
  sun.position.set(-6, 11, 11);
  sun.target.position.set(0, 1, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -6, near: 2, far: 32 });
  scene.add(sun, sun.target);
  const rim = new DirectionalLight('#ffd3d8', 0.7);
  rim.position.set(7, 6, -3);
  const ovenLight = add(scene, new PointLight('#ff9d45', 5, 5, 1.6), 5.2, 0.8, 0.4);
  scene.add(rim);

  const root = new Group();
  scene.add(root);
  const room = makeRoom(parts, root);
  const props = makeProps(parts, root);
  makeSteam(room, root);
  const hearts = makeHearts(root);
  fuse(root, [
    ...room.sway.map((s) => s.object),
    room.kite,
    room.minute,
    room.cake,
    props.swirl,
    props.whisk,
    props.jar,
    props.berry,
    props.snack,
    ...props.drops,
    ...hearts,
  ]);

  const mom = makeMom(parts);
  const girl = makeGirl(parts);
  const boy = makeBoy(parts);
  /** Where each stands. The arms are kept in the person's own space, so a hop never drags a hand off the counter. */
  const stand = (person: Person, x: number, y: number, z: number, size: number) => {
    const place = add(root, new Group(), x, y, z);
    place.scale.setScalar(size);
    place.add(person.group, person.arms[0].group, person.arms[1].group);
    return place;
  };
  stand(mom, 0, 0, -0.05, 1);
  const girlAt = stand(girl, -2.5, 0, 0.05, 1);
  stand(boy, 2.62, -0.36, 0.05, 1);

  const [hug, stir] = mom.arms;
  for (const [i, c] of ['#f2c14e', '#c1272d', '#f2c14e'].entries()) {
    const b = add(hug.hand, bangle(c, 0.118), 0, 0.1 + i * 0.045, 0);
    b.rotation.x = Math.PI / 2;
  }
  const watch = add(stir.hand, bangle('#f2c14e', 0.116), 0, 0.1, 0);
  watch.rotation.x = Math.PI / 2;
  const [, shake] = girl.arms;
  const [, reach] = boy.arms;
  reach.hand.add(props.snack);
  props.snack.position.set(0, -0.42, 0.24).multiplyScalar(0.92);
  props.snack.rotation.x = Math.PI;

  /* The story ------------------------------------------------------------- */

  const whirl = { angle: 0, size: 1 };
  const jarHome = v(1.62, 1.42, 1.25);
  const reachHome = v(0.98, 0.72, 1.35);
  const jar = { ...jarHome, tip: 2.0 };
  const nib = reachHome.clone();
  /** His hand: 0 reaching down into the bowl, 1 up at his mouth. */
  const bite = { up: 0 };
  const hop = { mom: 0, girl: 0, boy: 0 };
  const swing = { a: 0 };

  const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'sine.inOut' } });
  const mood = (p: Person, at: number, to: Partial<Mood>, duration = 0.35) =>
    tl.to(p.face.mood, { ...to, duration }, at);
  const head = (p: Person, at: number, x: number, y: number, z: number, duration = 0.7) =>
    tl.to(p.head.rotation, { x, y, z, duration }, at);
  const blink = (p: Person, at: number, open: number) => {
    tl.to(p.face.mood, { open: 0, duration: 0.07 }, at).to(p.face.mood, { open, duration: 0.1 }, at + 0.1);
  };

  gsap.set(mom.head.rotation, { x: 0.16, y: -0.04, z: 0 });
  gsap.set(girl.head.rotation, { x: 0.02, y: 0.3, z: -0.04 });
  gsap.set(boy.head.rotation, { x: 0, y: -0.12, z: 0.03 });

  tl.to(whirl, { angle: Math.PI * 2 * 12, duration: LOOP, ease: 'none' }, 0);
  tl.to(whirl, { size: 0.5, duration: 0.8 }, 7.7).to(whirl, { size: 1, duration: 0.8 }, 11.6);
  tl.to(hop, { mom: 0.035, duration: LOOP / 16, repeat: 15, yoyo: true }, 0);

  // 1. Sprinkles
  head(mom, 0.4, 0.17, -0.2, 0.05, 1);
  mood(mom, 0.5, { lookX: -0.5 });
  mood(girl, 0.4, { mouth: 0.9 });
  tl.to(jar, { x: jarHome.x + 0.06, y: jarHome.y + 0.12, tip: 2.25, duration: 0.5 }, 0.5);
  tl.to(jar, { y: jarHome.y - 0.03, duration: 0.17, repeat: 15, yoyo: true }, 1);
  tl.to(jar, { x: jarHome.x, y: jarHome.y, tip: 2.0, duration: 0.7 }, 3.8);
  tl.to(hop, { girl: 0.06, duration: 0.17, repeat: 15, yoyo: true }, 1);
  props.drops.forEach((drop, i) => {
    const at = 1.15 + i * 0.115;
    const x = scatter(i, -0.72, -0.1, 1.7);
    const z = 1.62 + scatter(i, -0.3, 0.45, 2.9);
    tl.set(drop, { visible: true }, at);
    tl.fromTo(
      drop.position,
      { x: -0.56 + scatter(i, -0.05, 0.05, 2.3), y: 1.32, z: 1.42 },
      { x, y: 0.74, z, duration: 0.36, ease: 'power1.in' },
      at,
    );
    tl.fromTo(drop.rotation, { x: 0, z: 0 }, { x: Math.PI / 2, z: scatter(i, -6, 6, 3.3), duration: 0.36 }, at);
    tl.to(drop.position, { y: 0.6, duration: 0.5 }, at + 1.9);
    tl.set(drop, { visible: false }, at + 2.4);
  });
  blink(girl, 4.3, 1);

  // 2. The raid: a look at Mom, a slow hand, one strawberry gone
  mood(boy, 4.2, { lookX: -0.9, lookY: 0.3, brow: 0.9 });
  head(boy, 4.2, -0.06, -0.38, 0.05);
  mood(boy, 5.2, { lookX: 0.8, lookY: -0.6, brow: 0.2, smile: 1 });
  head(boy, 5.2, 0.2, 0.42, -0.05);
  tl.to(nib, { x: 1.24, y: 1.02, z: 1.66, duration: 0.85 }, 5.3);
  tl.set(props.berry, { visible: false }, 6.2).set(props.snack, { visible: true }, 6.2);
  mood(boy, 6.3, { lookX: -0.9, lookY: 0.2, mouth: 0.75, smile: 0.5 });
  head(boy, 6.3, 0.04, -0.1, 0.02);
  tl.to(nib, { x: 0.13, y: 1.33, z: 1.0, duration: 0.95 }, 6.35);
  tl.to(bite, { up: 1, duration: 0.8 }, 6.4).to(bite, { up: 0, duration: 0.8 }, 7.7);
  tl.set(props.snack, { visible: false }, 7.4);
  tl.to(boy.face.mood, { mouth: 0, blush: 1.7, duration: 0.15 }, 7.4);
  tl.to(boy.face.mood, { smile: 0.25, duration: 0.17, repeat: 9, yoyo: true }, 7.6);
  tl.to(nib, { ...reachHome, duration: 1 }, 7.6);

  // 3. Mom noticed. Of course she did
  mood(mom, 7.7, { open: 1, lookX: 0.85, lookY: -0.45, brow: 0.9 });
  head(mom, 7.7, 0.1, 0.42, -0.09);
  mood(girl, 8, { lookX: 0.95, lookY: 0 });
  head(girl, 8, 0, 0.5, -0.07);
  mood(mom, 9, { mouth: 0.75, smile: 1, brow: 0.4, blush: 1.4 });
  mood(mom, 9.5, { open: 0, laugh: 1 }, 0.12);
  hearts.forEach((heart, i) => {
    const at = 9.1 + i * 0.4;
    const x = 1.15 + i * 0.32;
    tl.set(heart, { visible: true }, at);
    tl.fromTo(
      heart.position,
      { x, y: 3.3, z: 0.6 },
      { x: x + (i % 2 ? 0.2 : -0.1), y: 4.75 - i * 0.2, duration: 2.1, ease: 'power1.out' },
      at,
    );
    tl.fromTo(heart.scale, { x: 0, y: 0, z: 0 }, { x: 1.15, y: 1.15, z: 1.15, duration: 0.6, ease: 'back.out(2)' }, at);
    tl.fromTo(heart.rotation, { y: -0.5 }, { y: 0.5, duration: 0.7, repeat: 2, yoyo: true }, at);
    tl.to(heart.scale, { x: 0, y: 0, z: 0, duration: 0.4 }, at + 1.75);
    tl.set(heart, { visible: false }, at + 2.2);
  });
  // The children giggle
  for (const [p, key, at] of [
    [girl, 'girl', 9.4],
    [boy, 'boy', 9.8],
  ] as const) {
    mood(p, at, { open: 0, laugh: 1, mouth: 0.9, smile: 1 }, 0.12);
    tl.to(hop, { [key]: 0.09, duration: 0.15, repeat: 9, yoyo: true }, at);
  }
  mood(girl, 11.2, { open: 1, laugh: 0 }, 0.12);
  mood(boy, 11.5, { open: 1, laugh: 0, blush: 1 }, 0.12);
  mood(mom, 11.1, { open: 1, laugh: 0, mouth: 0.3 }, 0.12);

  // 4. Back to work, everything where it started
  mood(mom, 12, { open: 0.76, lookX: 0, lookY: -0.55, smile: 1, mouth: 0, brow: 0.5, blush: 1 }, 0.5);
  head(mom, 12, 0.16, -0.04, 0, 1);
  mood(girl, 12.2, { lookX: 0.4, lookY: -0.2, mouth: 0.6 });
  head(girl, 12.2, 0.02, 0.3, -0.04);
  mood(boy, 12.4, { lookX: 0, lookY: 0, smile: 0.9, mouth: 0, brow: 0 });
  head(boy, 12.4, 0, -0.12, 0.03);
  blink(girl, 13.4, 1);
  blink(boy, 14, 1);
  blink(boy, 2.4, 1);
  tl.set(props.berry, { visible: true }, 14.2);
  tl.fromTo(
    props.berry.scale,
    { x: 0, y: 0, z: 0 },
    { x: 1.18, y: 1.18, z: 1.18, duration: 0.5, ease: 'back.out(2)', immediateRender: false },
    14.2,
  );
  tl.to(swing, { a: Math.PI * 2 * 11, duration: LOOP, ease: 'none' }, 0);
  tl.set({}, {}, LOOP);

  /* Drawing ------------------------------------------------------------------ */

  const camera = new PerspectiveCamera(30, 2, 1, 60);
  camera.position.set(0, FOCUS.y + Math.sin(TILT) * DISTANCE, Math.cos(TILT) * DISTANCE);
  camera.lookAt(FOCUS);
  camera.fov = (Math.atan(TALL / 2 / DISTANCE) * 360) / Math.PI;

  const UP = v(0, 1, 0);
  const axis = new Vector3();
  const tip = new Vector3();
  const held = new Vector3();
  const tilt = new Vector3();

  function pose(clock: number) {
    const cos = Math.cos(whirl.angle) * whirl.size;
    const sin = Math.sin(whirl.angle) * whirl.size;
    tip.set(0.2 + cos * 0.42, 0.52, 1.66 + sin * 0.3);
    held.set(0.44 + cos * 0.13, 1.86, 1.42 + sin * 0.1);
    axis.subVectors(held, tip).normalize();
    props.whisk.position.copy(tip);
    props.whisk.quaternion.setFromUnitVectors(UP, axis);
    props.swirl.rotation.y = -whirl.angle / 4;
    // Her hand closes round the handle, whichever way it leans
    stir.target.copy(held).sub(MOM_AT);
    tilt.set(-0.62, 0, 1).addScaledVector(axis, -axis.dot(tilt.set(-0.62, 0, 1)));
    stir.pose({ fingers: tilt.clone(), palm: tilt.clone().cross(axis) });
    stir.update(hop.mom);
    hug.update(hop.mom);

    shake.target.set(jar.x, jar.y, jar.z);
    axis.set(Math.sin(jar.tip), Math.cos(jar.tip), 0.12).normalize();
    props.jar.position.copy(shake.target).add(girlAt.position);
    props.jar.quaternion.setFromUnitVectors(UP, axis);
    tilt.set(0.25, 0.1, 1);
    tilt.addScaledVector(axis, -axis.dot(tilt));
    shake.pose({ fingers: tilt.clone(), palm: tilt.clone().cross(axis) });
    shake.update(hop.girl);
    girl.arms[0].update(hop.girl);

    reach.target.copy(nib);
    reach.pose({
      fingers: tilt.set(0.1, -0.75, 0.7).lerp(AT_MOUTH.fingers, bite.up).clone(),
      palm: tilt.set(-0.3, -0.7, -0.7).lerp(AT_MOUTH.palm, bite.up).clone(),
    });
    reach.update(hop.boy);
    boy.arms[0].update(hop.boy);

    mom.group.position.y = hop.mom;
    girl.group.position.y = hop.girl;
    boy.group.position.y = hop.boy;
    const s = Math.sin(swing.a);
    mom.hair[0]!.rotation.z = 0.1 + s * 0.025 - mom.head.rotation.z * 0.6;
    girl.hair.forEach((plait, i) => {
      plait.rotation.z = (i ? 0.2 : -0.2) + s * 0.05 + hop.girl * (i ? 2.4 : -2.4) - girl.head.rotation.z;
    });
    for (const p of [mom, girl, boy]) p.face.update();

    for (const { object, axis: a, by, speed, at, rest } of room.sway)
      object.rotation[a] = rest + Math.sin(clock * speed + at) * by;
    for (const { bulb, glow, at } of room.bulbs) {
      const k = 0.72 + 0.28 * Math.sin(clock * 1.8 + at);
      bulb.emissiveIntensity = k * 1.1;
      glow.opacity = k * 0.75;
    }
    for (const { sprite, x, y, at, size } of room.steam) {
      const t = (clock * 0.28 + at) % 1;
      sprite.position.set(x + Math.sin(t * 7 + at * 9) * 0.07 * (0.5 + t), y + t * size * 3, sprite.position.z);
      sprite.scale.setScalar(size * (0.55 + t));
      sprite.material.opacity = Math.sin(t * Math.PI) * 0.42;
    }
    room.kite.position.set(0.45 + Math.sin(clock * 0.6) * 0.22, 0.72 + Math.sin(clock * 0.9) * 0.1, 0.09);
    room.kite.rotation.z = Math.sin(clock * 0.8) * 0.2;
    room.minute.rotation.z = -clock * 0.105;
    room.cake.scale.y =
      0.85 +
      0.2 * Math.sin(Math.min((clock % LOOP) / 10, 1) * Math.PI * 0.5) * Math.min((LOOP - (clock % LOOP)) / 2, 1);
    const fire = 0.88 + 0.12 * Math.sin(clock * 2.3);
    room.oven.emissiveIntensity = fire;
    ovenLight.intensity = 5 * fire;
  }

  let clock = 0;
  const draw = () => {
    pose(clock);
    renderer.render(scene, camera);
  };
  let playing = false;
  const frame = (_: number, delta: number) => {
    // A long gap (another tab, a stall) must not make the story jump
    clock += Math.min(delta / 1000, 0.1);
    tl.time(clock % LOOP);
    draw();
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
      draw();
    },
    resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      // Sharp enough for the painted faces, without asking a phone for three times the pixels
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 700 ? 2 : 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    },
    dispose() {
      kitchen.play(false);
      tl.kill();
      scene.traverse((o) => {
        const { geometry, material } = o as Mesh;
        geometry?.dispose();
        for (const m of [material ?? []].flat()) {
          for (const value of Object.values(m))
            (value as { isTexture?: boolean } | null)?.isTexture && (value as { dispose(): void }).dispose();
          m.dispose();
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
  kitchen.resize();
  return kitchen;
}

const MOM_AT = v(0, 0, -0.05);
const AT_MOUTH = { fingers: v(-0.45, 1, 0.1), palm: v(-1, -0.4, 0.1) };
