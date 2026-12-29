/* 抓參考圖到暫存資料夾（不可放進 repo）。用法：node tools/art/mon/refs.mjs <資料夾> [octopath|maple|terraria|soulknight] [另外要抓的 File 名…]
   抓好後檔名是「來源_圖名@倍率.副檔名」，board.mjs 會照 @倍率 還原成 1 格＝1 像素再並排。 */
import { readFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { resolve } from 'node:path';
const [dir, only, ...extra] = process.argv.slice(2), T = JSON.parse(readFileSync(new URL('./refs.json', import.meta.url)));
if (!dir || resolve(dir).startsWith(resolve('.') + '/')) { console.error('請給 repo 以外的資料夾'); process.exit(1); }
mkdirSync(dir, { recursive: true });
const curl = (...a) => execFileSync('curl', ['-sfL', '-m', '25', ...a], { maxBuffer: 1 << 26 });
for (const [src, s] of Object.entries(T)) {
  if (typeof s === 'string' || (only && only !== src)) continue;
  for (const f of [...s.files, ...(only ? extra : [])]) try {
    const u = s.mob ? s.mob.replace('{id}', f) : Object.values(JSON.parse(curl(`${s.api}?action=query&prop=imageinfo&iiprop=url&format=json&titles=File:${encodeURIComponent(f)}`)).query.pages)[0].imageinfo[0].url;
    const [, n, ext] = String(s.mob ? f + '.gif' : f).match(/^(.*)\.(\w+)$/), out = `${dir}/${src}_${n.replace(/\W+/g, '_')}@${s.scale}.${ext}`;
    curl('-o', out, u); console.log('✓', out);
  } catch (e) { console.log('✗', src, f, String(e.message).split('\n')[0]); }
}
