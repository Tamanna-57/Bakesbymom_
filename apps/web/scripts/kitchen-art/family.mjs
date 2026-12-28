/**
 * Mom and her two children, drawn as separate cut-outs that the page moves. The stage is 1000 high, with x = 0 in the
 * middle; the counter's back edge is at 787 and the bowl's rim at 706.
 */
import { along, blob, dab, group, hatch, ink, lock, paint, reseed, wash } from './pen.mjs';
import * as H from './heads.mjs';
import { CHESTNUT, CLOTH, COCOA, SKIN } from './heads.mjs';

const at = (x, y, s, kx = 1, ky = Math.abs(kx), turn = 0) =>
  group(s, `translate(${x} ${y}) rotate(${turn}) scale(${kx} ${ky})`);

/** A limb along `pts`, as wide as `w` at each of them. `open` leaves out the ink across its ends. */
function limb(pts, w, fill, { shade = SKIN.shade, line = SKIN.line, inside = '', weight = 2.5, side = 1 } = {}) {
  const c = along(pts);
  const ws = along(w.map((v) => [v, 0])).map((p) => p[0]);
  const edge = (s, k = 1) =>
    c.map((p, i) => {
      const a = c[Math.max(0, i - 1)];
      const b = c[Math.min(c.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * (ws[i] / 2) * s * k, p[1] + ((b[0] - a[0]) / l) * (ws[i] / 2) * s * k];
    });
  const A = edge(1);
  const B = edge(-1);
  const every = (l) => l.filter((_, i) => i % 7 === 0 || i === l.length - 1);
  const shadow =
    side > 0 ? [...every(A), ...every(edge(1, 0.25)).reverse()] : [...every(B), ...every(edge(-1, 0.25)).reverse()];
  return (
    paint([...A, ...B.slice().reverse()], fill, {
      sharp: true,
      line: 0,
      inside: wash(shadow, shade, 5, 0.85) + inside,
    }) +
    ink(every(A), weight, { color: line, ends: 0.6 }) +
    ink(every(B), weight, { color: line, ends: 0.6 })
  );
}

/** One finger, from its knuckle to its tip, with ink round the tip only. */
function finger(x0, y0, x1, y1, w, { bend = 0, nail = false } = {}) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l];
  const [nx, ny] = [-uy, ux];
  const p = (t, s) => [
    x0 + ux * l * t + nx * (s * w * 0.5 + bend * Math.sin(t * Math.PI)),
    y0 + uy * l * t + ny * (s * w * 0.5 + bend * Math.sin(t * Math.PI)),
  ];
  const pts = [p(0, -1), p(0.5, -1.04), p(0.86, -0.9), p(1, -0.35), p(1, 0.35), p(0.86, 0.9), p(0.5, 1.04), p(0, 1)];
  return (
    paint([...along(pts)], SKIN.base, {
      sharp: true,
      line: 0,
      inside: dab(...p(0.9, 0.2), w * 0.55, w * 0.5, SKIN.blush, 3, 0.5),
    }) +
    ink(pts, 2.1, { color: SKIN.line, ends: 0.15 }) +
    (nail ? ink([p(0.82, -0.42), p(0.93, 0), p(0.82, 0.42)], 1.3, { color: SKIN.deep, ends: 0 }) : '')
  );
}

/** A hand closed round something upright at the origin, its wrist to our right. */
function grip(s = 1) {
  let g = paint(
    [
      [34, -15],
      [16, -24],
      [-2, -24],
      [-10, -10],
      [-10, 14],
      [2, 25],
      [20, 21],
      [36, 13],
    ],
    SKIN.base,
    { line: 0, inside: dab(16, 16, 20, 9, SKIN.shade, 3, 0.7) },
  );
  g +=
    ink(
      [
        [37, -16],
        [18, -25],
        [2, -25],
      ],
      2.4,
      { color: SKIN.line, ends: 0.4 },
    ) +
    ink(
      [
        [37, 14],
        [22, 21],
        [6, 25],
      ],
      2.4,
      { color: SKIN.line, ends: 0.4 },
    );
  for (const [i, len] of [20, 23, 22, 17].entries())
    g += finger(9 - i * 0.6, -17 + i * 11.4, 9 - len, -15 + i * 11, 12.4);
  // The thumb, laid along the top
  g += finger(20, -16, -3, -29, 12.5, { bend: -2, nail: true });
  return at(0, 0, g, s);
}

