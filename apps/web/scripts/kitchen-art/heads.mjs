import { INK, along, blob, dab, group, hatch, ink, lock, paint, wash, wisps } from './pen.mjs';

export const SKIN = { base: '#fde0cb', shade: '#f2b298', deep: '#dd8f76', line: '#8a4632', blush: '#f58f86' };
export const CHESTNUT = { base: '#8d5434', dark: '#532a18', light: '#d39a69', line: '#46210f' };
export const COCOA = { base: '#6b3d28', dark: '#38190f', light: '#b27a55', line: '#32160c' };
export const CLOTH = {
  white: '#fffaf1',
  shade: '#e6cfc4',
  pink: '#f4a9b4',
  pinkShade: '#dc7f90',
  red: '#d9303c',
  redShade: '#a81a2b',
};

/** An eye. `look` is where it looks, -1 to 1 each way; `far` is the eye on the far side of a turned face. */
function eye(x, y, w, h, { open = true, look = [0, 0], far = false, lash = 1 } = {}) {
  const s = far ? -1 : 1;
  if (!open) {
    // Laughing shut: a full arch, heaviest in the middle, with lashes at the outer corner
    let g = ink(
      [
        [x - w * 0.56, y + h * 0.16],
        [x - w * 0.3, y - h * 0.13],
        [x, y - h * 0.22],
        [x + w * 0.32, y - h * 0.12],
        [x + w * 0.58, y + h * 0.18],
      ],
      4.6,
      { ends: 0.3 },
    );
    if (lash)
      for (const [a, b] of [
        [0.56, 0.12],
        [0.4, -0.04],
      ])
        g += ink(
          [
            [x + s * w * a, y + h * b],
            [x + s * w * (a + 0.13), y + h * (b - 0.03)],
            [x + s * w * (a + 0.24), y + h * (b - 0.13)],
          ],
          2.2,
          { start: 1, end: 0 },
        );
    return g;
  }
  const white = [
    [x - w * 0.5, y + h * 0.08],
    [x - w * 0.3, y - h * 0.36],
    [x, y - h * 0.5],
    [x + w * 0.32, y - h * 0.36],
    [x + w * 0.5, y + h * 0.06],
    [x + w * 0.28, y + h * 0.42],
    [x - w * 0.02, y + h * 0.5],
    [x - w * 0.3, y + h * 0.42],
  ];
  const ix = x + look[0] * w * 0.2;
  const iy = y + look[1] * h * 0.14;
  const r = h * 0.43;
  const inside =
    `<ellipse cx="${ix}" cy="${iy}" rx="${r * 0.9}" ry="${r}" fill="#6b3517"/>` +
    `<ellipse cx="${ix}" cy="${iy + r * 0.42}" rx="${r * 0.62}" ry="${r * 0.42}" fill="#b06a34"/>` +
    `<ellipse cx="${ix}" cy="${iy}" rx="${r * 0.52}" ry="${r * 0.6}" fill="#2a0f08"/>` +
    `<ellipse cx="${x}" cy="${y - h * 0.5}" rx="${w * 0.6}" ry="${h * 0.16}" fill="#6b4436" opacity=".3"/>` +
    `<circle cx="${ix - r * 0.32}" cy="${iy - r * 0.4}" r="${r * 0.31}" fill="#fff"/><circle cx="${ix + r * 0.36}" cy="${iy + r * 0.42}" r="${r * 0.15}" fill="#fff"/>`;
  let g = paint(white, '#fffdf8', { inside, line: 0 });
  g += ink(
    [
      [x - w * 0.54, y + h * 0.12],
      [x - w * 0.33, y - h * 0.36],
      [x, y - h * 0.53],
      [x + w * 0.34, y - h * 0.38],
      [x + w * 0.55, y + h * 0.08],
    ],
    4,
    { ends: 0.4 },
  );
  g += ink(
    [
      [x - w * 0.24, y + h * 0.46],
      [x, y + h * 0.53],
      [x + w * 0.26, y + h * 0.45],
    ],
    1.4,
    { ends: 0 },
  );
  g += ink(
    [
      [x - w * 0.36, y - h * 0.6],
      [x, y - h * 0.76],
      [x + w * 0.36, y - h * 0.62],
    ],
    1.4,
    { color: SKIN.deep, ends: 0 },
  );
  if (lash)
    for (const [a, b] of [
      [0.53, 0.02],
      [0.44, -0.2],
    ])
      g += ink(
        [
          [x + s * w * a, y + h * b],
          [x + s * w * (a + 0.13), y + h * (b - 0.06)],
          [x + s * w * (a + 0.23), y + h * (b - 0.2)],
        ],
        2.4,
        { start: 1, end: 0 },
      );
  return g;
}

