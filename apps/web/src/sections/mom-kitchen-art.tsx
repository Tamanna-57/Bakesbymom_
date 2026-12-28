/**
 * The people and things in Mom's kitchen (mom-kitchen.tsx), drawn by hand for this site: Mom at her bowl, her
 * daughter with the sprinkles and her son after the strawberries. Everything that moves carries a `data-k` name,
 * which the timeline looks up. All coordinates share one 1600-wide picture.
 */
import type { ReactNode } from 'react';

export type Point = { x: number; y: number };

const C = {
  hair: '#3d251b',
  hairLight: '#5e3b2b',
  skin: '#d99a70',
  skinShade: '#c07f57',
  skinKid: '#e0a67d',
  blush: '#d9695f',
  line: '#4a2a1b',
  cream: '#fffaf0',
  pink: '#f2b8bf',
  pinkDeep: '#e294a0',
  blue: '#b5cfe6',
  blueDeep: '#8fb2d1',
  cherry: '#c1272d',
  wood: '#c98f5c',
  woodDeep: '#a66f42',
  steel: '#cfd4d8',
  gold: '#e0a83c',
};

/* Arms ------------------------------------------------------------------- */

export type ArmName = 'momHug' | 'momStir' | 'girlRest' | 'girlShake' | 'boyRest' | 'boyReach';

type ArmSpec = {
  shoulder: Point;
  /** Upper arm and forearm lengths. */
  bones: [number, number];
  /** Which way the elbow points: 1 or -1. */
  bend: 1 | -1;
  /** Where the hand is in the still picture. */
  hand: Point;
};

export const ARMS: Record<ArmName, ArmSpec> = {
  momHug: { shoulder: { x: 706, y: 506 }, bones: [122, 112], bend: 1, hand: { x: 688, y: 716 } },
  momStir: { shoulder: { x: 876, y: 506 }, bones: [112, 104], bend: -1, hand: { x: 836, y: 584 } },
  girlRest: { shoulder: { x: 470, y: 622 }, bones: [62, 62], bend: 1, hand: { x: 456, y: 722 } },
  girlShake: { shoulder: { x: 562, y: 622 }, bones: [74, 74], bend: -1, hand: { x: 684, y: 574 } },
  boyRest: { shoulder: { x: 1046, y: 662 }, bones: [46, 46], bend: 1, hand: { x: 1022, y: 728 } },
  boyReach: { shoulder: { x: 1126, y: 662 }, bones: [58, 58], bend: -1, hand: { x: 1178, y: 716 } },
};

/** The two halves of an arm whose hand is at `hand`, as path data (a two-bone reach). */
export function armPaths(name: ArmName, hand: Point) {
  const { shoulder: s, bones, bend } = ARMS[name];
  const [a, b] = bones;
  const dx = hand.x - s.x;
  const dy = hand.y - s.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(a - b) + 1), a + b - 0.5);
  const turn = Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const angle = Math.atan2(dy, dx) + turn * bend;
  const ex = s.x + a * Math.cos(angle);
  const ey = s.y + a * Math.sin(angle);
  // The sleeve runs a little past the elbow, so a rolled cuff sits on the forearm
  const cx = ex + (hand.x - ex) * 0.24;
  const cy = ey + (hand.y - ey) * 0.24;
  const f = (n: number) => n.toFixed(1);
  return {
    sleeve: `M${f(s.x)} ${f(s.y)}L${f(ex)} ${f(ey)}L${f(cx)} ${f(cy)}`,
    forearm: `M${f(ex)} ${f(ey)}L${f(hand.x)} ${f(hand.y)}`,
    cuff: `M${f(cx)} ${f(cy)}L${f(ex + (hand.x - ex) * 0.32)} ${f(ey + (hand.y - ey) * 0.32)}`,
    /** The way the forearm points, in degrees. */
    turn: (Math.atan2(hand.y - ey, hand.x - ex) * 180) / Math.PI,
  };
}