/** A relaxed hand lying palm down, its wrist at the origin, pointing down and to our left. */
function rest(s = 1) {
  let g = '';
  g += finger(-20, -3, -38, 11, 11, { bend: 3 });
  g += paint(
    [
      [6, -13],
      [-14, -11],
      [-26, 2],
      [-26, 17],
      [-10, 24],
      [10, 14],
      [15, 2],
    ],
    SKIN.base,
    { line: 0, inside: dab(-2, 18, 16, 7, SKIN.shade, 3, 0.7) },
  );
  g += ink(
    [
      [8, -14],
      [-8, -13],
      [-20, -6],
    ],
    2.4,
    { color: SKIN.line, ends: 0.3 },
  );
  g +=
    finger(-20, 8, -42, 25, 11.5, { nail: true }) +
    finger(-14, 15, -33, 33, 11.5, { nail: true }) +
    finger(-6, 19, -21, 37, 11, { nail: true }) +
    finger(3, 18, -7, 34, 10, { nail: true });
  return at(0, 0, g, s);
}

/** Fingers and thumb closed on something small at the origin, the wrist to our left. */
function pinch(s = 1) {
  let g = '';
  g += finger(-24, 7, -3, 14, 10.5, { bend: 2 }) + finger(-26, 3, 0, 9, 11);
  g += paint(
    [
      [-46, -13],
      [-30, -17],
      [-18, -9],
      [-18, 6],
      [-30, 15],
      [-46, 10],
    ],
    SKIN.base,
    { line: 0, inside: dab(-32, 12, 14, 6, SKIN.shade, 3, 0.7) },
  );
  g +=
    ink(
      [
        [-48, -13],
        [-34, -17],
        [-22, -14],
      ],
      2.4,
      { color: SKIN.line, ends: 0.3 },
    ) +
    ink(
      [
        [-48, 11],
        [-36, 15],
        [-26, 13],
      ],
      2.4,
      { color: SKIN.line, ends: 0.3 },
    );
  g += finger(-24, -2, 4, 2, 11, { nail: true }) + finger(-26, -10, 1, -8, 11.5, { bend: -3, nail: true });
  return at(0, 0, g, s);
}

/** A cuff turned back over a sleeve. */
const cuff = (x, y, w, h, turn, fill, shade) =>
  at(
    0,
    0,
    group(
      paint(
        [
          [-w / 2, -h / 2],
          [0, -h / 2 - 3],
          [w / 2, -h / 2],
          [w / 2 + 2, 0],
          [w / 2, h / 2],
          [0, h / 2 + 4],
          [-w / 2, h / 2],
          [-w / 2 - 2, 0],
        ],
        fill,
        { inside: dab(w * 0.3, h * 0.2, w * 0.28, h * 0.6, shade, 3, 0.8) },
      ),
      `translate(${x} ${y}) rotate(${turn})`,
    ),
  );

export function strawberry(s = 1) {
  let g = paint(
    [
      [0, 21],
      [-13, 9],
      [-17, -5],
      [-10, -14],
      [0, -12],
      [10, -14],
      [17, -5],
      [13, 9],
    ],
    CLOTH.red,
    { inside: dab(-7, -3, 5, 7, '#ff8d84', 3, 0.8) + dab(10, 8, 7, 11, CLOTH.redShade, 3, 0.8), line: 2.3 },
  );
  for (const [x, y] of [
    [-8, 1],
    [2, -2],
    [9, 1],
    [-3, 8],
    [5, 9],
    [0, 15],
  ])
    g += ink(
      [
        [x, y],
        [x + 0.6, y + 3],
      ],
      2,
      { color: '#ffd98a', ends: 0.6 },
    );
  g += paint(
    [
      [0, -9],
      [-8, -6],
      [-15, -11],
      [-7, -14],
      [-3, -21],
      [1, -15],
      [8, -19],
      [8, -13],
      [16, -10],
      [7, -7],
    ],
    '#7fb069',
    { line: 1.9, color: '#3f6a35' },
  );
  return at(0, 0, g, s);
}

/* Mom --------------------------------------------------------------------------- */