/** A mouth: 'smile', 'laugh' or 'chew'. */
function mouth(x, y, w, kind, turn = 0) {
  if (kind === 'smile')
    return group(
      ink(
        [
          [x - w * 0.42, y - 2],
          [x - w * 0.2, y + w * 0.1],
          [x + w * 0.05, y + w * 0.13],
          [x + w * 0.3, y + w * 0.06],
          [x + w * 0.46, y - w * 0.09],
        ],
        3,
        { color: '#a53a3a', ends: 0.3 },
      ) +
        ink(
          [
            [x + w * 0.42, y - w * 0.14],
            [x + w * 0.5, y - w * 0.09],
            [x + w * 0.52, y - w * 0.01],
          ],
          1.8,
          { color: SKIN.line, ends: 0 },
        ) +
        ink(
          [
            [x - w * 0.12, y + w * 0.29],
            [x + w * 0.04, y + w * 0.32],
            [x + w * 0.18, y + w * 0.28],
          ],
          1.6,
          { color: SKIN.deep, ends: 0 },
        ),
      `rotate(${turn} ${x} ${y})`,
    );
  if (kind === 'chew')
    return group(
      ink(
        [
          [x - w * 0.24, y],
          [x - w * 0.08, y + w * 0.07],
          [x + w * 0.08, y + w * 0.02],
          [x + w * 0.24, y - w * 0.05],
        ],
        3,
        { color: '#a53a3a', ends: 0.3 },
      ),
      `rotate(${turn} ${x} ${y})`,
    );
  const top = [
    [x - w * 0.5, y - w * 0.06],
    [x - w * 0.25, y + w * 0.05],
    [x, y + w * 0.075],
    [x + w * 0.27, y + w * 0.03],
    [x + w * 0.52, y - w * 0.12],
  ];
  const shape = [
    ...top,
    [x + w * 0.42, y + w * 0.27],
    [x + w * 0.2, y + w * 0.5],
    [x - w * 0.06, y + w * 0.55],
    [x - w * 0.3, y + w * 0.38],
    [x - w * 0.45, y + w * 0.14],
  ];
  const inside =
    dab(x + w * 0.02, y + w * 0.5, w * 0.29, w * 0.17, '#ee7d7d', 2, 1, -8) +
    `<path d="${blob([
      [x - w * 0.55, y - w * 0.12],
      [x, y + w * 0.02],
      [x + w * 0.56, y - w * 0.18],
      [x + w * 0.42, y + w * 0.12],
      [x, y + w * 0.215],
      [x - w * 0.4, y + w * 0.13],
    ])}" fill="#fffdf8"/>`;
  return group(
    paint(shape, '#8f2630', { inside, line: 0 }) +
      ink([[x - w * 0.56, y - w * 0.1], ...top.slice(1, 4), [x + w * 0.59, y - w * 0.18]], 3, { ends: 0.3 }) +
      ink([[x - w * 0.5, y - w * 0.03], ...shape.slice(5).reverse(), [x + w * 0.51, y - w * 0.05]], 2.4, {
        ends: 0.4,
      }) +
      ink(
        [
          [x - w * 0.12, y + w * 0.68],
          [x + w * 0.04, y + w * 0.71],
          [x + w * 0.18, y + w * 0.66],
        ],
        1.7,
        { color: SKIN.deep, ends: 0 },
      ),
    `rotate(${turn} ${x} ${y})`,
  );
}

const brow = (pts, tone, w = 4.6) => ink(pts, w, { color: tone.dark, start: 0.65, end: 0.05 });

const ear = (x, y, s = 1) =>
  group(
    paint(
      [
        [-4, -12],
        [6, -19],
        [16, -13],
        [17, 2],
        [9, 15],
        [0, 17],
        [-4, 8],
      ],
      SKIN.base,
      { inside: dab(4, 2, 7, 9, SKIN.shade, 2, 0.8), line: 2.2, color: SKIN.line },
    ) +
      ink(
        [
          [3, -9],
          [10, -11],
          [11, -2],
          [5, 5],
        ],
        1.7,
        { color: SKIN.line, ends: 0 },
      ),
    `translate(${x} ${y}) scale(${s})`,
  );