function Arm({
  name,
  sleeve,
  cuff,
  skin,
  width,
  children,
}: {
  name: ArmName;
  sleeve: string;
  cuff: string;
  skin: string;
  width: [number, number];
  children?: ReactNode;
}) {
  const { hand } = ARMS[name];
  const paths = armPaths(name, hand);
  return (
    <g data-arm={name} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path data-part="forearm" d={paths.forearm} stroke={skin} strokeWidth={width[1]} />
      <path data-part="sleeve" d={paths.sleeve} stroke={sleeve} strokeWidth={width[0]} />
      <path data-part="cuff" d={paths.cuff} stroke={cuff} strokeWidth={width[0] + 3} strokeLinecap="butt" />
      <g data-part="hand" transform={`translate(${hand.x} ${hand.y})`}>
        {children}
      </g>
    </g>
  );
}

/** A small closed hand, its fingers pointing down. */
function Fist({ skin, size = 1 }: { skin: string; size?: number }) {
  return (
    <g transform={`scale(${size})`}>
      <path
        d="M-19-10C-20-22 18-24 21-10C24 4 20 19 6 20C-8 22-18 12-19-10Z"
        fill={skin}
        stroke={C.skinShade}
        strokeWidth="1.6"
      />
      <path d="M-8 3v13M1 4v14M10 3v12" stroke={C.skinShade} strokeWidth="2" />
    </g>
  );
}

/* Faces ------------------------------------------------------------------ */

/** Two eyes that can be looking (dots) or lowered (lashes). `look` moves the dots; the timeline swaps the two. */
function Eyes({ who, gap, size, lowered = false }: { who: string; gap: number; size: number; lowered?: boolean }) {
  return (
    <g>
      <g data-k={`${who}-open`} opacity={lowered ? 0 : 1}>
        <g data-k={`${who}-look`}>
          {[-gap, gap].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <g data-k={`${who}-lid`}>
                <ellipse rx={size} ry={size * 1.25} fill={C.line} />
                <circle cx={size * 0.35} cy={-size * 0.45} r={size * 0.34} fill="#fff" />
              </g>
            </g>
          ))}
        </g>
      </g>
      <g
        data-k={`${who}-low`}
        opacity={lowered ? 1 : 0}
        fill="none"
        stroke={C.line}
        strokeWidth={size * 0.5}
        strokeLinecap="round"
      >
        {[-1, 1].map((side) => (
          <path
            key={side}
            transform={`translate(${side * gap} 0) scale(${side} 1)`}
            d={`M${-size * 1.5}-1Q0 ${size * 1.5} ${size * 1.5}-1M${size * 1.4} 0l${size * 0.7} ${size * 0.45}M${size * 0.7} ${size * 0.5}l${size * 0.5} ${size * 0.7}`}
          />
        ))}
      </g>
    </g>
  );
}