function momBody() {
  const W = CLOTH.white;
  let g = '';
  // Neck
  g += limb(
    [
      [14, 420],
      [12, 455],
      [10, 505],
    ],
    [44, 42, 62],
    SKIN.base,
    {
      inside: wash(
        [
          [-20, 415],
          [50, 415],
          [44, 450],
          [10, 462],
          [-14, 448],
        ],
        SKIN.deep,
        5,
        0.6,
      ),
    },
  );
  // Jacket
  const coat = [
    [-22, 484],
    [-62, 496],
    [-100, 516],
    [-112, 560],
    [-98, 640],
    [-92, 710],
    [-104, 810],
    [108, 810],
    [96, 710],
    [104, 640],
    [120, 560],
    [108, 516],
    [72, 496],
    [40, 484],
    [10, 500],
  ];
  g += paint(coat, W, {
    inside:
      wash(
        [
          [70, 500],
          [130, 510],
          [120, 820],
          [70, 820],
          [84, 700],
        ],
        CLOTH.shade,
        9,
        0.9,
      ) +
      wash(
        [
          [-118, 560],
          [-84, 560],
          [-76, 700],
          [-88, 820],
          [-124, 820],
        ],
        CLOTH.shade,
        9,
        0.7,
      ) +
      wash(
        [
          [-40, 490],
          [60, 490],
          [40, 540],
          [8, 556],
          [-28, 536],
        ],
        CLOTH.shade,
        5,
        0.8,
      ) +
      hatch(84, 560, 20, 50, '#c9a79a', { n: 6, lean: -0.15 }) +
      hatch(-102, 580, 18, 50, '#c9a79a', { n: 5, lean: 0.1 }),
  });
  g +=
    ink(
      [
        [-84, 545],
        [-78, 575],
        [-82, 604],
      ],
      1.9,
      { ends: 0 },
    ) +
    ink(
      [
        [92, 548],
        [86, 575],
        [90, 600],
      ],
      1.9,
      { ends: 0 },
    );
  g += ink(
    [
      [52, 520],
      [58, 560],
      [56, 612],
    ],
    2.1,
    { ends: 0.2 },
  );
  // Stand collar
  g += paint(
    [
      [-24, 480],
      [-34, 494],
      [-22, 520],
      [4, 532],
      [8, 512],
      [-12, 498],
    ],
    W,
    { inside: dab(-6, 520, 14, 8, CLOTH.shade, 3, 0.8) },
  );
  g += paint(
    [
      [44, 480],
      [52, 494],
      [40, 520],
      [12, 532],
      [10, 512],
      [30, 498],
    ],
    W,
    { inside: dab(30, 518, 14, 8, CLOTH.shade, 3, 0.8) },
  );
  // Buttons, two by two
  for (const [x, y] of [
    [-26, 552],
    [38, 552],
    [-26, 584],
    [38, 584],
  ])
    g += paint(
      [
        [x, y - 6],
        [x + 6, y],
        [x, y + 6],
        [x - 6, y],
      ],
      CLOTH.red,
      { line: 1.9, inside: dab(x - 2, y - 2, 2, 2, '#ffc2bd', 2, 1) },
    );
  // Neckerchief
  const R = CLOTH.red;
  g += paint(
    [
      [8, 516],
      [-10, 532],
      [-20, 556],
      [-8, 560],
      [6, 540],
      [14, 524],
    ],
    R,
    {
      inside: wash(
        [
          [0, 520],
          [-6, 560],
          [10, 540],
        ],
        CLOTH.redShade,
        3,
        0.7,
      ),
    },
  );
  g += paint(
    [
      [10, 516],
      [26, 534],
      [32, 562],
      [20, 562],
      [12, 540],
      [4, 524],
    ],
    R,
    {
      inside: wash(
        [
          [14, 520],
          [22, 562],
          [30, 556],
        ],
        CLOTH.redShade,
        3,
        0.7,
      ),
    },
  );
  g += paint(
    [
      [-26, 474],
      [-14, 490],
      [12, 500],
      [38, 488],
      [46, 472],
      [52, 482],
      [44, 502],
      [14, 520],
      [-16, 510],
      [-32, 488],
    ],
    R,
    {
      inside:
        ink(
          [
            [-24, 486],
            [-4, 504],
            [14, 508],
          ],
          1.6,
          { color: CLOTH.redShade, ends: 0 },
        ) +
        ink(
          [
            [46, 484],
            [30, 502],
            [14, 508],
          ],
          1.6,
          { color: CLOTH.redShade, ends: 0 },
        ),
    },
  );
  g += paint(
    [
      [0, 506],
      [12, 502],
      [22, 508],
      [22, 522],
      [11, 528],
      [0, 521],
    ],
    R,
    { inside: dab(8, 510, 4, 3, '#ff8d84', 2, 0.8) },
  );
  // Apron
  const P = CLOTH.pink;
  g += limb(
    [
      [-62, 500],
      [-62, 555],
      [-56, 618],
    ],
    [12, 13, 13],
    P,
    { shade: CLOTH.pinkShade, line: '#8d3a48' },
  );
  g += limb(
    [
      [64, 502],
      [66, 555],
      [66, 618],
    ],
    [12, 13, 13],
    P,
    { shade: CLOTH.pinkShade, line: '#8d3a48' },
  );
  const bib = [
    [-64, 612],
    [6, 620],
    [74, 612],
    [82, 660],
    [92, 716],
    [118, 740],
    [122, 812],
    [-114, 812],
    [-106, 740],
    [-80, 716],
    [-70, 660],
  ];
  g += paint(bib, P, {
    color: '#8d3a48',
    inside:
      wash(
        [
          [60, 610],
          [130, 610],
          [130, 820],
          [66, 820],
          [80, 730],
        ],
        CLOTH.pinkShade,
        9,
        0.8,
      ) +
      ink(
        [
          [-60, 624],
          [6, 632],
          [76, 624],
        ],
        1.5,
        { color: '#fff1f0', ends: 0.6 },
      ) +
      dab(-46, 690, 16, 10, '#fff', 5, 0.55) +
      hatch(62, 650, 22, 40, '#c95f74', { n: 6, lean: -0.1 }),
  });
  g += at(6, 664, H.heart(0, 0, 1));
  return g;
}