/* Mom ------------------------------------------------------------------------ */

/** Her features, looking to our left. Origin between the eyes. mood: 'fond' | 'glance' | 'laugh' */
export function momFace(mood) {
  const laugh = mood === 'laugh';
  const look = mood === 'glance' ? [1, 0.2] : [-0.75, 0.5];
  let g = '';
  g += dab(-43, 30, 15, 10, SKIN.blush, 5, 0.75) + dab(38, 32, 19, 12, SKIN.blush, 5, 0.75);
  g +=
    hatch(-52, 26, 14, 8, '#e86f6b', { n: 4, width: 1.1, opacity: 0.5 }) +
    hatch(29, 27, 17, 9, '#e86f6b', { n: 5, width: 1.1, opacity: 0.5 });
  g += eye(-37, 0, 28, 28, { open: !laugh, look, far: true });
  g += eye(20, -1, 33, 29, { open: !laugh, look });
  const up = laugh ? -4 : 0;
  g += brow(
    [
      [-27, -27 + up],
      [-38, -32 + up],
      [-50, -29 + up],
      [-57, -22 + up],
    ],
    CHESTNUT,
    4.4,
  );
  g += brow(
    [
      [5, -28 + up],
      [20, -34 + up],
      [35, -31 + up],
      [45, -22 + up],
    ],
    CHESTNUT,
    4.8,
  );
  g +=
    ink(
      [
        [-20, 8],
        [-24, 18],
        [-26, 23],
        [-20, 27],
        [-13, 25],
      ],
      2,
      { color: SKIN.line, start: 0, end: 0.2 },
    ) + dab(-19, 20, 4, 4, SKIN.blush, 3, 0.45);
  g += laugh ? mouth(-13, 40, 48, 'laugh', -5) : mouth(-13, 42, 43, mood === 'glance' ? 'smile' : 'laugh', -4);
  return g;
}

export function momHeadBack() {
  // The hair that falls behind her shoulders, in soft waves
  const T = CHESTNUT;
  return (
    lock(
      [
        [-62, -60],
        [-88, -10],
        [-82, 40],
        [-104, 84],
        [-94, 124],
        [-118, 172],
      ],
      [
        [-10, -60],
        [-20, 20],
        [-30, 80],
        [-44, 112],
        [-60, 146],
        [-120, 174],
      ],
      T,
      { n: 20, shine: 0.52 },
    ) +
    lock(
      [
        [20, -60],
        [30, 20],
        [36, 80],
        [56, 124],
        [74, 160],
        [134, 178],
      ],
      [
        [72, -60],
        [104, -6],
        [98, 46],
        [124, 88],
        [108, 136],
        [135, 177],
      ],
      T,
      { n: 22, shine: 0.5 },
    ) +
    lock(
      [
        [30, 40],
        [40, 90],
        [36, 130],
        [56, 160],
        [40, 194],
      ],
      [
        [92, 40],
        [84, 84],
        [96, 122],
        [84, 158],
        [42, 197],
      ],
      T,
      { n: 16, shine: 0.45 },
    ) +
    wisps(
      [
        [
          [-88, 60],
          [-110, 100],
          [-100, 140],
          [-116, 160],
        ],
        [
          [112, 60],
          [134, 100],
          [122, 146],
          [138, 176],
        ],
      ],
      T,
    )
  );
}

export function momHeadBase() {
  const face = [
    [-62, -46],
    [-63, -14],
    [-64, 14],
    [-61, 38],
    [-47, 61],
    [-24, 76],
    [-7, 78],
    [17, 71],
    [44, 53],
    [62, 30],
    [70, 2],
    [70, -40],
    [40, -84],
    [-32, -84],
  ];
  let g = ear(68, 14, 1.15);
  g += `<circle cx="78" cy="35" r="4.6" fill="#f6c667" stroke="${INK}" stroke-width="1.6"/><circle cx="76.6" cy="33.4" r="1.4" fill="#fff"/>`;
  g += paint(face, SKIN.base, {
    line: 2.6,
    color: SKIN.line,
    inside:
      wash(
        [
          [-70, -90],
          [70, -90],
          [80, -20],
          [44, -38],
          [0, -48],
          [-44, -40],
          [-70, -20],
        ],
        SKIN.shade,
        9,
        0.8,
      ) +
      wash(
        [
          [74, -20],
          [80, 60],
          [20, 100],
          [-20, 96],
          [24, 74],
          [52, 44],
        ],
        SKIN.shade,
        5,
        0.65,
      ),
  });
  return g;
}