function MomHead() {
  return (
    <g data-k="mom-head">
      {/* The loose bun, and the hair behind the neck */}
      <g transform="translate(790 352)">
        <path d="M-20-104C-34-150 4-176 40-162C76-148 74-104 42-92Z" fill={C.hair} />
        <path
          d="M-6-118C6-150 40-152 52-128M4-106C20-130 38-130 44-112M-8-134C8-162 48-160 60-134"
          fill="none"
          stroke={C.hairLight}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M-10-104C8-96 28-94 46-98" stroke={C.cherry} strokeWidth="10" strokeLinecap="round" fill="none" />
        <path
          d="M-88-10C-96-86-50-116 0-116C50-116 96-86 88-10C88 34 70 62 54 74H-54C-70 62-88 34-88-10Z"
          fill={C.hair}
        />
        <ellipse cx="-73" cy="16" rx="12" ry="17" fill={C.skinShade} />
        <ellipse cx="73" cy="16" rx="12" ry="17" fill={C.skinShade} />
        <path
          d="M-72-20C-75 34-52 86 0 88C52 86 75 34 72-20C70-70 40-92 0-92C-40-92-70-70-72-20Z"
          fill="url(#k-face)"
        />
        {/* Cheeks, and the lines a lifetime of smiling leaves */}
        <g data-k="mom-cheeks" fill={C.blush} opacity="0.42">
          <ellipse cx="-45" cy="42" rx="17" ry="12" />
          <ellipse cx="45" cy="42" rx="17" ry="12" />
        </g>
        <path
          d="M-33 42Q-39 50-35 60M33 42Q39 50 35 60M-60 4l-7-4M-60 11l-8 1M60 4l7-4M60 11l8 1"
          fill="none"
          stroke={C.skinShade}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g transform="translate(0 10)">
          <Eyes who="mom" gap={31} size={7.5} lowered />
        </g>
        <g data-k="mom-brows" fill="none" stroke={C.hair} strokeWidth="4.5" strokeLinecap="round">
          <path d="M-46-24Q-32-33-17-26" />
          <path d="M46-24Q32-33 17-26" />
        </g>
        <circle cy="-30" r="4.6" fill={C.cherry} />
        <path d="M-3 24Q-9 35 2 36" fill="none" stroke={C.skinShade} strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M-23 52Q0 75 23 52Q0 61-23 52Z"
          fill="#a83a35"
          stroke="#a83a35"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Her thin gold glasses */}
        <g fill="rgb(255 255 255 / 0.14)" stroke="#a8742d" strokeWidth="3">
          <circle cx="-31" cy="10" r="24" />
          <circle cx="31" cy="10" r="24" />
          <path d="M-7 7Q0 2 7 7M-55 6L-72 1M55 6L72 1" fill="none" />
        </g>
        {/* A side parting, a few silver strands and one that always comes loose */}
        <path
          d="M-82 22C-98-66-58-116 0-116C58-116 98-66 82 22C79-12 70-40 44-56C20-70-6-76-20-86C-28-54-60-46-70-8C-73 4-78 12-82 22Z"
          fill={C.hair}
        />
        <g fill="none" strokeLinecap="round" strokeWidth="2.6">
          <path
            d="M-22-94C4-88 44-78 66-36M-10-104C24-100 62-78 76-30M-30-94C-46-70-68-58-76-20"
            stroke={C.hairLight}
          />
          <path d="M-18-90C14-78 50-68 70-22M-28-86C-37-66-58-54-70-18" stroke="#a99b91" strokeWidth="2" />
          <path d="M-74 0C-92 28-72 42-80 66" stroke={C.hair} strokeWidth="4" />
        </g>
        <g fill={C.gold}>
          <circle cx="-75" cy="35" r="4.5" />
          <path d="M-81 40h12l-3 10h-6z" />
          <circle cx="75" cy="35" r="4.5" />
          <path d="M69 40h12l-3 10h-6z" />
        </g>
      </g>
    </g>
  );
}

export function MomBody() {
  return (
    <g data-k="mom">
      <path d="M757 412h66v50c0 24-66 24-66 0z" fill={C.skinShade} />
      {/* The kurta, block printed with little cherries-red buds */}
      <path
        d="M752 452C712 462 684 476 678 520L668 760H912L904 520C898 476 870 462 828 452C818 476 762 476 752 452Z"
        fill={C.blue}
      />
      <path
        d="M752 452C712 462 684 476 678 520L668 760H912L904 520C898 476 870 462 828 452C818 476 762 476 752 452Z"
        fill="url(#k-buds)"
      />
      <path d="M752 452C762 480 818 480 828 452" fill="none" stroke={C.cream} strokeWidth="6" strokeLinecap="round" />
      {/* The apron */}
      <path d="M742 460L734 546M838 460L846 546" stroke={C.pinkDeep} strokeWidth="13" strokeLinecap="round" />
      <path d="M728 540Q790 556 852 540L858 620L884 760H696L722 620Z" fill={C.pink} />
      <path d="M728 540Q790 556 852 540" fill="none" stroke={C.cream} strokeWidth="6" strokeLinecap="round" />
      <path
        d="M790 612C770 598 762 588 762 577C762 562 782 560 790 573C798 560 818 562 818 577C818 588 810 598 790 612Z"
        fill={C.cherry}
      />
      <path d="M852 540L858 620L884 760H850C846 680 846 600 836 544Z" fill="url(#k-grain)" opacity="0.6" />
      <MomHead />
    </g>
  );
}