function momHugArm() {
  // Round behind her daughter: only the sleeve shows
  const W = CLOTH.white;
  return (
    limb(
      [
        [-84, 532],
        [-136, 566],
        [-196, 610],
        [-250, 640],
      ],
      [62, 60, 54, 48],
      W,
      { shade: CLOTH.shade, line: H.CLOTH.line ?? '#5b3022', inside: hatch(-160, 590, 26, 22, '#c9a79a', { n: 6 }) },
    ) +
    ink(
      [
        [-112, 526],
        [-120, 552],
        [-110, 574],
      ],
      1.8,
      { ends: 0 },
    ) +
    ink(
      [
        [-140, 588],
        [-130, 572],
        [-132, 556],
      ],
      1.8,
      { ends: 0 },
    )
  );
}

function momHugHand() {
  let g = '';
  g += paint(
    [
      [-350, 676],
      [-336, 664],
      [-318, 668],
      [-310, 684],
      [-322, 702],
      [-344, 704],
    ],
    SKIN.base,
    { line: 2.3, color: SKIN.line },
  );
  g +=
    finger(-326, 672, -291, 680, 13, { bend: -4, nail: true }) +
    finger(-330, 683, -289, 694, 13, { bend: -4, nail: true }) +
    finger(-333, 694, -293, 708, 12.5, { bend: -4, nail: true }) +
    finger(-336, 703, -302, 719, 11.5, { bend: -3, nail: true });
  return g;
}

function momArm() {
  const W = CLOTH.white;
  let g = '';
  g += limb(
    [
      [176, 656],
      [140, 658],
      [96, 640],
      [62, 622],
    ],
    [38, 38, 30, 26],
    SKIN.base,
    { inside: '' },
  );
  g += at(44, 616, grip(1.06), 1, 1, 14);
  g +=
    `<g transform="rotate(-20 88 634)">` +
    paint(
      [
        [82, 616],
        [89, 616],
        [93, 634],
        [89, 652],
        [82, 652],
        [85, 634],
      ],
      '#f6c667',
      { line: 1.7 },
    ) +
    '</g>';
  g += paint(
    [
      [84, 520],
      [108, 512],
      [136, 526],
      [168, 560],
      [194, 604],
      [200, 636],
      [184, 662],
      [158, 684],
      [138, 682],
      [134, 654],
      [142, 634],
      [128, 610],
      [104, 594],
      [88, 572],
      [80, 544],
    ],
    W,
    {
      inside:
        wash(
          [
            [84, 560],
            [110, 596],
            [140, 616],
            [146, 640],
            [136, 690],
            [120, 690],
            [60, 600],
          ],
          CLOTH.shade,
          5,
          0.95,
        ) + hatch(150, 610, 26, 30, '#c9a79a', { n: 6, lean: -0.3 }),
    },
  );
  g +=
    ink(
      [
        [142, 634],
        [158, 628],
        [168, 614],
      ],
      1.8,
      { ends: 0 },
    ) +
    ink(
      [
        [140, 646],
        [160, 646],
        [176, 636],
      ],
      1.8,
      { ends: 0 },
    ) +
    ink(
      [
        [92, 574],
        [104, 566],
        [112, 552],
      ],
      1.8,
      { ends: 0 },
    );
  g += cuff(144, 660, 24, 54, 10, CLOTH.pink, CLOTH.pinkShade);
  return g;
}

