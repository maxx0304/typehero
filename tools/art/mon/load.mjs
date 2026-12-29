/* 讀一隻怪物的像素：名字 → { name, w, h, data }。
   frog/shroom/coo/wolf＝定案 B 案；其他先找 tools/art/mon/<名>.mjs；也可以給「檔案路徑#名字」（檔案要有回傳 {w,h,data} 的表，例如退回過的舊檔）。 */
import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { existsSync } from 'node:fs';
import { MONPX_B, pxImageB } from '../../../art/hd/mon-px-b.js';
export const paint = (pal, rows) => {
  const w = rows[0].length + 2, h = rows.length + 2, data = new Uint8ClampedArray(w * h * 4);
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const v = parseInt(pal[c].slice(1), 16); data.set([v >> 16, v >> 8 & 255, v & 255, 255], ((y + 1) * w + x + 1) * 4); }));
  return { w, h, data };
};
export async function load(spec) {
  if (spec.includes('#')) { const [f, k] = spec.split('#'), M = await import(pathToFileURL(resolve(f)).href), T = Object.values(M).find(v => v && typeof v === 'object' && typeof v[k] === 'function'); return { name: k, ...T[k]() }; }
  if (existsSync(new URL(`./${spec}.mjs`, import.meta.url))) { const m = await import(`./${spec}.mjs`); if (m.draw) return { name: spec, maxW: m.maxW, maxH: m.maxH, ...paint(m.pal, m.draw().toRows()) }; }
  if (MONPX_B[spec]) return { name: spec, ...pxImageB(spec) };
  throw new Error('找不到怪物：' + spec);
}