export function MomArms() {
  return (
    <>
      <Arm name="momHug" sleeve={C.blue} cuff={C.cream} skin={C.skin} width={[50, 29]}>
        <path
          d="M-15-16C-20 2-14 20 0 26C16 30 32 24 37 15C40 7 30 5 22 8C27 2 25-6 15-15Z"
          fill={C.skin}
          stroke={C.skinShade}
          strokeWidth="1.6"
        />
        <path d="M8 15Q20 19 32 16M10 8Q18 12 26 9" stroke={C.skinShade} strokeWidth="2" />
        <Bangles x={-1} y={-24} turn={8} />
      </Arm>
      <Arm name="momStir" sleeve={C.blue} cuff={C.cream} skin={C.skin} width={[50, 29]}>
        <Fist skin={C.skin} />
        <Bangles x={24} y={-5} turn={86} />
      </Arm>
    </>
  );
}

function Bangles({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} strokeWidth="4" fill="none">
      <path d="M-16 0Q0 6 16 0" stroke={C.gold} />
      <path d="M-16-7Q0-1 16-7" stroke={C.cherry} />
      <path d="M-16-14Q0-8 16-14" stroke={C.gold} />
    </g>
  );
}

/* The children ------------------------------------------------------------ */

function Ribbon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={C.cherry}>
      <path d="M0 0C-12-16-28-14-26-1C-26 12-12 12 0 0C12-16 28-14 26-1C26 12 12 12 0 0Z" />
      <path d="M-3 2L-12 24L-3 20L0 6L4 20L13 23L3 2Z" />
      <circle r="6" fill="#9d1c22" />
    </g>
  );
}

function Braid({ x, name }: { x: number; name: string }) {
  return (
    <g data-k={name} transform={`translate(${x} 540)`}>
      <g>
        {[0, 22, 43, 62].map((y, i) => (
          <g key={y}>
            <ellipse cy={y} rx={17 - i * 1.5} ry="15" fill={C.hair} />
            <path d={`M-11 ${y - 4}Q0 ${y + 9} 11 ${y - 4}`} stroke={C.hairLight} strokeWidth="2.4" fill="none" />
          </g>
        ))}
        <path d="M-9 76Q0 104 9 76Z" fill={C.hair} />
        <Ribbon x={0} y={76} />
      </g>
    </g>
  );
}

export function Girl() {
  return (
    <g data-k="girl">
      <path d="M496 560h40v44h-40z" fill={C.skinShade} />
      {/* A cream pinafore over a cherry tee */}
      <path
        d="M494 592C462 598 450 612 446 640L436 770H596L586 640C582 612 570 598 538 592Q516 612 494 592Z"
        fill={C.cherry}
      />
      <path d="M476 646Q516 658 556 646L572 770H460Z" fill={C.cream} />
      <path d="M488 598L482 650M544 598L550 650" stroke={C.cream} strokeWidth="13" strokeLinecap="round" />
      <path d="M476 646Q516 658 556 646L572 770H460Z" fill="url(#k-gingham)" opacity="0.5" />
      <g data-k="girl-head">
        <path
          d="M442 508C432 430 470 402 516 402C562 402 600 430 590 508C590 548 566 566 516 566C466 566 442 548 442 508Z"
          fill={C.hair}
        />
        <Braid x={444} name="girl-braid-a" />
        <Braid x={588} name="girl-braid-b" />
        <g transform="translate(516 496)">
          <circle cx="-68" cy="14" r="11" fill={C.skinShade} />
          <circle cx="68" cy="14" r="11" fill={C.skinShade} />
          <path
            d="M-67-6C-70 42-44 76 0 76C44 76 70 42 67-6C64-52 38-70 0-70C-38-70-64-52-67-6Z"
            fill="url(#k-face-kid)"
          />
          <g fill={C.blush} opacity="0.5">
            <ellipse cx="-43" cy="34" rx="15" ry="11" />
            <ellipse cx="45" cy="34" rx="15" ry="11" />
          </g>
          <g transform="translate(3 13)">
            <Eyes who="girl" gap={27} size={7.5} />
          </g>
          <path
            d="M-34-12Q-24-18-15-13M21-13Q30-18 40-12"
            stroke={C.hair}
            strokeWidth="3.6"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M1 26Q6 31 10 26" stroke={C.skinShade} strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* Flour on her nose */}
          <path d="M-6 20C-4 14 14 13 17 20C19 26-5 27-6 20Z" fill="#fff" opacity="0.92" />
          <path d="M-13 40Q5 48 23 40Q20 62 5 62Q-10 62-13 40Z" fill="#8e2b2a" />
          <path d="M-8 43Q5 48 18 43L16 48Q5 52-6 48Z" fill="#fff" />
          <path
            d="M-74 14C-84-62-46-94 0-94C46-94 84-62 74 14C70-8 64-22 54-32C36-24 14-22 2-28C-18-20-42-22-54-30C-64-20-70-6-74 14Z"
            fill={C.hair}
          />
          <path
            d="M0-92C-4-70-2-48 2-30M-10-88C-30-74-42-54-46-32M12-88C32-74 42-56 46-34M-24-82C-50-66-62-40-66-16M26-82C50-66 62-42 66-18"
            stroke={C.hairLight}
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      </g>
    </g>
  );
}