/** Drawn upright with her grip at the origin. */
function whisk() {
  let g = '';
  const steel = '#7d8288';
  for (const w of [27, 17, 6]) {
    g +=
      ink(
        [
          [-3, 36],
          [-w, 74],
          [-w * 0.9, 104],
          [0, 122],
        ],
        2.6,
        { color: steel, ends: 0.7 },
      ) +
      ink(
        [
          [3, 36],
          [w, 74],
          [w * 0.9, 104],
          [0, 122],
        ],
        2.6,
        { color: steel, ends: 0.7 },
      );
    g += ink(
      [
        [-3 - 1, 38],
        [-w + 1, 74],
        [-w * 0.86, 100],
      ],
      1,
      { color: '#fff', ends: 0.3 },
    );
  }
  g += paint(
    [
      [-6, 24],
      [6, 24],
      [5, 42],
      [-5, 42],
    ],
    '#c4c9ce',
    { line: 2, color: steel },
  );
  g += paint(
    [
      [-8, -44],
      [0, -50],
      [8, -44],
      [9, -10],
      [7, 28],
      [-7, 28],
      [-9, -10],
    ],
    '#e2a05f',
    {
      inside:
        dab(5, 0, 3, 40, '#b06a34', 2, 0.8) +
        ink(
          [
            [-4, -40],
            [-5, 0],
            [-4, 22],
          ],
          1.8,
          { color: '#ffd9a6', ends: 0 },
        ),
    },
  );
  return g;
}

/* Her daughter -------------------------------------------------------------------- */

const gingham = (x0, y0, w, h, step = 15) => {
  let g = '';
  for (let x = x0; x < x0 + w; x += step * 2)
    g += `<rect x="${x}" y="${y0}" width="${step}" height="${h}" fill="#ef8b98" opacity=".42"/>`;
  for (let y = y0; y < y0 + h; y += step * 2)
    g += `<rect x="${x0}" y="${y}" width="${w}" height="${step}" fill="#ef8b98" opacity=".42"/>`;
  return g;
};

function girlBody() {
  const R = CLOTH.red;
  let g = limb(
    [
      [-246, 630],
      [-246, 650],
      [-246, 668],
    ],
    [34, 33, 42],
    SKIN.base,
    { inside: dab(-246, 640, 24, 10, SKIN.deep, 5, 0.7) },
  );
  g += paint(
    [
      [-266, 658],
      [-296, 668],
      [-314, 690],
      [-308, 740],
      [-316, 812],
      [-172, 812],
      [-184, 740],
      [-180, 690],
      [-196, 668],
      [-226, 658],
      [-246, 666],
    ],
    R,
    {
      inside:
        wash(
          [
            [-206, 660],
            [-170, 680],
            [-166, 820],
            [-206, 820],
          ],
          CLOTH.redShade,
          9,
          0.8,
        ) +
        wash(
          [
            [-320, 690],
            [-296, 690],
            [-300, 820],
            [-324, 820],
          ],
          CLOTH.redShade,
          9,
          0.6,
        ),
    },
  );
  // Pinafore
  g +=
    limb(
      [
        [-282, 664],
        [-284, 690],
        [-280, 716],
      ],
      [11, 12, 12],
      CLOTH.white,
      { shade: CLOTH.shade, line: '#5b3022' },
    ) +
    limb(
      [
        [-210, 664],
        [-208, 690],
        [-212, 716],
      ],
      [11, 12, 12],
      CLOTH.white,
      { shade: CLOTH.shade, line: '#5b3022' },
    );
  g += paint(
    [
      [-286, 712],
      [-246, 716],
      [-206, 712],
      [-202, 750],
      [-186, 772],
      [-184, 812],
      [-308, 812],
      [-306, 772],
      [-290, 750],
    ],
    CLOTH.white,
    {
      inside:
        gingham(-316, 704, 140, 120) +
        wash(
          [
            [-214, 708],
            [-180, 720],
            [-180, 820],
            [-206, 820],
          ],
          CLOTH.shade,
          5,
          0.8,
        ),
    },
  );
  g += ink(
    [
      [-292, 754],
      [-246, 760],
      [-200, 754],
    ],
    2,
    { ends: 0.5 },
  );
  // Collar
  g +=
    paint(
      [
        [-246, 662],
        [-268, 654],
        [-284, 664],
        [-276, 682],
        [-256, 682],
      ],
      CLOTH.white,
      { inside: dab(-262, 680, 12, 5, CLOTH.shade, 3, 0.9), line: 2.2 },
    ) +
    paint(
      [
        [-246, 662],
        [-224, 654],
        [-208, 664],
        [-216, 682],
        [-236, 682],
      ],
      CLOTH.white,
      { inside: dab(-228, 680, 12, 5, CLOTH.shade, 3, 0.9), line: 2.2 },
    );
  g += H.ribbon(-246, 670, 0.55);
  return g;
}