export function momHeadFront() {
  const T = CHESTNUT;
  let g = '';
  // Parted under the hat: one long sweep to our right, tucked behind her ear, and a shorter one to our left
  g += lock(
    [
      [-24, -84],
      [8, -74],
      [44, -52],
      [64, -20],
      [72, 14],
      [84, 44],
    ],
    [
      [20, -100],
      [62, -84],
      [86, -48],
      [94, -10],
      [98, 24],
      [90, 50],
    ],
    T,
    { n: 20, shine: 0.45 },
  );
  g += lock(
    [
      [-22, -84],
      [-34, -62],
      [-54, -40],
      [-62, -12],
      [-64, 26],
      [-76, 60],
      [-66, 92],
    ],
    [
      [-30, -98],
      [-66, -84],
      [-82, -44],
      [-84, -4],
      [-84, 34],
      [-94, 62],
      [-70, 96],
    ],
    T,
    { n: 16, shine: 0.4 },
  );
  // The strand that never stays put
  g += lock(
    [
      [66, -40],
      [64, 10],
      [60, 40],
      [70, 68],
      [62, 96],
    ],
    [
      [70, -42],
      [77, 8],
      [73, 40],
      [82, 70],
      [62, 100],
    ],
    T,
    { n: 6, shine: 0.4, line: 1.9 },
  );
  g += wisps(
    [
      [
        [-20, -82],
        [-8, -62],
        [-14, -48],
      ],
      [
        [-22, -84],
        [-42, -60],
        [-48, -44],
      ],
      [
        [88, -40],
        [104, -10],
        [102, 24],
      ],
      [
        [-84, -30],
        [-94, 0],
        [-90, 24],
      ],
    ],
    T,
  );
  // Her hat
  const W = CLOTH.white;
  let hat = '';
  const puff = [
    [-74, -112],
    [-98, -140],
    [-92, -178],
    [-58, -192],
    [-34, -214],
    [6, -218],
    [38, -206],
    [70, -204],
    [100, -178],
    [102, -142],
    [80, -114],
    [0, -100],
  ];
  hat += paint(puff, W, {
    inside:
      wash(
        [
          [-100, -120],
          [0, -112],
          [110, -124],
          [110, -90],
          [-100, -90],
        ],
        CLOTH.shade,
        9,
        0.95,
      ) +
      wash(
        [
          [64, -200],
          [112, -180],
          [110, -110],
          [74, -116],
          [84, -160],
        ],
        CLOTH.shade,
        9,
        0.75,
      ) +
      ink(
        [
          [-52, -112],
          [-62, -138],
          [-54, -160],
        ],
        2,
        { ends: 0 },
      ) +
      ink(
        [
          [-20, -110],
          [-26, -146],
          [-14, -172],
        ],
        2,
        { ends: 0 },
      ) +
      ink(
        [
          [14, -110],
          [16, -142],
          [30, -166],
        ],
        2,
        { ends: 0 },
      ) +
      ink(
        [
          [48, -112],
          [56, -138],
          [50, -156],
        ],
        2,
        { ends: 0 },
      ) +
      ink(
        [
          [-58, -192],
          [-48, -182],
          [-32, -182],
        ],
        1.8,
        { ends: 0 },
      ) +
      ink(
        [
          [70, -204],
          [62, -192],
          [48, -190],
        ],
        1.8,
        { ends: 0 },
      ) +
      hatch(66, -160, 26, 26, '#c9a79a', { n: 7, opacity: 0.4 }),
  });
  const band = [
    [-76, -118],
    [-40, -110],
    [2, -107],
    [46, -110],
    [82, -118],
    [84, -84],
    [82, -70],
    [46, -62],
    [2, -59],
    [-42, -62],
    [-74, -70],
    [-77, -86],
  ];
  hat += paint(band, W, {
    inside:
      wash(
        [
          [52, -122],
          [92, -122],
          [92, -56],
          [58, -56],
        ],
        CLOTH.shade,
        5,
        0.9,
      ) + hatch(56, -108, 22, 38, '#c9a79a', { n: 6, lean: 0.15, opacity: 0.4 }),
  });
  g += group(hat, 'translate(0 -9) scale(0.96 0.8)');
  g += heart(-10, -79, 0.6);
  return g;
}