export function GirlArms() {
  return (
    <>
      <Arm name="girlRest" sleeve={C.cherry} cuff={C.cream} skin={C.skinKid} width={[36, 22]}>
        <path
          d="M-13-8C-17 5-13 15 2 16C19 18 28 12 26 5C22-3 12-9 5-10Z"
          fill={C.skinKid}
          stroke={C.skinShade}
          strokeWidth="1.5"
        />
        <path d="M8 13l3-7M16 13l2-6" stroke={C.skinShade} strokeWidth="1.8" />
      </Arm>
      <Arm name="girlShake" sleeve={C.cherry} cuff={C.cream} skin={C.skinKid} width={[36, 22]}>
        {/* The sprinkle jar, tipped over the bowl */}
        <g data-k="jar" transform="rotate(118)">
          <path
            d="M-15-30H15Q19-30 19-24V22Q19 30 11 30H-11Q-19 30-19 22V-24Q-19-30-15-30Z"
            fill="#fff"
            opacity="0.88"
          />
          <g strokeWidth="4.6" strokeLinecap="round">
            <path d="M-11-14l5 4M9-3l-5 4M-9 10l6-1" stroke="#ea8d9c" />
            <path d="M3-17l5 4M-10 0l5 2M6 15l5-3" stroke="#7fabd3" />
            <path d="M-2-8l4 4M1 8l5 3M-10 19l5 2" stroke="#e8b83f" />
          </g>
          <path d="M-17-42H17V-29H-17Z" fill={C.cherry} />
        </g>
        <path
          d="M-14-13C-2-20 15-16 17-4C19 8 8 17-4 15C-16 13-21-3-14-13Z"
          fill={C.skinKid}
          stroke={C.skinShade}
          strokeWidth="1.5"
        />
        <path d="M2-9Q12-7 14-2M1 0Q10 2 12 6" stroke={C.skinShade} strokeWidth="1.8" />
      </Arm>
    </>
  );
}