const puffSleeve = (x, y, flip) =>
  at(
    x,
    y,
    paint(
      [
        [-4, -24],
        [16, -22],
        [30, -4],
        [30, 18],
        [14, 28],
        [-10, 24],
        [-18, 4],
      ],
      CLOTH.red,
      {
        inside:
          wash(
            [
              [4, 28],
              [34, 16],
              [34, -8],
              [18, 6],
            ],
            CLOTH.redShade,
            5,
            0.8,
          ) +
          ink(
            [
              [8, 26],
              [6, 14],
              [10, 4],
            ],
            1.7,
            { color: CLOTH.redShade, ends: 0 },
          ) +
          ink(
            [
              [18, 24],
              [18, 14],
              [22, 6],
            ],
            1.7,
            { color: CLOTH.redShade, ends: 0 },
          ),
      },
    ),
    flip,
    1,
  );

function girlArm() {
  // Shakes the sprinkles over the bowl
  let g = limb(
    [
      [-190, 698],
      [-162, 722],
      [-136, 710],
      [-122, 678],
    ],
    [27, 27, 23, 20],
    SKIN.base,
    { side: 1 },
  );
  g += at(-112, 660, jar(), 1.4, 1.3, 118);
  g += at(-128, 670, grip(0.8), -1, 1, 0).replace('rotate(0)', 'rotate(62)');
  g += puffSleeve(-196, 690, 1);
  return g;
}

/** A sprinkle jar, upright, its lid at the top. */
function jar() {
  let bits = '';
  const colors = ['#ef6f84', '#ffd166', '#7cc6e8', '#a5d48a', '#fff', '#d9303c'];
  for (let i = 0; i < 70; i++) {
    const [x, y] = [((i * 37) % 38) - 19, 26 - ((i * 23) % 46)];
    bits += `<rect x="${x}" y="${y}" width="7.5" height="3" rx="1.5" fill="${colors[i % 6]}" transform="rotate(${(i * 67) % 180} ${x} ${y})"/>`;
  }
  return (
    paint(
      [
        [-19, -24],
        [0, -26],
        [19, -24],
        [22, 0],
        [20, 26],
        [0, 29],
        [-20, 26],
        [-22, 0],
      ],
      '#eaf6fb',
      {
        inside:
          bits +
          ink(
            [
              [-14, -18],
              [-16, 0],
              [-14, 20],
            ],
            3,
            { color: '#fff', ends: 0 },
          ),
      },
    ) +
    paint(
      [
        [-17, -40],
        [0, -42],
        [17, -40],
        [19, -32],
        [17, -24],
        [0, -23],
        [-17, -24],
        [-19, -32],
      ],
      CLOTH.red,
      { inside: dab(-8, -34, 5, 4, '#ff9d96', 2, 0.8) },
    )
  );
}

function girlRestArm() {
  return (
    limb(
      [
        [-306, 706],
        [-330, 738],
        [-326, 770],
        [-286, 790],
      ],
      [27, 27, 24, 20],
      SKIN.base,
      { side: 1 },
    ) +
    at(-284, 790, rest(0.8), -1, 1, 0) +
    puffSleeve(-302, 694, -1)
  );
}

/* Her son -------------------------------------------------------------------------- */

