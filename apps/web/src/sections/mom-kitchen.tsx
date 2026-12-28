/**
 * "Fresh from Mom's oven", as a living picture: Mom stirs her batter at the counter, her daughter shakes in the
 * sprinkles and her son helps himself to a strawberry, which Mom sees and lets go. The cakes sit below in the
 * counter's glass case with their letters. The still picture is complete on its own; the timeline here only adds
 * life, stops while the band is off the screen, and never runs for visitors who ask for reduced motion.
 */
import { useEffect, useRef, useState } from 'react';
import { gsap, scatter, useFx } from '../fx/gsap';
import {
  ARMS,
  armPaths,
  Boy,
  BoyArms,
  Girl,
  GirlArms,
  kitchenColors as C,
  MomArms,
  MomBody,
  Strawberry,
  type ArmName,
} from './mom-kitchen-art';
import './mom-kitchen.css';

const VIEW = '0 76 1600 800';

/* The room ----------------------------------------------------------------- */

/** Fills shared by the layers (ids are looked up across the whole page). */
function Defs() {
  return (
    <defs>
      <radialGradient id="k-face" cx="0.45" cy="0.45" r="0.62">
        <stop offset="0" stopColor="#e6ad84" />
        <stop offset="0.75" stopColor={C.skin} />
        <stop offset="1" stopColor="#ca8a61" />
      </radialGradient>
      <radialGradient id="k-face-kid" cx="0.45" cy="0.45" r="0.62">
        <stop offset="0" stopColor="#edba94" />
        <stop offset="0.75" stopColor={C.skinKid} />
        <stop offset="1" stopColor="#d1936a" />
      </radialGradient>
      <linearGradient id="k-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#bcd8ee" />
        <stop offset="1" stopColor="#fdeccb" />
      </linearGradient>
      <linearGradient id="k-beam" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff1c4" stopOpacity="0.6" />
        <stop offset="1" stopColor="#fff1c4" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="k-fire">
        <stop offset="0" stopColor="#ffd98a" />
        <stop offset="0.6" stopColor="#f3a24c" />
        <stop offset="1" stopColor="#a4512a" />
      </radialGradient>
      <radialGradient id="k-glow">
        <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.7" />
        <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="k-steel" x1="0" x2="1">
        <stop offset="0" stopColor="#a9b0b6" />
        <stop offset="0.35" stopColor="#f3f5f6" />
        <stop offset="1" stopColor="#9aa2a9" />
      </linearGradient>
      <linearGradient id="k-counter" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d9a472" />
        <stop offset="1" stopColor="#c48a57" />
      </linearGradient>
      <pattern id="k-tiles" width="76" height="76" patternUnits="userSpaceOnUse">
        <rect width="76" height="76" fill="#fbf2e2" />
        <path d="M0 0H76M0 0V76" stroke="#e8d6bd" strokeWidth="4" />
        <path d="M38 30c4-7 12-3 8 4-2 3-8 8-8 8s-6-5-8-8c-4-7 4-11 8-4z" fill="#f1cfd0" />
      </pattern>
      <pattern id="k-buds" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
        <circle cx="9" cy="9" r="3.2" fill="#c1272d" opacity="0.75" />
        <path d="M9 12q-1 6-5 8M9 12q3 4 7 5" stroke="#6f8f59" strokeWidth="1.6" fill="none" />
        <circle cx="27" cy="26" r="2.4" fill="#fffaf0" />
      </pattern>
      <pattern id="k-stripes" width="20" height="24" patternUnits="userSpaceOnUse">
        <rect width="20" height="10" fill="#c1272d" opacity="0.85" />
      </pattern>
      <pattern id="k-gingham" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M0 0H12V24H0Z M0 0H24V12H0Z" fill="#e88d98" opacity="0.55" />
      </pattern>
      {/* Dry-brush specks, for the painted look in the shadows */}
      <pattern id="k-grain" width="170" height="170" patternUnits="userSpaceOnUse">
        {Array.from({ length: 420 }, (_, i) => (
          <circle
            key={i}
            cx={scatter(i, 2, 168, 1.3).toFixed(1)}
            cy={scatter(i, 2, 168, 2.7).toFixed(1)}
            r={scatter(i, 0.5, 1.9, 3.1).toFixed(1)}
            fill="#6a3a22"
            opacity="0.32"
          />
        ))}
      </pattern>
    </defs>
  );
}

const LIGHTS = Array.from({ length: 19 }, (_, i) => {
  const x = -100 + i * 100;
  // Three swags, hung from the wall at every sixth bulb
  const t = (i % 6) / 6;
  return { x, y: 104 + Math.sin(t * Math.PI) * 46 };
});