export function Boy() {
  return (
    <g data-k="boy">
      <path d="M1068 612h36v34h-36z" fill={C.skinShade} />
      <path
        d="M1066 634C1040 638 1026 650 1022 672L1014 780H1158L1150 672C1146 650 1132 638 1106 634Q1086 650 1066 634Z"
        fill={C.cream}
      />
      <path
        d="M1066 634C1040 638 1026 650 1022 672L1014 780H1158L1150 672C1146 650 1132 638 1106 634Q1086 650 1066 634Z"
        fill="url(#k-stripes)"
      />
      <g data-k="boy-head">
        <g transform="translate(1086 554)">
          <circle cx="-67" cy="12" r="12" fill={C.skinShade} />
          <circle cx="67" cy="12" r="12" fill={C.skinShade} />
          <path
            d="M-66-8C-70 42-42 72 0 72C42 72 70 42 66-8C62-54 36-70 0-70C-36-70-62-54-66-8Z"
            fill="url(#k-face-kid)"
          />
          <g fill={C.blush} opacity="0.5" data-k="boy-cheeks">
            <ellipse cx="-43" cy="32" rx="16" ry="12" />
            <ellipse cx="43" cy="32" rx="16" ry="12" />
          </g>
          <g transform="translate(0 11)">
            <Eyes who="boy" gap={27} size={7.5} />
          </g>
          <g data-k="boy-brows" stroke={C.hair} strokeWidth="3.8" fill="none" strokeLinecap="round">
            <path d="M-37-12Q-27-19-18-13M18-13Q27-19 37-12" />
          </g>
          <path d="M-5 23Q0 29 5 23" stroke={C.skinShade} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path
            data-k="boy-smile"
            d="M-14 40Q2 54 17 38"
            stroke="#8e2b2a"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <ellipse data-k="boy-mouth" cy="43" rx="10" ry="9" fill="#8e2b2a" opacity="0" />
          <path
            d="M-73 8C-84-20-82-46-66-62C-72-68-74-76-72-84C-60-78-54-80-46-84C-44-94-38-100-28-104C-26-96-20-94-10-95C-4-104 8-108 20-106C16-100 18-94 26-91C40-94 52-90 60-80C52-78 54-72 62-66C80-48 84-18 73 8C70-8 66-20 58-32C46-24 38-32 32-40C20-26 2-28-6-40C-14-28-34-24-44-36C-54-26-68-14-73 8Z"
            fill={C.hair}
          />
          <path
            d="M-56-66C-60-54-62-46-60-34M-30-84C-38-70-40-60-38-48M0-86C-4-72-2-62 0-50M28-80C32-68 32-60 28-50M52-64C60-52 62-44 60-34"
            stroke={C.hairLight}
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      </g>
    </g>
  );
}

export function Strawberry({ x, y, turn = 0, size = 1 }: { x: number; y: number; turn?: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d="M0 21C-14 13-20-1-16-10C-11-19 11-19 16-10C20-1 14 13 0 21Z" fill="#d4343a" />
      <path d="M-8-4v3M0-7v3M8-4v3M-5 5v3M5 5v3M0 12v2" stroke="#f7d58c" strokeWidth="2" strokeLinecap="round" />
      <path d="M0-12C-5-10-13-9-16-13C-10-18-5-17-2-16L1-23L4-16C8-18 13-17 16-13C12-9 5-10 0-12Z" fill="#6d8f4e" />
    </g>
  );
}

export function BoyArms() {
  return (
    <>
      <Arm name="boyRest" sleeve={C.cream} cuff={C.cherry} skin={C.skinKid} width={[34, 21]}>
        <path
          d="M-12-8C-17 4-13 14 2 15C18 16 26 11 24 4C21-3 12-9 5-10Z"
          fill={C.skinKid}
          stroke={C.skinShade}
          strokeWidth="1.5"
        />
        <path d="M7 12l3-7M15 12l2-6" stroke={C.skinShade} strokeWidth="1.8" />
      </Arm>
      <Arm name="boyReach" sleeve={C.cream} cuff={C.cherry} skin={C.skinKid} width={[34, 21]}>
        <g data-k="snack" opacity="0">
          <Strawberry x={0} y={12} size={1.1} />
        </g>
        <path
          d="M-13-10C-4-17 12-14 15-3C17 8 8 14-3 13C-14 11-19-2-13-10Z"
          fill={C.skinKid}
          stroke={C.skinShade}
          strokeWidth="1.5"
        />
        <path d="M-4 4v8M4 4v8" stroke={C.skinShade} strokeWidth="1.8" />
      </Arm>
    </>
  );
}

export { C as kitchenColors };