export const heart = (x, y, s, fill = CLOTH.red) =>
  group(
    paint(
      [
        [0, 18],
        [-13, 7],
        [-21, -5],
        [-17, -16],
        [-7, -17],
        [0, -9],
        [7, -17],
        [17, -16],
        [21, -5],
        [13, 7],
      ],
      fill,
      { inside: dab(-9, -8, 4, 3, '#ffb3ae', 2, 0.9), line: 2.6 },
    ),
    `translate(${x} ${y}) scale(${s})`,
  );

/* The children ------------------------------------------------------------------ */

/** A child's features, looking to our left. mood: 'joy' | 'calm' | 'sly' | 'chew' | 'laugh' */
export function childFace(mood, tone, lash) {
  const laugh = mood === 'laugh' || mood === 'blink';
  const look = { joy: [-0.7, -0.5], calm: [-0.8, 0], blink: [0, 0], sly: [1, 0.35], chew: [-0.7, -0.4] }[mood] ?? [
    0, 0,
  ];
  let g = '';
  g += dab(-46, 27, 15, 12, SKIN.blush, 5, 0.85) + dab(34, 29, 20, 14, SKIN.blush, 5, 0.85);
  g +=
    hatch(-54, 23, 14, 8, '#e86f6b', { n: 4, width: 1.1, opacity: 0.5 }) +
    hatch(24, 24, 18, 9, '#e86f6b', { n: 5, width: 1.1, opacity: 0.5 });
  g += eye(-39, 0, 25, 29, { open: !laugh, look, far: true, lash });
  g += eye(17, 0, 29, 31, { open: !laugh, look, lash });
  const up = laugh ? 0 : mood === 'sly' || mood === 'chew' ? -5 : -3;
  g += brow(
    [
      [-28, -25 + up],
      [-40, -31 + up],
      [-53, -24 + up],
    ],
    tone,
    4.4,
  );
  g += brow(
    [
      [3, -26 + up],
      [18, -32 + up],
      [36, -24 + up],
    ],
    tone,
    4.8,
  );
  g +=
    ink(
      [
        [-24, 13],
        [-27, 18],
        [-23, 22],
        [-16, 21],
      ],
      2.1,
      { color: SKIN.line, start: 0.1, end: 0.2 },
    ) + dab(-20, 17, 5, 4, SKIN.blush, 3, 0.6);
  if (mood === 'chew')
    g +=
      dab(20, 36, 17, 14, SKIN.blush, 5, 0.5) +
      ink(
        [
          [33, 26],
          [40, 36],
          [34, 47],
        ],
        1.8,
        { color: SKIN.line, ends: 0 },
      );
  g += mouth(
    -14,
    36,
    mood === 'laugh' || mood === 'joy' ? 42 : 36,
    { joy: 'laugh', laugh: 'laugh', calm: 'smile', blink: 'smile', sly: 'smile', chew: 'chew' }[mood],
    -4,
  );
  return g;
}

export function childHeadBase() {
  const face = [
    [-62, -44],
    [-64, -14],
    [-67, 14],
    [-61, 40],
    [-42, 61],
    [-14, 69],
    [16, 65],
    [44, 48],
    [62, 22],
    [68, -10],
    [66, -50],
    [30, -92],
    [-32, -92],
  ];
  return (
    ear(65, 12, 1.1) +
    paint(face, SKIN.base, {
      line: 2.6,
      color: SKIN.line,
      inside:
        wash(
          [
            [-70, -95],
            [70, -95],
            [80, -12],
            [40, -30],
            [0, -36],
            [-44, -32],
            [-72, -14],
          ],
          SKIN.shade,
          9,
          0.75,
        ) +
        wash(
          [
            [72, -20],
            [80, 50],
            [20, 84],
            [-20, 78],
            [20, 60],
            [50, 36],
          ],
          SKIN.shade,
          5,
          0.6,
        ),
    })
  );
}