const stripes = (x, y, w, h) =>
  Array.from(
    { length: Math.ceil(h / 24) },
    (_, i) =>
      `<path d="${blob([
        [x, y + i * 24],
        [x + w / 2, y + i * 24 + 6],
        [x + w, y + i * 24],
        [x + w, y + i * 24 + 11],
        [x + w / 2, y + i * 24 + 17],
        [x, y + i * 24 + 11],
      ])}" fill="${CLOTH.red}"/>`,
  ).join('');

function boyBody() {
  let g = limb(
    [
      [290, 636],
      [290, 656],
      [290, 676],
    ],
    [36, 35, 46],
    SKIN.base,
    { inside: dab(290, 648, 24, 10, SKIN.deep, 5, 0.7) },
  );
  g += paint(
    [
      [266, 664],
      [238, 676],
      [224, 698],
      [230, 750],
      [224, 812],
      [360, 812],
      [352, 750],
      [358, 698],
      [342, 676],
      [314, 664],
      [290, 674],
    ],
    CLOTH.white,
    {
      inside:
        stripes(214, 690, 156, 130) +
        wash(
          [
            [332, 670],
            [366, 690],
            [366, 820],
            [334, 820],
          ],
          '#c99a94',
          9,
          0.65,
        ),
    },
  );
  g += ink(
    [
      [264, 666],
      [276, 678],
      [290, 682],
      [304, 678],
      [316, 666],
    ],
    6.5,
    { color: CLOTH.red, ends: 0.8 },
  );
  const B = '#9cc7e6';
  g +=
    limb(
      [
        [262, 672],
        [260, 700],
        [262, 726],
      ],
      [11, 12, 12],
      B,
      { shade: '#6d9fc6', line: '#34587a' },
    ) +
    limb(
      [
        [320, 672],
        [322, 700],
        [320, 726],
      ],
      [11, 12, 12],
      B,
      { shade: '#6d9fc6', line: '#34587a' },
    );
  g += paint(
    [
      [254, 720],
      [291, 725],
      [328, 720],
      [332, 756],
      [346, 776],
      [346, 812],
      [236, 812],
      [238, 776],
      [250, 756],
    ],
    B,
    {
      color: '#34587a',
      inside:
        wash(
          [
            [318, 716],
            [350, 740],
            [350, 820],
            [322, 820],
          ],
          '#6d9fc6',
          5,
          0.9,
        ) +
        ink(
          [
            [260, 729],
            [291, 733],
            [322, 729],
          ],
          1.5,
          { color: '#fff', ends: 0.6 },
        ),
    },
  );
  g += at(291, 762, H.heart(0, 0, 0.62));
  return g;
}

const teeSleeve = (x, y, flip, turn = 0) =>
  at(
    x,
    y,
    paint(
      [
        [-14, -22],
        [10, -22],
        [28, -2],
        [34, 20],
        [18, 30],
        [0, 30],
        [-14, 14],
      ],
      CLOTH.white,
      { inside: stripes(-24, -16, 70, 60) + dab(24, 10, 9, 22, '#c99a94', 5, 0.6) },
    ),
    flip,
    1,
    turn,
  );

function boyRestArm() {
  return (
    limb(
      [
        [236, 712],
        [214, 744],
        [214, 772],
        [250, 794],
      ],
      [28, 28, 25, 21],
      SKIN.base,
      { side: 1 },
    ) +
    at(250, 794, rest(0.82), -1, 1, 0) +
    teeSleeve(240, 696, -1)
  );
}
/** Upper arm, hanging from his shoulder; the forearm below swings from the elbow. Both are drawn at rest, reaching. */
const boySleeve = () => teeSleeve(344, 696, 1, -8);
const boyUpper = () =>
  limb(
    [
      [348, 704],
      [368, 726],
      [392, 742],
    ],
    [28, 28, 26],
    SKIN.base,
    { side: 1 },
  );
const boyFore = () =>
  limb(
    [
      [388, 742],
      [420, 746],
      [464, 751],
    ],
    [26, 25, 21],
    SKIN.base,
    { side: 1 },
  ) + at(490, 752, pinch(0.86));
const boySnack = () => at(494, 758, strawberry(0.86), 1, 1, 190);

