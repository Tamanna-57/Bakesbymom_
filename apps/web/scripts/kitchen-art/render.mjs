/**
 * Draws every cut-out of family.mjs to its own transparent PNG, ready for pack.py. Needs Playwright on the machine.
 *   node scripts/kitchen-art/render.mjs <folder>
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { LAYERS } from './family.mjs';
import { DEFS } from './pen.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const SCALE = 1.6;
const folder = process.argv[2];
mkdirSync(folder, { recursive: true });

const browser = await chromium.launch();
const drawn = LAYERS.filter((l) => l.svg);
const HANDS = 4;
await Promise.all(
  Array.from({ length: HANDS }, async (_, hand) => {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: SCALE });
    for (let i = hand; i < drawn.length; i += HANDS) {
      const { id, svg } = drawn[i];
      await page.setContent(
        `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="-700 0 1400 1000" width="1400" height="1000">${DEFS}<g filter="url(#paper)">${svg}</g></svg>`,
      );
      await page.screenshot({ path: join(folder, `${id}.png`), omitBackground: true });
    }
  }),
);
await browser.close();
writeFileSync(join(folder, 'layers.json'), JSON.stringify(LAYERS.map(({ id, pivot }) => ({ id, pivot }))));