/** A plait, hanging from the origin. */
export function plait(tone, n = 5, bow = true) {
  let g = '';
  let y = n * 25 + 4;
  g += lock(
    [
      [-7, y],
      [-15, y + 18],
      [-8, y + 34],
      [-1, y + 46],
    ],
    [
      [8, y],
      [15, y + 16],
      [10, y + 32],
      [-1, y + 47],
    ],
    tone,
    { n: 9, shine: 0.4 },
  );
  for (let i = n - 1; i >= 0; i--) {
    y = i * 25;
    const s = 1 - i * 0.06;
    const side = i % 2 ? 1 : -1;
    g += lock(
      [
        [side * 3 * s, y - 6],
        [-side * 19 * s, y + 2],
        [-side * 20 * s, y + 20],
        [side * 2 * s, y + 38],
      ],
      [
        [side * 4 * s, y - 6],
        [side * 17 * s, y - 4],
        [side * 15 * s, y + 16],
        [side * 2 * s, y + 38],
      ],
      tone,
      { n: 10, shine: 0.45, line: 2.1 },
    );
  }
  if (bow) g += ribbon(0, n * 25 + 6, 0.8);
  return g;
}

export const ribbon = (x, y, s, fill = CLOTH.red) =>
  group(
    paint(
      [
        [0, 2],
        [-10, 14],
        [-14, 30],
        [-5, 27],
        [2, 8],
      ],
      fill,
      { line: 2.2 },
    ) +
      paint(
        [
          [0, 2],
          [9, 13],
          [15, 28],
          [6, 27],
          [-1, 8],
        ],
        fill,
        { line: 2.2 },
      ) +
      paint(
        [
          [0, 0],
          [-12, -13],
          [-26, -12],
          [-27, 4],
          [-20, 12],
          [-8, 7],
        ],
        fill,
        {
          line: 2.2,
          inside: wash(
            [
              [0, -6],
              [-14, -2],
              [-14, 6],
              [0, 8],
            ],
            CLOTH.redShade,
            2,
            0.8,
          ),
        },
      ) +
      paint(
        [
          [0, 0],
          [12, -13],
          [26, -12],
          [27, 4],
          [20, 12],
          [8, 7],
        ],
        fill,
        {
          line: 2.2,
          inside: wash(
            [
              [0, -6],
              [14, -2],
              [14, 6],
              [0, 8],
            ],
            CLOTH.redShade,
            2,
            0.8,
          ),
        },
      ) +
      paint(
        [
          [-6, -5],
          [6, -5],
          [7, 5],
          [0, 8],
          [-7, 5],
        ],
        fill,
        { line: 2.2 },
      ),
    `translate(${x} ${y}) scale(${s})`,
  );

export function girlHairBack() {
  const T = COCOA;
  return paint(
    [
      [-70, -40],
      [-60, -96],
      [-10, -120],
      [50, -108],
      [86, -62],
      [90, 0],
      [80, 40],
      [50, 50],
      [-40, 40],
      [-74, 10],
    ],
    T.base,
    { color: T.line, inside: dab(20, 20, 70, 40, T.dark, 9, 0.7) },
  );
}

export function girlHairFront() {
  const T = COCOA;
  let g = '';
  // The crown, combed back from a middle parting to each plait
  g += lock(
    [
      [-14, -118],
      [18, -84],
      [48, -46],
      [64, -8],
      [70, 24],
    ],
    [
      [-12, -120],
      [44, -116],
      [84, -72],
      [96, -22],
      [88, 34],
    ],
    T,
    { n: 26, shine: 0.45 },
  );
  g += lock(
    [
      [-16, -118],
      [-40, -92],
      [-56, -62],
      [-64, -30],
      [-66, 4],
    ],
    [
      [-12, -121],
      [-52, -110],
      [-76, -72],
      [-80, -34],
      [-74, 10],
    ],
    T,
    { n: 14, shine: 0.45 },
  );
  // A soft fringe
  g += lock(
    [
      [-14, -112],
      [-44, -84],
      [-58, -52],
      [-64, -28],
    ],
    [
      [-10, -112],
      [-26, -76],
      [-36, -48],
      [-46, -27],
    ],
    T,
    { n: 9, shine: 0.55, line: 1.9 },
  );
  g += lock(
    [
      [-14, -112],
      [-32, -76],
      [-36, -46],
      [-40, -29],
    ],
    [
      [-6, -112],
      [-10, -74],
      [-12, -46],
      [-20, -27],
    ],
    T,
    { n: 9, shine: 0.55, line: 1.9 },
  );
  g += lock(
    [
      [-12, -112],
      [-14, -74],
      [-12, -46],
      [-16, -29],
    ],
    [
      [0, -110],
      [14, -74],
      [16, -46],
      [6, -28],
    ],
    T,
    { n: 10, shine: 0.55, line: 1.9 },
  );
  g += lock(
    [
      [-8, -112],
      [10, -78],
      [16, -50],
      [14, -31],
    ],
    [
      [6, -110],
      [38, -74],
      [46, -44],
      [36, -24],
    ],
    T,
    { n: 10, shine: 0.55, line: 1.9 },
  );
  g += lock(
    [
      [-4, -112],
      [32, -80],
      [46, -48],
      [48, -28],
    ],
    [
      [6, -112],
      [54, -82],
      [70, -44],
      [68, -8],
    ],
    T,
    { n: 10, shine: 0.55, line: 1.9 },
  );
  g += lock(
    [
      [60, -30],
      [62, 4],
      [58, 28],
      [62, 44],
    ],
    [
      [74, -26],
      [74, 6],
      [68, 30],
      [62, 47],
    ],
    T,
    { n: 5, shine: 0.5, line: 1.7 },
  );
  g += wisps(
    [
      [
        [-12, -120],
        [-4, -132],
        [8, -134],
      ],
      [
        [-10, -120],
        [10, -130],
        [28, -126],
      ],
      [
        [92, -40],
        [104, -14],
        [100, 10],
      ],
    ],
    T,
  );
  return g;
}