function Jar({ x, label, fill, level }: { x: number; label: string; fill: string; level: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="-36" y="-88" width="72" height="88" rx="13" fill="#fff" opacity="0.75" />
      <path d={`M-31 ${-level}Q0 ${-level - 9} 31 ${-level}V-13Q31-5 23-5H-23Q-31-5-31-13Z`} fill={fill} />
      <rect x="-38" y="-103" width="76" height="19" rx="6" fill={C.wood} />
      <rect x="-30" y="-52" width="60" height="28" rx="5" fill={C.cream} />
      <text y="-32" textAnchor="middle" className="kitchen__label">
        {label}
      </text>
    </g>
  );
}

function Room() {
  return (
    <svg className="kitchen__layer" viewBox={VIEW} aria-hidden="true">
      <Defs />
      {/* Heart tiles under a wooden rail */}
      <rect x="-2000" y="428" width="5600" height="300" fill="url(#k-tiles)" />
      <rect x="-2000" y="416" width="5600" height="14" fill={C.wood} />
      <rect x="-2000" y="428" width="5600" height="7" fill="#6a3a22" opacity="0.12" />

      {/* Fairy lights */}
      <path
        d={LIGHTS.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y.toFixed(0)}`).join('')}
        fill="none"
        stroke="#8a5a3c"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {LIGHTS.map((p, i) => (
        <g key={p.x} className="kitchen__bulb" style={{ animationDelay: `${(i % 5) * -0.7}s` }}>
          <circle cx={p.x} cy={p.y + 13} r="24" fill="url(#k-glow)" />
          <circle cx={p.x} cy={p.y + 12} r="8" fill="#ffe3a1" stroke="#e0a83c" strokeWidth="2" />
        </g>
      ))}

      {/* The window: a neem tree, rooftops and somebody's kite */}
      <g>
        <rect x="112" y="160" width="330" height="262" rx="10" fill={C.cream} />
        <svg x="128" y="176" width="298" height="232" viewBox="0 0 298 232">
          <rect width="298" height="232" fill="url(#k-sky)" />
          <circle cx="226" cy="78" r="30" fill="#fff3c9" />
          <path d="M0 176h52v-28h46v20h40v-34h58v40h44v-22h58v90H0z" fill="#ecc3a4" />
          <path d="M66 164h12v14H66zM152 150h12v16h-12zM174 150h12v16h-12zM256 168h12v14h-12z" fill="#fff0cf" />
          <path d="M34 232C40 180 34 150 30 120" stroke="#8a5a3c" strokeWidth="11" fill="none" />
          <g className="kitchen__tree" fill="#8fae76">
            <circle cx="12" cy="96" r="38" />
            <circle cx="52" cy="82" r="34" />
            <circle cx="24" cy="54" r="34" fill="#a5bf8a" />
            <circle cx="62" cy="116" r="22" fill="#7d9d66" />
          </g>
          <g className="kitchen__kite">
            <path d="M152 28l22 24-22 28-22-28z" fill={C.cherry} />
            <path d="M152 28v52M130 52h44" stroke={C.cream} strokeWidth="2.5" />
            <path d="M152 80q-10 24 6 44t-4 60" stroke="#8a5a3c" strokeWidth="1.5" fill="none" />
          </g>
        </svg>
        <path d="M277 170v244M122 290h310" stroke={C.cream} strokeWidth="12" />
        <rect x="112" y="160" width="330" height="262" rx="10" fill="none" stroke="#e3cfb2" strokeWidth="3" />
        {/* Curtains */}
        <g className="kitchen__curtain kitchen__curtain--l">
          <path d="M96 150H206C196 236 158 300 112 344H96Z" fill={C.cream} />
          <path d="M96 150H206C196 236 158 300 112 344H96Z" fill="url(#k-gingham)" />
        </g>
        <g className="kitchen__curtain kitchen__curtain--r">
          <path d="M458 150H348C358 236 396 300 442 344H458Z" fill={C.cream} />
          <path d="M458 150H348C358 236 396 300 442 344H458Z" fill="url(#k-gingham)" />
        </g>
        <rect x="80" y="142" width="394" height="13" rx="6.5" fill={C.woodDeep} />
        <rect x="92" y="414" width="370" height="19" rx="6" fill={C.wood} />
        {/* Tulsi on the sill */}
        <g className="kitchen__plant">
          <path
            d="M184 372C182 340 186 320 184 300M184 344Q166 332 158 316M184 336Q204 326 212 308"
            stroke="#6d8f4e"
            strokeWidth="4"
            fill="none"
          />
          <g fill="#7fa35d">
            <ellipse cx="184" cy="296" rx="10" ry="16" />
            <ellipse cx="156" cy="312" rx="10" ry="15" transform="rotate(-38 156 312)" />
            <ellipse cx="214" cy="304" rx="10" ry="15" transform="rotate(38 214 304)" />
            <ellipse cx="168" cy="338" rx="9" ry="14" transform="rotate(-62 168 338)" fill="#93b571" />
            <ellipse cx="202" cy="332" rx="9" ry="14" transform="rotate(62 202 332)" fill="#93b571" />
            <ellipse cx="172" cy="316" rx="8" ry="13" transform="rotate(-20 172 316)" />
          </g>
        </g>
        <path d="M154 368h60l-8 47h-44z" fill="#c8694a" />
        <rect x="149" y="361" width="70" height="13" rx="4" fill="#d67c5b" />
        {/* The cat who isn't allowed on the counter */}
        <g transform="translate(362 0)">
          <path
            className="kitchen__tail"
            d="M22 408C58 412 62 380 48 366"
            stroke="#3a2a26"
            strokeWidth="11"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M-28 416C-34 372-18 346 0 346C20 346 34 374 28 416Z" fill="#3a2a26" />
          <path
            d="M-26 340C-28 324-26 308-22 298L-9 309Q0 306 9 309L22 298C26 308 28 324 26 340C20 358-20 358-26 340Z"
            fill="#3a2a26"
          />
          <path d="M-22 354Q0 366 22 354" stroke={C.cherry} strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cy="363" r="5" fill={C.gold} />
          <g className="kitchen__cat-eyes" fill="#f3d27a">
            <ellipse cx="-10" cy="327" rx="4" ry="5" />
            <ellipse cx="10" cy="327" rx="4" ry="5" />
          </g>
          <path d="M-3 337h6l-3 4z" fill="#e294a0" />
        </g>
      </g>

      {/* Taped up with pride: Mom, in crayon */}
      <g transform="translate(556 262) rotate(-5)">
        <rect x="-58" y="-66" width="116" height="136" fill="#fffdf6" stroke="#eadcc6" strokeWidth="2" />
        <rect x="-20" y="-78" width="40" height="20" fill="#f6d983" opacity="0.8" transform="rotate(4)" />
        <g fill="none" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cy="-18" r="19" stroke="#d98a56" />
          <path d="M-21-14C-26-46 26-46 21-14M-6-40a9 9 0 1 1 13 0" stroke="#5e3b2b" />
          <path d="M-7-20v1M7-20v1M-8-11Q0-3 8-11" stroke="#5e3b2b" />
          <path d="M0 2L-22 40H22Z" stroke="#e2707f" />
          <path d="M-10 14L-34 4M10 14L34 4" stroke="#d98a56" />
          <path d="M30-36c-4-8-14-2-8 5l8 8 8-8c6-7-4-13-8-5z" stroke={C.cherry} strokeWidth="3.5" />
        </g>
        <text y="61" textAnchor="middle" className="kitchen__crayon">
          my mumma
        </text>
      </g>

      {/* The clock */}
      <g transform="translate(1062 262)">
        <circle r="54" fill={C.pinkDeep} />
        <circle r="44" fill={C.cream} />
        <path d="M0-37v7M0 37v-7M-37 0h7M37 0h-7" stroke={C.line} strokeWidth="4" strokeLinecap="round" />
        <path d="M0 0L-16-14" stroke={C.line} strokeWidth="5" strokeLinecap="round" />
        <path className="kitchen__minute" d="M0 0V-29" stroke={C.cherry} strokeWidth="4" strokeLinecap="round" />
        <circle r="5" fill={C.line} />
      </g>

      {/* The shelf: flour, sugar and the ingredient she never measures */}
      <g transform="translate(0 306)">
        <Jar x={1222} label="maida" fill="#fff8ea" level={66} />
        <Jar x={1312} label="cheeni" fill="#fbe9ec" level={56} />
        <Jar x={1402} label="pyaar" fill="#d4545c" level={74} />
        <g transform="translate(1490 0)">
          <rect x="-30" y="-44" width="60" height="44" rx="5" fill="url(#k-steel)" />
          <rect x="-26" y="-80" width="52" height="36" rx="5" fill="url(#k-steel)" />
          <path d="M-30-40h60M-26-76h52" stroke="#8d959c" strokeWidth="2" />
        </g>
        <rect x="1160" width="386" height="15" rx="5" fill={C.wood} />
        <path d="M1200 15v26M1506 15v26" stroke={C.woodDeep} strokeWidth="9" strokeLinecap="round" />
        <g strokeWidth="6" strokeLinecap="round" fill="none">
          <path d="M1262 18v54" stroke="#aeb5bb" />
          <path d="M1246 72h32a16 18 0 0 1-32 0z" fill="#aeb5bb" stroke="none" />
          <path d="M1312 18v44" stroke={C.woodDeep} />
          <path d="M1300 62h24v30q-12 9-24 0z" fill={C.woodDeep} stroke="none" />
          <path d="M1362 18v38M1362 56c-20 20-16 42 0 44 16-2 20-24 0-44M1362 56v42" stroke="#aeb5bb" strokeWidth="4" />
        </g>
      </g>

      {/* Morning light across the room */}
      <path className="kitchen__beam" d="M128 434H426L880 728H470Z" fill="url(#k-beam)" />

      {/* Blue cabinets either side, and the oven */}
      <g>
        <rect x="-2000" y="596" width="2410" height="140" fill={C.blue} />
        <rect x="1494" y="596" width="2100" height="140" fill={C.blue} />
        <path
          d="M20 618h170v110H20zM212 618h170v110H212zM-172 618H-2v110H-172zM-364 618h170v110h-170zM1516 618h170v110h-170zM1708 618h170v110h-170zM1900 618h170v110h-170z"
          fill="none"
          stroke={C.blueDeep}
          strokeWidth="4"
        />
        <rect x="-2000" y="582" width="2424" height="17" fill={C.cream} />
        <rect x="1486" y="582" width="2100" height="17" fill={C.cream} />
      </g>
      {/* The stand mixer and a kettle */}
      <g transform="translate(206 582)">
        <path d="M-62 0v-13q0-8 8-8h112q8 0 8 8V0z" fill={C.cherry} />
        <path d="M30-20V-92h34V-20z" fill={C.cherry} />
        <path d="M-66-116q0-27 30-27H46q26 0 26 27t-26 25h-82q-30 0-30-25z" fill="#cf3c41" />
        <path d="M-56-122q4-12 24-12" stroke="#f5b7ba" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M-24-92v24" stroke="#aeb5bb" strokeWidth="9" />
        <path d="M-60-68H16q-2 46-26 47h-24q-24-1-26-47z" fill="url(#k-steel)" />
      </g>
      <g transform="translate(352 582)">
        <path d="M-34 0q-10-58 34-58T34 0z" fill={C.blueDeep} />
        <path d="M-32-20q-26-6-28-30" stroke={C.blueDeep} strokeWidth="12" fill="none" strokeLinecap="round" />
        <path d="M-22-54q22-44 44 0" stroke={C.woodDeep} strokeWidth="7" fill="none" />
        <circle cy="-61" r="6" fill={C.cream} />
      </g>

      <g>
        <rect x="1196" y="448" width="296" height="290" rx="22" fill={C.pink} />
        <rect x="1196" y="448" width="296" height="52" rx="22" fill={C.pinkDeep} />
        <rect x="1196" y="480" width="296" height="20" fill={C.pinkDeep} />
        {[1236, 1284, 1404, 1452].map((x) => (
          <g key={x} transform={`translate(${x} 475)`}>
            <circle r="14" fill={C.cream} />
            <path d="M0-3v-9" stroke={C.cherry} strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}
        <rect x="1322" y="462" width="44" height="26" rx="5" fill="#4d2c1f" />
        <text x="1344" y="481" textAnchor="middle" className="kitchen__timer">
          180°
        </text>
        <rect x="1224" y="518" width="240" height="12" rx="6" fill={C.cream} />
        <rect x="1224" y="544" width="240" height="140" rx="18" fill="#6d3420" />
        <rect className="kitchen__fire" x="1236" y="554" width="216" height="120" rx="12" fill="url(#k-fire)" />
        <path d="M1236 652h216" stroke="#5a2a19" strokeWidth="4" />
        {/* The cake inside, rising */}
        <g className="kitchen__rise">
          <path d="M1296 634C1290 596 1316 590 1344 588C1372 590 1398 596 1392 634Z" fill="#c9803f" />
          <path d="M1306 606Q1344 588 1382 606" stroke="#eab36c" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
        <path d="M1288 622h112l-7 29h-98z" fill="#8f979e" />
        <path d="M1250 660l54-100h20l-54 100z" fill="#fff" opacity="0.18" />
        <circle className="kitchen__heat" cx="1344" cy="614" r="190" fill="url(#k-glow)" />
      </g>
      <g className="kitchen__steam" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round">
        <path d="M1400 440c-14-18 14-28 0-48s10-26 2-40" />
        <path d="M1436 440c-12-16 12-26 0-42s8-22 2-34" />
      </g>
    </svg>
  );
}

/* On the counter ------------------------------------------------------------- */

function Counter() {
  return (
    <g>
      <rect x="-2000" y="700" width="5600" height="140" fill="url(#k-counter)" />
      <g stroke="#a66f42" strokeWidth="3" opacity="0.38" fill="none">
        <path d="M-2000 730H240M300 722H980M1040 736H3600M-2000 772H620M700 800H1500M1560 780H3600M-2000 814H460M900 768H1300" />
      </g>
      <rect x="-2000" y="700" width="5600" height="5" fill="#f0c69a" />
      <rect x="-2000" y="836" width="5600" height="40" fill="#a9713f" />
      <rect x="-2000" y="836" width="5600" height="6" fill="#e3b382" />
      {/* Flour, everywhere */}
      <g fill="#fff" opacity="0.72">
        <path d="M566 790C600 770 700 782 760 792C860 784 940 780 968 796C980 814 880 822 780 818C680 824 540 818 566 790Z" />
        <circle cx="540" cy="780" r="5" />
        <circle cx="526" cy="800" r="3" />
        <circle cx="994" cy="786" r="5" />
        <circle cx="1012" cy="806" r="3.5" />
        <circle cx="1002" cy="770" r="2.5" />
      </g>
    </g>
  );
}

function CounterThings() {
  return (
    <g>
      {/* Her recipe notebook, open at the good page */}
      <g transform="translate(330 772)">
        <path d="M-108 30L-84-34Q-42-44 0-30Q42-44 84-34L108 30Q54 16 0 34Q-54 16-108 30Z" fill="#a33a3a" />
        <path d="M-100 24L-80-36Q-40-46 0-32V28Q-52 10-100 24Z" fill="#fffaf0" />
        <path d="M100 24L80-36Q40-46 0-32V28Q52 10 100 24Z" fill="#fdf1de" />
        <path
          d="M-70-24Q-44-30-18-22M-74-12Q-46-18-18-10M-78 0Q-46-7-18 2"
          stroke="#b58a6a"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M28 6h44l-4-20H34zM34-14q4-14 18-14t18 14z" fill="#e88d98" />
        <circle cx="51" cy="-29" r="5" fill={C.cherry} />
        <path d="M20 16Q50 8 80 14" stroke="#b58a6a" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {/* Chai, going cold as usual */}
      <g transform="translate(962 742)">
        <g
          className="kitchen__steam kitchen__steam--chai"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <path d="M-6-48c-9-11 9-17 0-30s6-15 1-23" />
          <path d="M9-48c-7-9 7-15 0-25" />
        </g>
        <ellipse cy="28" rx="34" ry="7" fill="#6a3a22" opacity="0.2" />
        <path d="M-24-40H24L18 24Q0 32-18 24Z" fill="url(#k-steel)" />
        <ellipse cy="-40" rx="24" ry="6.5" fill="#e6eaed" />
        <ellipse cy="-39" rx="19" ry="4.5" fill="#b87a49" />
        <path d="M-22-18Q0-12 22-18" stroke="#8d959c" strokeWidth="2.5" fill="none" />
      </g>
      {/* The strawberries */}
      <g transform="translate(1206 742)">
        <ellipse cy="44" rx="62" ry="9" fill="#6a3a22" opacity="0.2" />
        <ellipse cy="-8" rx="68" ry="15" fill="#8fb2d1" />
        <Strawberry x={-42} y={-14} turn={-24} />
        <Strawberry x={42} y={-15} turn={26} />
        <Strawberry x={14} y={-24} turn={8} />
        <g data-k="berry">
          <Strawberry x={-16} y={-28} turn={-10} />
        </g>
        <path d="M-68-8Q0 18 68-8Q62 44 28 46H-28Q-62 44-68-8Z" fill={C.blue} />
        <path d="M-68-8Q0 18 68-8" stroke={C.cream} strokeWidth="5" fill="none" strokeLinecap="round" />
        <g fill={C.cream}>
          <circle cx="-34" cy="18" r="4.5" />
          <circle cx="-8" cy="25" r="4.5" />
          <circle cx="20" cy="24" r="4.5" />
          <circle cx="42" cy="14" r="4.5" />
        </g>
      </g>
      {/* Cookies on a cooling rack */}
      <g transform="translate(1396 776)">
        <path d="M-96 26L-80-18H80L96 26Z" fill="none" stroke="#8d959c" strokeWidth="5" strokeLinejoin="round" />
        <path
          d="M-60-18L-68 26M-28-18L-32 26M4-18V26M36-18L42 26M64-18L74 26M-88 4H88"
          stroke="#8d959c"
          strokeWidth="3"
        />
        {[
          [-54, -10],
          [2, -12],
          [56, -9],
          [-32, 9],
          [30, 10],
        ].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <ellipse cy="3" rx="27" ry="13" fill="#9d6130" />
            <ellipse rx="27" ry="13" fill="#d99c5b" />
            <g fill="#5a2f1c">
              <circle cx="-11" cy="-2" r="3.4" />
              <circle cx="3" cy="-5" r="3.2" />
              <circle cx="12" cy="2" r="3.4" />
              <circle cx="-2" cy="5" r="3" />
            </g>
          </g>
        ))}
      </g>
      {/* Flour bag, and a jar of daisies for the far left */}
      <g transform="translate(132 742)">
        <path d="M-46 46L-50-66L50-66L46 46Q0 56-46 46Z" fill="#fbeedb" />
        <path d="M-50-66L-42-82H42L50-66Q0-56-50-66Z" fill="#ecd9bd" />
        <path d="M-47 0L47 0L46 24L-46 24Z" fill={C.pinkDeep} />
        <text y="18" textAnchor="middle" className="kitchen__label kitchen__label--bag">
          eggless
        </text>
        <path
          d="M0-14V-48M0-40q-14-2-15-13M0-40q14-2 15-13M0-28q-14-2-15-13M0-28q14-2 15-13"
          stroke={C.gold}
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M34-64L46-66L46 46Q36 50 28 51Z" fill="url(#k-grain)" opacity="0.6" />
      </g>
    </g>
  );
}

/** Where the whisk meets the batter; the timeline circles its handle about this. */
const WHISK = { x: 798, y: 690 };

function whiskTurn(hand: { x: number; y: number }, tip: { x: number; y: number }) {
  return (Math.atan2(hand.x - tip.x, tip.y - hand.y) * 180) / Math.PI;
}

function BowlBack() {
  const hand = ARMS.momStir.hand;
  return (
    <g>
      <ellipse cx="790" cy="792" rx="104" ry="13" fill="#6a3a22" opacity="0.22" />
      <ellipse cx="790" cy="676" rx="122" ry="28" fill="#d98592" />
      <ellipse cx="790" cy="684" rx="108" ry="21" fill="#f7dfae" />
      <g data-k="swirl" fill="none" stroke="#e5bf80" strokeWidth="5" strokeLinecap="round">
        <path d="M716 686C726 670 852 668 864 684C866 700 742 702 750 688C758 680 822 680 826 687" />
      </g>
      <g data-k="whisk" transform={`translate(${WHISK.x} ${WHISK.y}) rotate(${whiskTurn(hand, WHISK)})`}>
        <path d="M0-136V-68" stroke={C.woodDeep} strokeWidth="12" strokeLinecap="round" />
        <path
          d="M0-68C-34-44-24 0 0 4C24 0 34-44 0-68M0-68C-14-40-12-4 0 4C12-4 14-40 0-68"
          stroke="#8d959c"
          strokeWidth="3.6"
          fill="none"
        />
      </g>
    </g>
  );
}

const DROPS = 14;

function BowlFront() {
  return (
    <g>
      {Array.from({ length: DROPS }, (_, i) => (
        <rect
          key={i}
          data-k="drop"
          x="-6"
          y="-2.4"
          width="12"
          height="4.8"
          rx="2.4"
          fill={['#e2707f', '#6f9fcb', '#e8b83f', '#c1272d'][i % 4]}
          opacity="0"
        />
      ))}
      <path
        d="M668 676Q672 706 790 706Q908 706 912 676C910 752 868 796 790 796C712 796 670 752 668 676Z"
        fill={C.pink}
      />
      <path
        d="M668 676Q672 706 790 706Q908 706 912 676"
        fill="none"
        stroke={C.cream}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <g fill={C.cream}>
        {[
          [716, 730],
          [764, 742],
          [816, 742],
          [864, 730],
          [742, 770],
          [790, 776],
          [838, 770],
        ].map(([x, y]) => (
          <path
            key={x}
            transform={`translate(${x} ${y})`}
            d="M0 8C-9 1-10-2-10-4C-10-10-2-11 0-5C2-11 10-10 10-4C10-2 9 1 0 8Z"
          />
        ))}
      </g>
      <path d="M912 676C910 752 868 796 790 796C850 780 872 744 880 696Z" fill="url(#k-grain)" opacity="0.7" />
    </g>
  );
}

/* The timeline ---------------------------------------------------------------- */

/** One loop of the little story, in seconds. */
const LOOP = 15;

function bringToLife(root: HTMLElement) {
  const all = (name: string) => Array.from(root.querySelectorAll<SVGGElement>(`[data-k="${name}"]`));

  // Hands: the timeline moves these points and every arm is redrawn to reach them
  const hands = Object.fromEntries(
    (Object.keys(ARMS) as ArmName[]).map((name) => [name, { ...ARMS[name].hand }]),
  ) as Record<ArmName, { x: number; y: number }>;
  const parts = (Object.keys(ARMS) as ArmName[]).map((name) => {
    const el = root.querySelector(`[data-arm="${name}"]`)!;
    const part = (p: string) => el.querySelector(`[data-part="${p}"]`)!;
    return { name, sleeve: part('sleeve'), forearm: part('forearm'), cuff: part('cuff'), hand: part('hand') };
  });
  const whisk = all('whisk')[0]!;
  const stir = { angle: 0, size: 1 };

  const draw = () => {
    // The stirring hand goes round; the whisk's tip goes round a little further
    const cos = Math.cos(stir.angle) * stir.size;
    const sin = Math.sin(stir.angle) * stir.size;
    hands.momStir.x = ARMS.momStir.hand.x + cos * 17;
    hands.momStir.y = ARMS.momStir.hand.y + sin * 8;
    const tip = { x: WHISK.x + cos * 40, y: WHISK.y + sin * 7 };
    whisk.setAttribute('transform', `translate(${tip.x} ${tip.y}) rotate(${whiskTurn(hands.momStir, tip)})`);
    for (const { name, sleeve, forearm, cuff, hand } of parts) {
      const d = armPaths(name, hands[name]);
      sleeve.setAttribute('d', d.sleeve);
      forearm.setAttribute('d', d.forearm);
      cuff.setAttribute('d', d.cuff);
      hand.setAttribute('transform', `translate(${hands[name].x} ${hands[name].y})`);
    }
  };

  const tl = gsap.timeline({ repeat: -1, onUpdate: draw, defaults: { ease: 'sine.inOut' } });

  // Mom stirs the whole time, whole circles only so the loop has no seam
  tl.to(stir, { angle: Math.PI * 2 * 11, duration: LOOP, ease: 'none' }, 0);
  tl.to(stir, { size: 0.45, duration: 0.8 }, 7.6).to(stir, { size: 1, duration: 0.8 }, 11);
  tl.fromTo(
    all('swirl'),
    { rotation: 0, svgOrigin: '790 686' },
    { rotation: 3, duration: LOOP / 22, repeat: 21, yoyo: true },
    0,
  );
  tl.to(all('mom'), { y: 3, duration: LOOP / 8, repeat: 7, yoyo: true }, 0);

  const head = (who: string, origin: string, rotation: number, at: number, duration = 0.7) =>
    tl.to(all(`${who}-head`), { rotation, svgOrigin: origin, duration }, at);
  const look = (who: string, x: number, y: number, at: number) =>
    tl.to(all(`${who}-look`), { x, y, duration: 0.3 }, at);
  const lids = (who: string, lowered: boolean, at: number) => {
    tl.to(all(`${who}-open`), { opacity: lowered ? 0 : 1, duration: 0.08 }, at);
    tl.to(all(`${who}-low`), { opacity: lowered ? 1 : 0, duration: 0.08 }, at);
  };
  const blink = (who: string, at: number) =>
    tl.to(all(`${who}-lid`), { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.07, repeat: 1, yoyo: true }, at);

  const MOM = '790 440';
  const GIRL = '516 580';
  const BOY = '1086 630';

  // 1. Sprinkles: the daughter shakes the jar, Mom smiles down at the bowl
  head('girl', GIRL, 5, 0.3);
  look('girl', 5, 3, 0.4);
  head('mom', MOM, -4, 0.6, 1);
  tl.to(hands.girlShake, { x: 700, y: 562, duration: 0.5 }, 0.5);
  tl.to(hands.girlShake, { y: 578, duration: 0.17, repeat: 13, yoyo: true }, 1);
  tl.to(hands.girlShake, { ...ARMS.girlShake.hand, duration: 0.6 }, 3.6);
  all('drop').forEach((drop, i) => {
    const x = scatter(i, 724, 800, 1.7);
    const at = 1.15 + i * 0.17;
    tl.set(drop, { x: 728 + scatter(i, -4, 8, 2.3), y: 592, rotation: 0, opacity: 1 }, at);
    tl.to(drop, { x, y: 684, rotation: scatter(i, -200, 200, 3.3), duration: 0.42, ease: 'power1.in' }, at);
    tl.to(drop, { opacity: 0, duration: 0.5 }, at + 1.1);
  });
  for (const [name, turn] of [
    ['girl-braid-a', 7],
    ['girl-braid-b', -7],
  ] as const) {
    const braid = all(name).map((el) => el.firstElementChild!);
    tl.to(braid, { rotation: turn, svgOrigin: '0 0', duration: 0.42, repeat: 7, yoyo: true }, 0.6);
    tl.to(braid, { rotation: -turn, svgOrigin: '0 0', duration: 0.3, repeat: 5, yoyo: true }, 9);
  }

  // 2. The raid: a look at Mom, a slow hand, one strawberry gone
  look('boy', -5, -2, 4.2);
  tl.to(all('boy-brows'), { y: -5, duration: 0.3 }, 4.2);
  look('boy', 6, 4, 5.1);
  head('boy', BOY, 5, 5.1);
  tl.to(hands.boyReach, { x: 1188, y: 698, duration: 0.8 }, 5.2);
  tl.set(all('berry'), { opacity: 0 }, 6).set(all('snack'), { opacity: 1 }, 6);
  look('boy', -5, -2, 6.1);
  tl.to(hands.boyReach, { x: 1098, y: 590, duration: 0.8 }, 6.2);
  head('boy', BOY, -2, 6.3);
  tl.set(all('boy-smile'), { opacity: 0 }, 6.75).set(all('boy-mouth'), { opacity: 1 }, 6.75);
  tl.to(all('snack'), { scale: 0, transformOrigin: '50% 50%', duration: 0.25 }, 7.05);
  tl.set(all('snack'), { opacity: 0, scale: 1 }, 7.35);
  tl.to(all('boy-mouth'), { scaleY: 0.35, transformOrigin: '50% 50%', duration: 0.17, repeat: 11, yoyo: true }, 7.1);
  tl.to(all('boy-cheeks'), { scale: 1.18, transformOrigin: '50% 50%', duration: 0.17, repeat: 11, yoyo: true }, 7.1);
  tl.to(hands.boyReach, { ...ARMS.boyReach.hand, duration: 0.9 }, 7.4);
  tl.set(all('boy-mouth'), { opacity: 0 }, 9.3).set(all('boy-smile'), { opacity: 1 }, 9.3);

  // 3. Mom noticed. Of course she did
  lids('mom', false, 7.6);
  look('mom', 6, 4, 7.6);
  head('mom', MOM, 7, 7.6);
  tl.to(all('mom-brows'), { y: -6, duration: 0.3 }, 7.8);
  blink('mom', 9);
  tl.to(all('mom-cheeks'), { opacity: 0.7, duration: 0.5 }, 8.4);
  all('heart').forEach((heart, i) => {
    const at = 8.5 + i * 0.45;
    tl.fromTo(
      heart,
      { x: 940 + i * 26, y: 400, scale: 0, opacity: 1 },
      { x: 950 + i * 34 + (i % 2 ? 14 : -14), y: 270 - i * 14, scale: 1, duration: 2, ease: 'power1.out' },
      at,
    );
    tl.to(heart, { opacity: 0, duration: 0.6 }, at + 1.4);
  });

  // The children giggle, eyes shut
  look('girl', 7, 0, 7.9);
  head('girl', GIRL, 8, 7.9);
  for (const [who, at] of [
    ['girl', 8.9],
    ['boy', 9.4],
  ] as const) {
    lids(who, true, at);
    tl.to(all(who), { y: -6, duration: 0.15, repeat: 9, yoyo: true }, at);
    lids(who, false, at + 1.6);
  }

  // 4. Back to work, everything where it started
  lids('mom', true, 11);
  look('mom', 0, 0, 11);
  head('mom', MOM, 0, 11, 1);
  tl.to(all('mom-brows'), { y: 0, duration: 0.4 }, 11);
  tl.to(all('mom-cheeks'), { opacity: 0.42, duration: 0.6 }, 11.2);
  look('girl', 0, 0, 11.4);
  head('girl', GIRL, 0, 11.4);
  look('boy', 0, 0, 11.6);
  head('boy', BOY, 0, 11.6);
  tl.to(all('boy-brows'), { y: 0, duration: 0.4 }, 11.6);
  blink('girl', 12.6);
  blink('boy', 13.2);
  blink('girl', 5.4);
  tl.fromTo(
    all('berry'),
    { scale: 0, opacity: 1, transformOrigin: '50% 50%' },
    { scale: 1, duration: 0.45, ease: 'back.out(2)', immediateRender: false },
    13.6,
  );
  return tl;
}

/* The scene -------------------------------------------------------------------- */

export function MomKitchen() {
  const scene = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const playing = onScreen && !paused;

  useFx(scene, (root) => {
    timeline.current = bringToLife(root).pause();
    return () => {
      timeline.current = null;
    };
  });

  useEffect(() => {
    if (!scene.current || typeof IntersectionObserver === 'undefined') return;
    const watch = new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting), { threshold: 0.1 });
    watch.observe(scene.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    timeline.current?.paused(!playing);
  }, [playing]);

  return (
    <div ref={scene} className="kitchen" data-playing={playing}>
      <div
        className="kitchen__stage"
        role="img"
        aria-label="Mom in her kitchen, stirring a bowl of batter in her pink apron. Her daughter shakes sprinkles into it while her little son sneaks a strawberry. A cake is rising in the pink oven behind them."
      >
        <Room />
        <svg className="kitchen__layer" viewBox={VIEW} aria-hidden="true">
          <MomBody />
          <Girl />
          <Boy />
          <Counter />
          <CounterThings />
          <BowlBack />
          <BowlFront />
          <MomArms />
          <GirlArms />
          <BoyArms />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              data-k="heart"
              opacity="0"
              d="M0 18C-20 4-24-3-24-10C-24-24-6-26 0-12C6-26 24-24 24-10C24-3 20 4 0 18Z"
              fill={i === 1 ? '#e88d98' : C.cherry}
              stroke={C.cream}
              strokeWidth="4"
            />
          ))}
        </svg>
        {/* A dusting of paint grain over everything, so it sits with the painted cakes below */}
        <svg className="kitchen__layer kitchen__grain" viewBox={VIEW} aria-hidden="true">
          <rect x="-1200" y="428" width="4000" height="460" fill="url(#k-grain)" />
          <rect x="-1200" y="76" width="4000" height="352" fill="url(#k-grain)" opacity="0.6" />
        </svg>
      </div>
      <button
        type="button"
        className="kitchen__pause"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? 'Play the kitchen animation' : 'Pause the kitchen animation'}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={paused ? 'M8 5l11 7-11 7z' : 'M7 5h4v14H7zM13 5h4v14h-4z'} />
        </svg>
      </button>
    </div>
  );
}