function kite() {
  const half = [
    [0, 72],
    [-19, 98],
    [0, 130],
  ];
  let g =
    paint(
      [
        [0, 72],
        [19, 98],
        [0, 130],
        [-19, 98],
      ],
      CLOTH.red,
      { sharp: true, line: 0 },
    ) + paint(half, CLOTH.pink, { sharp: true, line: 0 });
  g +=
    ink(
      [
        [0, 72],
        [0, 130],
      ],
      1.6,
      { smooth: false },
    ) +
    ink(
      [
        [-19, 98],
        [19, 98],
      ],
      1.6,
      { smooth: false },
    ) +
    ink(
      [
        [0, 72],
        [19, 98],
        [0, 130],
        [-19, 98],
        [0, 72],
      ],
      2.2,
      { smooth: false, ends: 1 },
    );
  return (
    g +
    ink(
      [
        [0, 130],
        [8, 142],
        [-3, 154],
        [6, 168],
      ],
      2,
      { ends: 0.3 },
    )
  );
}

/* The cut-outs ----------------------------------------------------------------------- */

const momHead = (s) => at(-2, 376, s, 0.98, 0.98, -6);
const girlHead = (s) => at(-246, 574, s, -0.92);
const boyHead = (s) => at(290, 580, s, 0.92);

/** Back to front. `pivot` is where a cut-out turns. Each is drawn from its own seed, so changing one leaves the rest alone. */
export const LAYERS = [
  ['mom-hair', [10, 330], () => momHead(H.momHeadBack())],
  ['mom-hug-arm', [-84, 532], momHugArm],
  ['mom-body', [0, 800], momBody],
  ['mom-head', [12, 440], () => momHead(H.momHeadBase())],
  ...['fond', 'glance', 'laugh'].map((m) => [`mom-face-${m}`, [12, 440], () => momHead(H.momFace(m))]),
  ['mom-fringe', [12, 440], () => momHead(H.momHeadFront())],
  ['girl-hair', [-246, 640], () => girlHead(H.girlHairBack())],
  ['girl-body', [-246, 800], girlBody],
  ['girl-plait-near', [-320, 604], () => at(-318, 604, H.plait(COCOA, 4), 0.86, 0.86, 7)],
  ['girl-plait-far', [-184, 606], () => at(-186, 606, H.plait(COCOA, 4), 0.82, 0.82, -5)],
  ['girl-head', [-246, 640], () => girlHead(H.childHeadBase())],
  ...['joy', 'laugh'].map((m) => [`girl-face-${m}`, [-246, 640], () => girlHead(H.childFace(m, COCOA, 1))]),
  ['girl-fringe', [-246, 640], () => girlHead(H.girlHairFront())],
  ['boy-hair', [290, 645], () => boyHead(H.boyHairBack())],
  ['boy-body', [290, 800], boyBody],
  ['boy-head', [290, 645], () => boyHead(H.childHeadBase())],
  ...['calm', 'blink', 'sly', 'chew', 'laugh'].map((m) => [
    `boy-face-${m}`,
    [290, 645],
    () => boyHead(H.childFace(m, CHESTNUT, 0)),
  ]),
  ['boy-fringe', [290, 645], () => boyHead(H.boyHairFront())],
  [
    'boy-elbow',
    [390, 742],
    () =>
      limb(
        [
          [383, 742],
          [390, 742],
          [397, 742],
        ],
        [26, 27, 26],
        SKIN.base,
      ) +
      ink(
        Array.from({ length: 13 }, (_, i) => [
          390 + 13.2 * Math.cos((i * Math.PI) / 6),
          742 + 13.2 * Math.sin((i * Math.PI) / 6),
        ]),
        2.5,
        { color: SKIN.line, ends: 1 },
      ),
  ],
  ['boy-upper', [348, 700], boyUpper],
  ['boy-snack', [390, 742], boySnack],
  ['boy-fore', [390, 742], boyFore],
  ['boy-sleeve', [344, 690], boySleeve],
  ['counter', [0, 0], null],
  ['girl-rest', [-302, 694], girlRestArm],
  ['mom-hug-hand', [-340, 690], momHugHand],
  ['boy-rest', [240, 696], boyRestArm],
  ['whisk', [44, 616], () => at(44, 616, whisk(), 1, 1, 14)],
  ['mom-arm', [92, 536], momArm],
  ['girl-arm', [-196, 690], girlArm],
  ['heart-red', [0, 100], () => at(0, 100, H.heart(0, 0, 1.5))],
  ['heart-pink', [0, 100], () => at(0, 100, H.heart(0, 0, 1.5, CLOTH.pink))],
  ['kite', [0, 100], kite],
].map(([id, pivot, draw], i) => ({ id, pivot, svg: draw && (reseed(1000 + i * 77), draw()) }));