export function boyHairBack() {
  const T = CHESTNUT;
  return paint(
    [
      [-66, -40],
      [-54, -100],
      [0, -122],
      [54, -110],
      [84, -66],
      [84, -6],
      [72, 30],
      [40, 20],
      [-50, -10],
    ],
    T.base,
    { color: T.line },
  );
}

export function boyHairFront() {
  const T = CHESTNUT;
  let g = '';
  // Side-swept and never quite combed
  g += lock(
    [
      [10, -116],
      [44, -84],
      [60, -46],
      [66, -8],
      [70, 14],
    ],
    [
      [16, -124],
      [66, -112],
      [94, -66],
      [92, -18],
      [76, 22],
    ],
    T,
    { n: 20, shine: 0.42 },
  );
  g += lock(
    [
      [-20, -124],
      [-56, -104],
      [-76, -66],
      [-76, -34],
      [-66, -8],
    ],
    [
      [10, -122],
      [-26, -88],
      [-50, -60],
      [-58, -38],
      [-64, -10],
    ],
    T,
    { n: 14, shine: 0.45 },
  );
  g += lock(
    [
      [4, -124],
      [-34, -98],
      [-54, -66],
      [-58, -44],
      [-50, -26],
    ],
    [
      [24, -120],
      [0, -84],
      [-20, -56],
      [-30, -40],
      [-48, -25],
    ],
    T,
    { n: 12, shine: 0.45 },
  );
  g += lock(
    [
      [10, -124],
      [-10, -90],
      [-26, -60],
      [-30, -40],
      [-22, -25],
    ],
    [
      [34, -120],
      [20, -82],
      [6, -54],
      [-2, -38],
      [-20, -24],
    ],
    T,
    { n: 12, shine: 0.45 },
  );
  g += lock(
    [
      [16, -122],
      [12, -86],
      [2, -58],
      [2, -40],
      [12, -28],
    ],
    [
      [42, -118],
      [44, -78],
      [34, -52],
      [28, -36],
      [14, -27],
    ],
    T,
    { n: 12, shine: 0.45 },
  );
  g += lock(
    [
      [26, -120],
      [36, -84],
      [32, -54],
      [34, -38],
      [44, -22],
    ],
    [
      [50, -114],
      [72, -72],
      [70, -44],
      [62, -28],
      [46, -21],
    ],
    T,
    { n: 12, shine: 0.45 },
  );
  // The tuft at the back
  g += lock(
    [
      [6, -118],
      [2, -134],
      [10, -146],
      [24, -150],
    ],
    [
      [24, -118],
      [22, -130],
      [24, -140],
      [25, -150],
    ],
    T,
    { n: 5, shine: 0.5, line: 2 },
  );
  g += lock(
    [
      [20, -118],
      [26, -134],
      [38, -142],
      [52, -140],
    ],
    [
      [38, -114],
      [40, -126],
      [44, -134],
      [53, -140],
    ],
    T,
    { n: 5, shine: 0.5, line: 2 },
  );
  g += wisps(
    [
      [
        [-10, -124],
        [-22, -134],
        [-36, -132],
      ],
      [
        [90, -50],
        [104, -34],
        [104, -14],
      ],
    ],
    T,
  );
  return g;
}
